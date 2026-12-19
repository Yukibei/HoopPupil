import { ref, watch } from 'vue'
import { Client, ReconnectionTimeMode } from '@stomp/stompjs'
import SockJS from 'sockjs-client/dist/sockjs.min.js'
import { runtimeEnv } from '../env'
import { ensureTextCodecPolyfill } from '../app/textCodec'
import { normalizeRuntimeUrl } from '../network/runtimeUrl'
import { resolveRuntimePlatform } from '../platform'
import { getToken } from '../storage'
import { BridgedWebSocket } from './bridgedWebSocket'
import { UniSocket, canUseUniSocket } from './uniSocket'

export interface StompSubscriptionLike {
  unsubscribe: () => void
}

type SocketCallback<T = unknown> = (payload: T) => void
export type SocketConnectStage =
  | 'idle'
  | 'auth-missing'
  | 'token-rotated'
  | 'connecting'
  | 'connected'
  | 'stomp-error'
  | 'ws-error'
  | 'ws-close'
  | 'timeout'
  | 'init-failed'

const CONNECT_TIMEOUT_MS = 15000
const REALTIME_STOMP_REV = 'stomp-timeout-15s-v2'
const SOCKET_RECONNECT_DELAY_MS = 3000
const SOCKET_MAX_RECONNECT_DELAY_MS = 60000
const APP_STOMP_PROTOCOLS = ['v12.stomp', 'v11.stomp', 'v10.stomp']
const APP_REALTIME_TRANSPORT = import.meta.env.VITE_APP_REALTIME_TRANSPORT || 'auto'
const REALTIME_PROBE_ENABLED = import.meta.env.VITE_REALTIME_PROBE === '1'
const REALTIME_VERBOSE_LOG_ENABLED = import.meta.env.VITE_REALTIME_VERBOSE === '1'

export const socketConnected = ref(false)
export const socketLastError = ref<string>('')
export const socketConnectStage = ref<SocketConnectStage>('idle')
export const socketLastEvent = ref('')

let stompClient: Client | null = null
let activeToken = ''
let endpointProbed = false

const buildDebugTrace = (label: string) => {
  try {
    const stack = new Error(label).stack || ''
    return stack
      .split('\n')
      .slice(1, 5)
      .map((line) => line.trim())
      .join(' <- ')
  } catch {
    return 'stack-unavailable'
  }
}

const sanitizeStompDebugMessage = (message: string) =>
  message.replace(
    /(Authorization:Bearer\s+)([A-Za-z0-9._-]+)/g,
    (_matched, prefix: string, token: string) => {
      if (token.length <= 12) {
        return `${prefix}${token}`
      }
      return `${prefix}${token.slice(0, 6)}...${token.slice(-4)}`
    }
  )

const shouldLogStompDebugMessage = (message: string) =>
  REALTIME_VERBOSE_LOG_ENABLED ||
  message.includes('<<< CONNECTED') ||
  message.includes('ERROR') ||
  message.includes('Connection not established')

const shouldUseUniSocketTransport = () =>
  (APP_REALTIME_TRANSPORT === 'auto' || APP_REALTIME_TRANSPORT === 'uni') && canUseUniSocket()

const shouldForceBridgeSocketTransport = () =>
  APP_REALTIME_TRANSPORT === 'bridge'

const shouldForceNativeSocketTransport = () =>
  APP_REALTIME_TRANSPORT === 'native'

const shouldAllowNativeSocketTransport = () =>
  APP_REALTIME_TRANSPORT === 'auto' || shouldForceNativeSocketTransport()

const describeClientSnapshot = (client: Client | null) => {
  if (!client) {
    return 'client=null'
  }

  const socketState = typeof client.webSocket?.readyState === 'number'
    ? client.webSocket.readyState
    : 'na'

  return `active=${client.active ? '1' : '0'} connected=${client.connected ? '1' : '0'} wsState=${socketState}`
}

interface StompHandlerLike {
  start?: () => void
  _webSocket?: unknown
}

interface InternalClientLike {
  _stompHandler?: StompHandlerLike
}

const resolveSocketUrl = () => {
  const normalizedBaseUrl = runtimeEnv.apiBaseUrl.replace(/\/+$/, '')
  return normalizeRuntimeUrl(`${normalizedBaseUrl}/ws`)
}

