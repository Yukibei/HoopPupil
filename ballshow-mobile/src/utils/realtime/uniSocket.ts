// uni-app App-Plus 的逻辑层跑在 JSCore/V8，globalThis 上没有浏览器标准的
// WebSocket 全局。这里把 uni.connectSocket 包装成 WebSocket-like 对象，
// 供 stompjs 的 webSocketFactory 直接使用，跳过 SockJS 的降级链。

type SocketEventHandler<T> = ((event: T) => void) | null

interface UniSocketCloseResult {
  code?: number
  reason?: string
  wasClean?: boolean
}

interface UniSocketErrorResult {
  errMsg?: string
}

interface UniSocketMessageResult {
  data?: string | ArrayBuffer
}

interface UniSocketTaskLike {
  onOpen?: (cb: (res?: unknown) => void) => void
  onClose?: (cb: (res?: UniSocketCloseResult) => void) => void
  onError?: (cb: (res?: UniSocketErrorResult) => void) => void
  onMessage?: (cb: (res?: UniSocketMessageResult) => void) => void
  send?: (args: { data: string; success?: () => void; fail?: (err: unknown) => void }) => void
  close?: (args?: { code?: number; reason?: string }) => void
}

interface UniLike {
  connectSocket: (options: {
    url: string
    header?: Record<string, string>
    protocols?: string[]
    success?: (res?: unknown) => void
    fail?: (res?: UniSocketErrorResult) => void
    complete?: () => void
  }) => UniSocketTaskLike
  onSocketOpen?: (cb: (res?: unknown) => void) => void
  onSocketClose?: (cb: (res?: UniSocketCloseResult) => void) => void
  onSocketError?: (cb: (res?: UniSocketErrorResult) => void) => void
  onSocketMessage?: (cb: (res?: UniSocketMessageResult) => void) => void
  offSocketOpen?: (cb?: (res?: unknown) => void) => void
  offSocketClose?: (cb?: (res?: UniSocketCloseResult) => void) => void
  offSocketError?: (cb?: (res?: UniSocketErrorResult) => void) => void
  offSocketMessage?: (cb?: (res?: UniSocketMessageResult) => void) => void
  sendSocketMessage?: (args: { data: string; success?: () => void; fail?: (err: unknown) => void }) => void
  closeSocket?: (args?: { code?: number; reason?: string }) => void
}

const resolveUni = (): UniLike | null => {
  const scope = globalThis as typeof globalThis & {
    uni?: UniLike
    window?: { uni?: UniLike }
    self?: { uni?: UniLike }
  }
  return scope.uni || scope.window?.uni || scope.self?.uni || null
}

const shouldPassProtocolsToUniSocket = () => import.meta.env.VITE_UNI_SOCKET_PROTOCOLS === '1'
const UNISOCKET_REV = 'unisocket-task-only-v2'

export const canUseUniSocket = () => {
  const uniApi = resolveUni()
  return Boolean(uniApi && typeof uniApi.connectSocket === 'function')
}

export class UniSocket {
  public readyState = 0
  public binaryType = 'arraybuffer'
  public readonly url: string
  public protocol = ''
  public extensions = ''
  public bufferedAmount = 0

  public onopen: SocketEventHandler<Event> = null
  public onclose: SocketEventHandler<CloseEvent> = null
  public onerror: SocketEventHandler<Event> = null
  public onmessage: SocketEventHandler<MessageEvent<string>> = null

  private uniApi: UniLike | null = null
  private task: UniSocketTaskLike | null = null
  private globalOpenHandler?: (res?: unknown) => void
  private globalCloseHandler?: (res?: UniSocketCloseResult) => void
  private globalErrorHandler?: (res?: UniSocketErrorResult) => void
  private globalMessageHandler?: (res?: UniSocketMessageResult) => void

