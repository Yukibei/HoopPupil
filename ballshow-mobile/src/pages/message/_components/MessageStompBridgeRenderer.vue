<template>
  <view class="message-stomp-bridge">
    <view
      class="message-stomp-bridge__inner"
      :session-payload="sessionPayload"
      :change:session-payload="wsBridge.onSessionPayloadChange"
    />
    <view
      class="message-stomp-bridge__inner"
      :command-payload="commandPayload"
      :change:command-payload="wsBridge.onCommandPayloadChange"
    />
  </view>
</template>

<script lang="ts">
interface RenderBridgeReadyPayload {
  ts?: number
}

export default {
  name: 'MessageStompBridgeRenderer',
  props: {
    sessionPayload: {
      type: String,
      default: ''
    },
    commandPayload: {
      type: String,
      default: ''
    }
  },
  emits: ['render-ready', 'bridge-event'],
  data() {
    return {
      wsBridge: {
        onSessionPayloadChange: null as unknown,
        onCommandPayloadChange: null as unknown
      }
    }
  },
  methods: {
    onRenderBridgeReady(payload: RenderBridgeReadyPayload = {}) {
      this.$emit('render-ready', payload)
    },
    onBridgeEvent(payload: unknown) {
      this.$emit('bridge-event', payload)
    }
  }
}
</script>

<script module="wsBridge" lang="renderjs">
const LOG_PREFIX = '[ballshow-mobile][realtime][view]'
const RECONNECT_DELAY_MS = 900
const HEARTBEAT_INTERVAL_MS = 15000

const serializePayload = (payload) => {
  try {
    return JSON.stringify(payload)
  } catch (_) {
    return String(payload)
  }
}

const buildFrame = (command, headers, body) => {
  const headerLines = Object.keys(headers || {}).map((key) => `${key}:${headers[key]}`)
  return `${command}\n${headerLines.join('\n')}\n\n${body || ''}\u0000`
}

const parseFrame = (rawFrame) => {
  const normalized = String(rawFrame || '').replace(/\r/g, '')
  const separatorIndex = normalized.indexOf('\n\n')
  const head = separatorIndex >= 0 ? normalized.slice(0, separatorIndex) : normalized
  const body = separatorIndex >= 0 ? normalized.slice(separatorIndex + 2) : ''
  const lines = head.split('\n').filter(Boolean)
  const command = String(lines.shift() || '').trim()
  const headers = {}

  lines.forEach((line) => {
    const index = line.indexOf(':')
    if (index <= 0) {
      return
    }
    const key = line.slice(0, index).trim()
    headers[key] = line.slice(index + 1).trim()
  })

  return { command, headers, body }
}

const toText = (payload) => {
  if (typeof payload === 'string') {
    return payload
  }
  if (payload == null) {
    return ''
  }
  return String(payload)
}

