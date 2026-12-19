function sanitizeEnvValue(value) {
  return String(value || '').trim().replace(/^['"]|['"]$/g, '')
}

function resolveOrigin(locationLike) {
  if (locationLike?.origin) {
    return locationLike.origin
  }
  return `${locationLike?.protocol || 'http:'}//${locationLike?.host || 'localhost'}`
}

function toWebSocketProtocol(protocol) {
  return protocol === 'https:' || protocol === 'wss:' ? 'wss:' : 'ws:'
}

export function resolveTrainingWebSocketUrl(rawUrl, locationLike = window.location) {
  const resolved = new URL(rawUrl, resolveOrigin(locationLike))
  if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
    resolved.protocol = toWebSocketProtocol(resolved.protocol)
  }
  if (resolved.protocol !== 'ws:' && resolved.protocol !== 'wss:') {
    resolved.protocol = toWebSocketProtocol(locationLike?.protocol)
  }
  return resolved.toString()
}

export function buildTrainingWebSocketCandidates(locationLike = window.location, env = import.meta.env) {
  const candidates = []
  const addCandidate = (rawUrl) => {
    if (!rawUrl) {
      return
    }
    const resolved = resolveTrainingWebSocketUrl(rawUrl, locationLike)
    if (!candidates.includes(resolved)) {
      candidates.push(resolved)
    }
  }

  const configuredUrl = sanitizeEnvValue(env?.VITE_APP_TRAINING_WS_URL)
  if (configuredUrl) {
    addCandidate(configuredUrl)
  }

  addCandidate('/training/ws')

  const hostname = locationLike?.hostname || 'localhost'
  if (hostname && locationLike?.protocol !== 'https:') {
    addCandidate(`http://${hostname}:8000/training/ws`)
  }

  return candidates
}

// ─── 带自动重连的 WebSocket 工厂 ────────────────────────

const DEFAULT_RETRY_COUNT = 3
const RETRY_BASE_DELAY_MS = 400

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

/**
 * 创建带自动重连的 WebSocket 连接
 *
 * @param {Object} options
 * @param {string} options.pathSuffix - WebSocket 路径后缀，如 '/training/ws' 或 '/training/ball/ws'
 * @param {function} [options.onMessage] - 收到消息回调
 * @param {function} [options.onConnecting] - 正在连接/重连回调
 * @param {function} [options.onConnected] - 连接成功回调 (url: string)
 * @param {function} [options.onDisconnected] - 连接断开回调
 * @param {function} [options.onReconnectFailed] - 重连全部失败回调
 * @param {Object|string|null} [options.connectMessage] - 建连后自动发送的初始化消息，null 表示禁用
 * @param {number} [options.maxRetries] - 最大重试次数，默认 3
 * @returns {{ send, stop, isOpen, droppedFrames }}
 */
export function createReconnectingWebSocket(options = {}) {
  const {
    pathSuffix = '/training/ball/ws',
    onMessage,
    onConnecting,
    onConnected,
    onDisconnected,
    onReconnectFailed,
    connectMessage = { type: 'start' },
    maxRetries = DEFAULT_RETRY_COUNT,
  } = options

  let socket = null
  let pendingSocket = null
  let connectionGeneration = 0
  let shouldReconnect = false
  let reconnecting = false
  let _droppedFrames = 0

  function buildCandidates() {
    const loc = window.location
    const env = import.meta.env
    const candidates = []
    const add = (rawUrl) => {
      if (!rawUrl) return
      const resolved = resolveTrainingWebSocketUrl(rawUrl, loc)
      // 替换路径后缀
      const base = resolved.replace(/\/training\/ws$/, '')
      const full = base + pathSuffix
      if (!candidates.includes(full)) candidates.push(full)
    }
    const configured = sanitizeEnvValue(env?.VITE_APP_TRAINING_WS_URL)
    if (configured) add(configured)
    add('/training/ws')
    const hostname = loc?.hostname || 'localhost'
    if (hostname && loc?.protocol !== 'https:') {
      add(`http://${hostname}:8000/training/ws`)
    }
    return candidates
  }

  function sendConnectMessage(ws) {
    if (connectMessage == null) {
      return
    }
    ws.send(typeof connectMessage === 'string' ? connectMessage : JSON.stringify(connectMessage))
  }

  function connectOnce(url) {
    return new Promise((resolve, reject) => {
      let settled = false
      const ws = new WebSocket(url)
      pendingSocket = ws
      const fail = (message) => {
        if (settled) return
        settled = true
        if (pendingSocket === ws) pendingSocket = null
        try { ws.close() } catch { /* ignore */ }
        reject(new Error(message))
      }
      ws.onopen = () => {
        if (settled) return
        settled = true
        if (pendingSocket === ws) pendingSocket = null
        resolve(ws)
      }
      ws.onerror = () => fail(`WebSocket connect failed: ${url}`)
      ws.onclose = () => fail(`WebSocket closed before ready: ${url}`)
    })
  }

  async function connectWithRetry(generation) {
    const candidates = buildCandidates()
    let lastError = null
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      if (generation !== connectionGeneration || !shouldReconnect) throw new Error('WebSocket connection cancelled')
      onConnecting?.()
      for (const url of candidates) {
        if (generation !== connectionGeneration || !shouldReconnect) throw new Error('WebSocket connection cancelled')
        try {
          const ws = await connectOnce(url)
          return { ws, url }
        } catch (error) {
          lastError = error
          if (generation !== connectionGeneration || !shouldReconnect) throw error
        }
      }
      if (attempt < maxRetries - 1) {
        await wait(RETRY_BASE_DELAY_MS * (2 ** attempt))
      }
    }
    throw lastError || new Error('WebSocket 连接失败')
  }

  function bindSocket(ws) {
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        onMessage?.(data)
      } catch { /* ignore malformed */ }
    }
    ws.onerror = () => {
      onDisconnected?.()
    }
    ws.onclose = () => {
      onDisconnected?.()
      if (shouldReconnect) {
        reconnect()
      }
    }
  }

  async function reconnect() {
    if (!shouldReconnect || reconnecting) return
    const generation = connectionGeneration
    reconnecting = true
    try {
      const { ws, url } = await connectWithRetry(generation)
      if (generation !== connectionGeneration || !shouldReconnect) {
        ws.close()
        return
      }
      socket = ws
      bindSocket(ws)
      sendConnectMessage(ws)
      onConnected?.(url)
    } catch {
      if (generation === connectionGeneration && shouldReconnect) onReconnectFailed?.()
    } finally {
      reconnecting = false
    }
  }

  return {
    async start() {
      shouldReconnect = true
      const generation = ++connectionGeneration
      _droppedFrames = 0
      try {
        onConnecting?.()
        const { ws, url } = await connectWithRetry(generation)
        if (generation !== connectionGeneration || !shouldReconnect) {
          ws.close()
          return false
        }
        socket = ws
        bindSocket(ws)
        sendConnectMessage(ws)
        onConnected?.(url)
        return true
      } catch {
        if (generation === connectionGeneration && shouldReconnect) onReconnectFailed?.()
        return false
      }
    },

    send(data) {
      if (!socket || socket.readyState !== WebSocket.OPEN) {
        _droppedFrames++
        return false
      }
      socket.send(typeof data === 'string' ? data : JSON.stringify(data))
      return true
    },

    sendBinary(data) {
      if (!socket || socket.readyState !== WebSocket.OPEN) {
        _droppedFrames++
        return false
      }
      socket.send(data)
      return true
    },

    stop() {
      shouldReconnect = false
      connectionGeneration += 1
      reconnecting = false
      if (pendingSocket) {
        pendingSocket.close()
        pendingSocket = null
      }
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'stop' }))
      }
      if (socket) {
        socket.close()
        socket = null
      }
    },

    get isOpen() {
      return socket?.readyState === WebSocket.OPEN
    },

    get droppedFrames() {
      return _droppedFrames
    },
  }
}