  constructor(url: string, protocols?: string[]) {
    this.url = url
    console.info('[ballshow-mobile][realtime]', `[UniSocket] rev=${UNISOCKET_REV} constructed url=${url} protocols=${(protocols || []).join(',') || '(none)'}`)
    const uniApi = resolveUni()
    if (!uniApi) {
      setTimeout(() => this.emitFailure('uni.connectSocket 不可用'), 0)
      return
    }
    this.uniApi = uniApi

    let callbackBound = false

    try {
      const socketProtocols = shouldPassProtocolsToUniSocket() && protocols && protocols.length > 0
        ? protocols
        : undefined
      this.task = uniApi.connectSocket({
        url,
        protocols: socketProtocols,
        success: () => {
          console.info(
            '[ballshow-mobile][realtime]',
            `[UniSocket] connectSocket success callback fired protocols=${socketProtocols ? '1' : '0'}`
          )
        },
        fail: (res) => {
          const message = String(res?.errMsg || 'unknown')
          console.error('[ballshow-mobile][realtime]', `[UniSocket] connectSocket fail callback fired: errMsg=${message}`)
        },
        complete: () => {
          // uni 要求 complete，空实现即可
        }
      })
      console.info('[ballshow-mobile][realtime]', `[UniSocket] connectSocket invoked, task=${this.task ? 'ok' : 'null'}`)
    } catch (error) {
      const message = (error as Error)?.message || 'connect-socket-failed'
      console.error('[ballshow-mobile][realtime]', `[UniSocket] connectSocket threw: ${message}`)
      setTimeout(() => this.emitFailure(message), 0)
      return
    }

    // 关键：优先使用 SocketTask 回调，避免和 uni.onSocket* 全局回调双绑导致事件串扰。
    try {
      if (this.canUseTaskCallbacks()) {
        this.bindTaskCallbacks()
        callbackBound = true
      }
    } catch (error) {
      const message = (error as Error)?.message || 'register-socket-callbacks-failed'
      console.warn('[ballshow-mobile][realtime]', `[UniSocket] task callbacks unavailable: ${message}`)
    }

    // 仅在 Task 回调不可用时，才退回全局回调模型。
    if (!callbackBound) {
      try {
        if (this.canUseGlobalCallbacks()) {
          this.bindGlobalCallbacks()
          callbackBound = true
          console.warn('[ballshow-mobile][realtime]', '[UniSocket] fallback to global socket callbacks')
        }
      } catch (error) {
        console.warn(
          '[ballshow-mobile][realtime]',
          `[UniSocket] global callbacks unavailable: ${(error as Error)?.message || String(error)}`
        )
      }
    }

    if (!callbackBound) {
      setTimeout(() => this.emitFailure('register-socket-callbacks-unavailable'), 0)
    }
  }

  send(data: string) {
    if (this.readyState !== 1) {
      return
    }

    if (this.task?.send) {
      this.task.send({ data })
      return
    }

    this.uniApi?.sendSocketMessage?.({ data })
  }

  close(code?: number, reason?: string) {
    if (this.readyState === 3) {
      return
    }

    this.readyState = 2
    if (this.task?.close) {
      this.task.close({ code, reason })
    } else {
      this.uniApi?.closeSocket?.({ code, reason })
    }
    this.teardownGlobalCallbacks()
  }

  private emitFailure(message: string) {
    this.readyState = 3
    this.teardownGlobalCallbacks()
    this.onerror?.({
      type: 'error',
      message
    } as unknown as Event)
    this.onclose?.({
      code: 1006,
      reason: message,
      wasClean: false
    } as CloseEvent)
  }

  private canUseTaskCallbacks() {
    return Boolean(
      this.task &&
      typeof this.task.onOpen === 'function' &&
      typeof this.task.onClose === 'function' &&
      typeof this.task.onError === 'function' &&
      typeof this.task.onMessage === 'function'
    )
  }

  private canUseGlobalCallbacks() {
    return Boolean(
      this.uniApi &&
      typeof this.uniApi.onSocketOpen === 'function' &&
      typeof this.uniApi.onSocketClose === 'function' &&
      typeof this.uniApi.onSocketError === 'function' &&
      typeof this.uniApi.onSocketMessage === 'function'
    )
  }