export default {
  data() {
    return {
      ws: null,
      buffer: '',
      sessionKey: '',
      desiredActive: false,
      currentUrl: '',
      currentToken: '',
      currentProtocols: [],
      reconnectTimer: null,
      heartbeatTimer: null,
      manualClose: false,
      connected: false,
      subscriptions: {}
    }
  },
  mounted() {
    console.info(`${LOG_PREFIX} mounted`)
    this.$ownerInstance.callMethod('onRenderBridgeReady', { ts: Date.now() })
  },
  methods: {
    onSessionPayloadChange(newValue) {
      console.info(`${LOG_PREFIX} onSessionPayloadChange`, String(newValue || '').slice(0, 180))
      this.onSessionPayload(newValue)
    },
    onCommandPayloadChange(newValue) {
      console.info(`${LOG_PREFIX} onCommandPayloadChange`, String(newValue || '').slice(0, 180))
      this.onCommandPayload(newValue)
    },
    emitEvent(payload) {
      this.$ownerInstance.callMethod('onBridgeEvent', payload)
    },
    log(message, detail) {
      const suffix = detail === undefined ? '' : ` ${serializePayload(detail)}`
      console.info(`${LOG_PREFIX} ${message}${suffix}`)
      this.emitEvent({ type: 'log', message: `${message}${suffix}` })
    },
    clearReconnectTimer() {
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer)
        this.reconnectTimer = null
      }
    },
    clearHeartbeatTimer() {
      if (this.heartbeatTimer) {
        clearInterval(this.heartbeatTimer)
        this.heartbeatTimer = null
      }
    },
    safeCloseSocket(code, reason) {
      const socket = this.ws
      this.ws = null
      if (!socket) {
        return
      }
      try {
        socket.close(code || 1000, reason || '')
      } catch (_) {}
    },
    deactivate(code, reason) {
      this.manualClose = true
      this.connected = false
      this.buffer = ''
      this.clearReconnectTimer()
      this.clearHeartbeatTimer()
      this.safeCloseSocket(code, reason)
    },
    scheduleReconnect(expectedSessionKey) {
      if (!this.desiredActive || this.reconnectTimer) {
        return
      }

      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = null
        if (!this.desiredActive || this.sessionKey !== expectedSessionKey) {
          return
        }
        this.openSocket(expectedSessionKey)
      }, RECONNECT_DELAY_MS)
    },
    startHeartbeat() {
      this.clearHeartbeatTimer()
      this.heartbeatTimer = setInterval(() => {
        if (!this.ws || this.ws.readyState !== 1 || !this.connected) {
          return
        }
        try {
          this.ws.send('\n')
        } catch (_) {}
      }, HEARTBEAT_INTERVAL_MS)
    },
    sendRaw(payload) {
      if (!this.ws || this.ws.readyState !== 1) {
        return false
      }
      this.ws.send(payload)
      return true
    },
    sendConnectFrame() {
      const connectFrame = buildFrame('CONNECT', {
        'accept-version': '1.2,1.1,1.0',
        'heart-beat': '15000,15000',
        Authorization: `Bearer ${this.currentToken}`
      }, '')
      this.sendRaw(connectFrame)
      this.log('stomp-connect', { url: this.currentUrl })
    },
    sendSubscribe(destination, subscriptionId) {
      if (!destination || !subscriptionId) {
        return
      }
      this.sendRaw(buildFrame('SUBSCRIBE', { id: subscriptionId, destination, ack: 'auto' }, ''))
    },
    sendUnsubscribe(subscriptionId) {
      if (!subscriptionId) {
        return
      }
      this.sendRaw(buildFrame('UNSUBSCRIBE', { id: subscriptionId }, ''))
    },
    sendMessage(destination, body) {
      if (!destination) {
        return
      }
      const payload = toText(body)
      this.sendRaw(buildFrame('SEND', {
        destination,
        'content-type': 'application/json',
        'content-length': String(payload.length)
      }, payload))
    },
    replaySubscriptions() {
      Object.keys(this.subscriptions).forEach((destination) => {
        this.sendSubscribe(destination, this.subscriptions[destination])
      })
    },
    handleTransportMessage(rawData) {
      this.buffer += toText(rawData)
      while (this.buffer.includes('\u0000')) {
        const terminatorIndex = this.buffer.indexOf('\u0000')
        const rawFrame = this.buffer.slice(0, terminatorIndex)
        this.buffer = this.buffer.slice(terminatorIndex + 1)
        if (!rawFrame || rawFrame === '\n') {
          continue
        }
        this.handleStompFrame(parseFrame(rawFrame))
      }
    },
    handleStompFrame(frame) {
      if (!frame.command) {
        return
      }
      if (frame.command === 'CONNECTED') {
        this.connected = true
        this.startHeartbeat()
        this.replaySubscriptions()
        this.emitEvent({ type: 'connected' })
        this.log('stomp-connected', frame.headers)
        return
      }
      if (frame.command === 'MESSAGE') {
        this.emitEvent({
          type: 'message',
          destination: frame.headers.destination || '',
          body: frame.body || ''
        })
        return
      }
      if (frame.command === 'ERROR') {
        this.emitEvent({
          type: 'error',
          phase: 'stomp',
          message: frame.headers.message || frame.body || 'STOMP ERROR',
          body: frame.body || ''
        })
        this.log('stomp-error', frame)
      }
    },
    openSocket(expectedSessionKey) {
      if (!this.desiredActive) {
        return
      }
      if (typeof WebSocket === 'undefined') {
        this.emitEvent({ type: 'error', phase: 'transport', message: 'renderjs 环境不存在 WebSocket' })
        return
      }
      this.manualClose = false
      this.connected = false
      this.buffer = ''
      this.safeCloseSocket(1000, 'replace')
      const socket = new WebSocket(this.currentUrl, this.currentProtocols)
      this.ws = socket
      this.log('transport-open', { url: this.currentUrl, protocols: this.currentProtocols })

      socket.onopen = () => {
        if (this.ws !== socket || this.sessionKey !== expectedSessionKey) {
          return
        }
        this.sendConnectFrame()
      }
      socket.onmessage = (event) => {
        if (this.ws !== socket || this.sessionKey !== expectedSessionKey) {
          return
        }
        this.handleTransportMessage(event && event.data)
      }
      socket.onerror = () => {
        if (this.ws !== socket || this.sessionKey !== expectedSessionKey) {
          return
        }
        this.emitEvent({ type: 'error', phase: 'transport', message: 'WebSocket transport error' })
        this.log('transport-error')
      }
      socket.onclose = (event) => {
        if (this.ws === socket) {
          this.ws = null
        }
        if (this.sessionKey !== expectedSessionKey) {
          return
        }
        this.connected = false
        this.buffer = ''
        this.clearHeartbeatTimer()
        this.emitEvent({
          type: 'close',
          code: event && typeof event.code === 'number' ? event.code : 1006,
          reason: event && event.reason ? event.reason : '',
          wasClean: !!(event && event.wasClean)
        })
        this.log('transport-close', {
          code: event && typeof event.code === 'number' ? event.code : 1006,
          reason: event && event.reason ? event.reason : '',
          wasClean: !!(event && event.wasClean)
        })
        if (!this.manualClose) {
          this.scheduleReconnect(expectedSessionKey)
        }
      }
    },
    onSessionPayload(newValue) {
      console.info(`${LOG_PREFIX} onSessionPayload raw`, String(newValue || '').slice(0, 180))
      let payload = null
      try {
        payload = JSON.parse(String(newValue || ''))
      } catch (_) {
        return
      }
      if (!payload || !payload.active) {
        this.desiredActive = false
        this.deactivate(1000, 'inactive')
        return
      }

      const nextUrl = String(payload.url || '').trim()
      const nextToken = String(payload.token || '').trim()
      const nextProtocols = Array.isArray(payload.protocols) ? payload.protocols.filter(Boolean) : []
      if (!nextUrl || !nextToken) {
        this.emitEvent({ type: 'error', phase: 'transport', message: '视图层 WebSocket 缺少 url 或 token' })
        return
      }
      if (String(payload.seq || '') === this.sessionKey && this.currentUrl === nextUrl && this.currentToken === nextToken) {
        console.info(`${LOG_PREFIX} onSessionPayload duplicated`, this.sessionKey)
        return
      }

      this.desiredActive = true
      this.sessionKey = String(payload.seq || Date.now())
      this.currentUrl = nextUrl
      this.currentToken = nextToken
      this.currentProtocols = nextProtocols
      this.openSocket(this.sessionKey)
    },
    onCommandPayload(newValue) {
      console.info(`${LOG_PREFIX} onCommandPayload raw`, String(newValue || '').slice(0, 180))
      let payload = null
      try {
        payload = JSON.parse(String(newValue || ''))
      } catch (_) {
        return
      }
      if (!payload || !payload.type) {
        return
      }
      if (payload.type === 'subscribe') {
        const destination = String(payload.destination || '').trim()
        const subscriptionId = String(payload.subscriptionId || '').trim()
        if (!destination || !subscriptionId) {
          return
        }
        this.subscriptions[destination] = subscriptionId
        if (this.connected) {
          this.sendSubscribe(destination, subscriptionId)
        }
        return
      }
      if (payload.type === 'unsubscribe') {
        const destination = String(payload.destination || '').trim()
        const subscriptionId = String(payload.subscriptionId || '').trim() || this.subscriptions[destination]
        if (destination) {
          delete this.subscriptions[destination]
        }
        if (this.connected) {
          this.sendUnsubscribe(subscriptionId)
        }
        return
      }
      if (payload.type === 'send') {
        if (!this.connected) {
          this.emitEvent({ type: 'error', phase: 'stomp', message: 'STOMP 尚未连接，无法发送消息' })
          return
        }
        this.sendMessage(payload.destination, payload.body)
      }
    }
  }
}
</script>

<style scoped lang="scss">
.message-stomp-bridge {
  width: 0;
  height: 0;
  opacity: 0;
  overflow: hidden;
  pointer-events: none;
}

.message-stomp-bridge__inner {
  width: 0;
  height: 0;
  overflow: hidden;
}
</style>