const resolveSocketInfoUrl = () => {
  const normalizedBaseUrl = runtimeEnv.apiBaseUrl.replace(/\/+$/, '')
  return normalizeRuntimeUrl(`${normalizedBaseUrl}/ws/info`)
}

const resolveSocketWebSocketUrl = () => {
  const normalizedBaseUrl = runtimeEnv.apiBaseUrl.replace(/\/+$/, '')
  return normalizeRuntimeUrl(`${normalizedBaseUrl}/ws-native`)
    .replace(/^https:/i, 'wss:')
    .replace(/^http:/i, 'ws:')
}

const probeRealtimeEndpoint = () => {
  if (!REALTIME_PROBE_ENABLED || endpointProbed) {
    return
  }
  endpointProbed = true

  const uniApi = (globalThis as unknown as {
    uni?: {
      request?: (options: {
        url: string
        method?: string
        timeout?: number
        success?: (res: { statusCode?: number; data?: unknown }) => void
        fail?: (err: { errMsg?: string }) => void
      }) => void
    }
  }).uni

  if (!uniApi?.request) {
    return
  }

  const infoUrl = resolveSocketInfoUrl()
  const startedAt = Date.now()
  console.info('[ballshow-mobile][realtime]', `[probe] GET ${infoUrl}`)

  uniApi.request({
    url: infoUrl,
    method: 'GET',
    timeout: 8000,
    success: (res) => {
      const cost = Date.now() - startedAt
      const bodyText = (() => {
        try {
          return JSON.stringify(res?.data).slice(0, 160)
        } catch {
          return String(res?.data).slice(0, 160)
        }
      })()
      console.info('[ballshow-mobile][realtime]', `[probe] /ws/info ok cost=${cost}ms status=${res?.statusCode} body=${bodyText}`)
    },
    fail: (err) => {
      const cost = Date.now() - startedAt
      console.error('[ballshow-mobile][realtime]', `[probe] /ws/info fail cost=${cost}ms errMsg=${err?.errMsg}`)
    }
  })
}

const updateSocketStage = (
  stage: SocketConnectStage,
  message: string,
  options: { asError?: boolean; level?: 'info' | 'warn' | 'error' } = {}
) => {
  socketConnectStage.value = stage
  socketLastEvent.value = message

  if (options.asError) {
    socketLastError.value = message
  }

  const logPrefix = '[ballshow-mobile][realtime]'
  if (options.level === 'error') {
    console.error(logPrefix, message)
  } else if (options.level === 'warn') {
    console.warn(logPrefix, message)
  } else {
    console.info(logPrefix, message)
  }
}

const parseBody = <T>(body: string | undefined): T => {
  if (!body) {
    return {} as T
  }

  try {
    return JSON.parse(body) as T
  } catch {
    return body as T
  }
}

const isClientReady = (client: Client | null): client is Client =>
  Boolean(client?.connected)

const shouldRejectConnectionWait = (stage: SocketConnectStage) =>
  stage === 'auth-missing' ||
  stage === 'stomp-error' ||
  stage === 'init-failed'

const deactivateClient = (reason = 'unknown') => {
  console.warn(
    '[ballshow-mobile][realtime]',
    `[disconnect] deactivateClient reason=${reason} ${describeClientSnapshot(stompClient)} trace=${buildDebugTrace('deactivateClient')}`
  )

  if (stompClient) {
    try {
      stompClient.deactivate()
    } catch {
      // ignore
    }
    stompClient = null
  }

  activeToken = ''
  socketConnected.value = false
  socketLastError.value = ''
  socketConnectStage.value = 'idle'
}

const ensureAppStompHandlerStarted = (client: Client, attempt = 0) => {
  const internalClient = client as unknown as InternalClientLike
  const stompHandler = internalClient._stompHandler
  const socket = stompHandler?._webSocket

  if (!(socket instanceof BridgedWebSocket) || typeof stompHandler?.start !== 'function') {
    if (attempt >= 6) {
      return
    }
    setTimeout(() => {
      ensureAppStompHandlerStarted(client, attempt + 1)
    }, 60)
    return
  }

  if (socket.onopen && socket.onmessage && socket.onclose) {
    console.info(
      '[ballshow-mobile][realtime]',
      `[stomp-assist] handlers already ready attempt=${attempt} readyState=${socket.readyState}`
    )
    return
  }

  console.warn(
    '[ballshow-mobile][realtime]',
    `[stomp-assist] handler missing, restart stomp handler attempt=${attempt} readyState=${socket.readyState}`
  )

  try {
    stompHandler.start?.()
  } catch (error) {
    console.error(
      '[ballshow-mobile][realtime]',
      `[stomp-assist] restart failed: ${error instanceof Error ? error.message : String(error)}`
    )
  }

  if (attempt >= 6) {
    return
  }

  setTimeout(() => {
    ensureAppStompHandlerStarted(client, attempt + 1)
  }, 120)
}