  private bindTaskCallbacks() {
    if (!this.task?.onOpen || !this.task.onClose || !this.task.onError || !this.task.onMessage) {
      throw new Error('socket-task-callbacks-unavailable')
    }
    console.info('[ballshow-mobile][realtime]', '[uniSocket] 使用 SocketTask 回调模型')

    this.task.onOpen(() => {
      if (this.readyState === 1) {
        return
      }
      this.readyState = 1
      this.onopen?.({ type: 'open' } as Event)
    })

    this.task.onClose((res) => {
      if (this.readyState === 3) {
        return
      }
      this.readyState = 3
      this.teardownGlobalCallbacks()
      this.onclose?.({
        code: typeof res?.code === 'number' ? res.code : 1006,
        reason: String(res?.reason || ''),
        wasClean: Boolean(res?.wasClean)
      } as CloseEvent)
    })

    this.task.onError((res) => {
      const message = String(res?.errMsg || 'unknown')
      console.error('[ballshow-mobile][realtime]', `[UniSocket] task.onError fired: errMsg=${message}`)
      this.onerror?.({
        type: 'error',
        message
      } as unknown as Event)
      if (this.readyState === 1) {
        // 已经 open 后出现 error 事件，优先等待 onClose，避免误判导致主动断线。
        return
      }
      if (this.readyState !== 3) {
        this.readyState = 3
        this.teardownGlobalCallbacks()
        this.onclose?.({
          code: 1006,
          reason: message,
          wasClean: false
        } as CloseEvent)
      }
    })

    this.task.onMessage((res) => {
      const raw = res?.data
      const text = typeof raw === 'string' ? raw : String(raw ?? '')
      this.onmessage?.({ data: text } as MessageEvent<string>)
    })
  }

  private bindGlobalCallbacks() {
    if (!this.uniApi?.onSocketOpen || !this.uniApi.onSocketClose || !this.uniApi.onSocketError || !this.uniApi.onSocketMessage) {
      throw new Error('global-socket-callbacks-unavailable')
    }

    if (this.globalOpenHandler || this.globalCloseHandler || this.globalErrorHandler || this.globalMessageHandler) {
      return
    }
    console.info('[ballshow-mobile][realtime]', '[uniSocket] 使用 uni.onSocket* 全局回调模型')

    this.globalOpenHandler = () => {
      if (this.readyState === 1) {
        return
      }
      this.readyState = 1
      this.onopen?.({ type: 'open' } as Event)
    }
    this.globalCloseHandler = (res) => {
      if (this.readyState === 3) {
        return
      }
      this.readyState = 3
      this.teardownGlobalCallbacks()
      this.onclose?.({
        code: typeof res?.code === 'number' ? res.code : 1006,
        reason: String(res?.reason || ''),
        wasClean: Boolean(res?.wasClean)
      } as CloseEvent)
    }
    this.globalErrorHandler = (res) => {
      const message = String(res?.errMsg || 'unknown')
      console.error('[ballshow-mobile][realtime]', `[UniSocket] global onError fired: errMsg=${message}`)
      this.onerror?.({
        type: 'error',
        message
      } as unknown as Event)
      if (this.readyState === 1) {
        // 已经 open 后出现 error 事件，优先等待 onClose，避免误判导致主动断线。
        return
      }
      if (this.readyState !== 3) {
        this.readyState = 3
        this.teardownGlobalCallbacks()
        this.onclose?.({
          code: 1006,
          reason: message,
          wasClean: false
        } as CloseEvent)
      }
    }
    this.globalMessageHandler = (res) => {
      const raw = res?.data
      const text = typeof raw === 'string' ? raw : String(raw ?? '')
      this.onmessage?.({ data: text } as MessageEvent<string>)
    }

    this.uniApi.onSocketOpen(this.globalOpenHandler)
    this.uniApi.onSocketClose(this.globalCloseHandler)
    this.uniApi.onSocketError(this.globalErrorHandler)
    this.uniApi.onSocketMessage(this.globalMessageHandler)
  }

  private teardownGlobalCallbacks() {
    if (!this.uniApi) {
      return
    }

    if (this.globalOpenHandler) {
      this.uniApi.offSocketOpen?.(this.globalOpenHandler)
      this.globalOpenHandler = undefined
    }
    if (this.globalCloseHandler) {
      this.uniApi.offSocketClose?.(this.globalCloseHandler)
      this.globalCloseHandler = undefined
    }
    if (this.globalErrorHandler) {
      this.uniApi.offSocketError?.(this.globalErrorHandler)
      this.globalErrorHandler = undefined
    }
    if (this.globalMessageHandler) {
      this.uniApi.offSocketMessage?.(this.globalMessageHandler)
      this.globalMessageHandler = undefined
    }
  }
}