const createStompClient = (
  token: string,
  socketUrl: string,
  webSocketFactory: () => WebSocket
) => {
  ensureTextCodecPolyfill()

  return new Client({
  debug: (message: string) => {
    if (shouldLogStompDebugMessage(message)) {
      console.info('[ballshow-mobile][realtime][stompjs]', sanitizeStompDebugMessage(message))
    }
  },
  webSocketFactory,
  connectHeaders: {
    Authorization: `Bearer ${token}`
  },
  reconnectDelay: SOCKET_RECONNECT_DELAY_MS,
  maxReconnectDelay: SOCKET_MAX_RECONNECT_DELAY_MS,
  reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
  connectionTimeout: CONNECT_TIMEOUT_MS,
  discardWebsocketOnCommFailure: true,
  onConnect: () => {
    if (!stompClient) {
      return
    }
    socketConnected.value = true
    socketLastError.value = ''
    updateSocketStage('connected', `[connect] 实时通道已连接：${socketUrl}`)
  },
  onDisconnect: () => {
    if (!stompClient) {
      return
    }
    socketConnected.value = false
    updateSocketStage('idle', '[disconnect] 实时通道已断开')
  },
  onStompError: (frame) => {
    if (!stompClient) {
      return
    }
    socketConnected.value = false
    const detail = String(frame?.headers?.message || frame?.body || 'STOMP 握手失败').trim()
    updateSocketStage('stomp-error', `[stomp] ${detail}`, { asError: true, level: 'error' })
  },
  onWebSocketClose: (event) => {
    if (!stompClient) {
      return
    }
    socketConnected.value = false
    const reason = String(event?.reason || '').trim()
    const code = Number(event?.code) || 0
    const wasClean = Boolean(event?.wasClean)
    const detail = reason || (code ? `WebSocket 已关闭（code=${code}）` : 'WebSocket 已关闭')
    const asError = code !== 1000 && code !== 1001 || !wasClean
    updateSocketStage('ws-close', `[ws-close:${code || 'unknown'}|clean=${wasClean ? '1' : '0'}] ${detail}`, {
      asError,
      level: asError ? 'warn' : 'info'
    })
  },
  onWebSocketError: (event) => {
    if (!stompClient) {
      return
    }
    socketConnected.value = false
    const reason = String((event as { message?: string } | undefined)?.message || '').trim()
    const eventType = String((event as { type?: string } | undefined)?.type || '').trim() || 'error'
    updateSocketStage('ws-error', `[ws:${eventType}] ${reason || 'WebSocket 连接失败'}`, {
      asError: true,
      level: 'warn'
    })
  },
  onChangeState: (state) => {
    console.info('[ballshow-mobile][realtime]', `[state] activation=${String(state)}`)
  }
})
}

export const connectSocket = (token = getToken()) => {
  if (!token) {
    updateSocketStage('auth-missing', '[auth] 未登录，无法建立实时连接', {
      asError: true,
      level: 'warn'
    })
    return null
  }

  const platform = resolveRuntimePlatform()

  if (activeToken && activeToken !== token) {
    updateSocketStage('token-rotated', '[token] 登录态变更，重建实时连接', {
      level: 'info'
    })
    deactivateClient('token-rotated')
  }

  if (platform === 'app-plus') {
    if (stompClient?.active) {
      return stompClient
    }

    probeRealtimeEndpoint()
    const socketUrl = resolveSocketWebSocketUrl()
    socketLastError.value = ''
    activeToken = token
    updateSocketStage('connecting', `[connect] 正在连接实时通道：${socketUrl} rev=${REALTIME_STOMP_REV}`)

    const client = createStompClient(token, socketUrl, () => {
      const NativeWebSocket = (globalThis as typeof globalThis & {
        WebSocket?: new (url: string, protocols?: string | string[]) => WebSocket
      }).WebSocket

      if (!shouldForceBridgeSocketTransport() && shouldUseUniSocketTransport()) {
        console.info(
          '[ballshow-mobile][realtime]',
          `[transport] App: UniSocket 直连 ${socketUrl} protocols=${APP_STOMP_PROTOCOLS.join(',')} source=${APP_REALTIME_TRANSPORT}`
        )
        return new UniSocket(socketUrl, APP_STOMP_PROTOCOLS) as unknown as WebSocket
      }

      if (!shouldForceBridgeSocketTransport() && shouldAllowNativeSocketTransport() && typeof NativeWebSocket === 'function') {
        console.info(
          '[ballshow-mobile][realtime]',
          `[transport] App: Native WebSocket 直连 ${socketUrl} protocols=${APP_STOMP_PROTOCOLS.join(',')} source=${APP_REALTIME_TRANSPORT}`
        )
        return new NativeWebSocket(socketUrl, APP_STOMP_PROTOCOLS)
      }

      console.info(
        '[ballshow-mobile][realtime]',
        `[transport] App: BridgedWebSocket 直连 ${socketUrl} protocols=${APP_STOMP_PROTOCOLS.join(',')} source=${APP_REALTIME_TRANSPORT}`
      )
      return new BridgedWebSocket(socketUrl, APP_STOMP_PROTOCOLS) as unknown as WebSocket
    })

    stompClient = client
    client.activate()
    ensureAppStompHandlerStarted(client)
    return client
  }

  if (stompClient?.active) {
    return stompClient
  }

  const socketUrl = resolveSocketUrl()
  socketLastError.value = ''
  activeToken = token
  updateSocketStage('connecting', `[connect] 正在连接实时通道：${socketUrl} rev=${REALTIME_STOMP_REV}`)

  const client = createStompClient(token, socketUrl, () => {
    console.info('[ballshow-mobile][realtime]', `[transport] SockJS(websocket-only)：${socketUrl}`)
    return new SockJS(socketUrl, null, { transports: ['websocket'] }) as unknown as WebSocket
  })

  stompClient = client
  client.activate()
  return client
}

export const disconnectSocket = (reason = 'manual') => {
  deactivateClient(reason)
}

export const subscribeSocket = <T>(
  destination: string,
  callback: SocketCallback<T>
): StompSubscriptionLike | null => {
  if (!isClientReady(stompClient)) {
    return null
  }

  try {
    return stompClient.subscribe(destination, (message) => {
      callback(parseBody<T>(message.body))
    })
  } catch {
    return null
  }
}

export const sendSocket = (destination: string, body: unknown) => {
  if (!isClientReady(stompClient)) {
    return false
  }

  stompClient.publish({
    destination,
    body: JSON.stringify(body)
  })
  return true
}

export const ensureSocketConnected = async (
  timeoutMs = CONNECT_TIMEOUT_MS,
  token = getToken()
) => {
  if (!token) {
    throw new Error('未登录，无法建立实时连接')
  }

  try {
    connectSocket(token)
  } catch (error) {
    const message = (error as Error)?.message || '[connect] 实时连接初始化失败'
    updateSocketStage('init-failed', message, {
      asError: true,
      level: 'error'
    })
    throw new Error(message)
  }

  if (socketConnected.value) {
    return
  }

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      stopReady()
      stopError()
      const timeoutMessage = socketLastError.value ||
        (
          socketConnectStage.value === 'connecting'
            ? `[timeout] WebSocket 握手未响应（阶段：connecting）。请检查 ${resolveSocketInfoUrl()} 是否可达，并确认 Nginx 已放通 /ws/info、/ws/websocket（SockJS）与 /ws-native（App 原生）。`
            : `[timeout] 实时连接超时（当前阶段：${socketConnectStage.value}）`
        )
      updateSocketStage('timeout', timeoutMessage, {
        asError: true,
        level: 'warn'
      })
      reject(new Error(timeoutMessage))
    }, timeoutMs)

    const stopReady = watch(socketConnected, (ready) => {
      if (!ready) {
        return
      }
      clearTimeout(timer)
      stopReady()
      stopError()
      resolve()
    })

    const stopError = watch([socketLastError, socketConnectStage], ([message, stage]) => {
      if (!message || !shouldRejectConnectionWait(stage)) {
        return
      }
      clearTimeout(timer)
      stopReady()
      stopError()
      reject(new Error(message))
    })
  })
}
