<template>
  <view class="realtime-bridge">
    <view
      class="realtime-bridge__inner"
      :command-json="commandJson"
      :change:command-json="wsBridge.onCommandChange"
    />
    <view class="realtime-bridge__command-text">{{ commandJson }}</view>
  </view>
</template>

<script lang="ts">
import {
  handleBridgeEvent,
  markRealtimeBridgeViewReady,
  markRealtimeBridgeViewUnmounted,
  type BridgeEvent
} from '../../utils/realtime/bridgedWebSocket'

const BRIDGE_NOOP_COMMAND_JSON = JSON.stringify({ type: 'noop', seq: 0 })

interface RenderBridgeReadyPayload {
  ts?: number
}

let realtimeBridgeInstanceSeq = 0

export default {
  name: 'RealtimeBridge',
  props: {
    commandJson: {
      type: String,
      default: BRIDGE_NOOP_COMMAND_JSON
    }
  },
  watch: {
    commandJson(nextValue: string) {
      console.info('[ballshow-mobile][realtime]', `[RealtimeBridge] prop updated len=${String(nextValue || '').length}`)
    }
  },
  data() {
    return {
      bridgeViewId: ++realtimeBridgeInstanceSeq,
      wsBridge: {
        onCommandChange: null as unknown
      }
    }
  },
  beforeUnmount() {
    markRealtimeBridgeViewUnmounted(this.bridgeViewId)
    console.info('[ballshow-mobile][realtime]', `[RealtimeBridge] beforeUnmount id=${this.bridgeViewId}`)
  },
  methods: {
    onRenderBridgeReady(payload: RenderBridgeReadyPayload = {}) {
      markRealtimeBridgeViewReady(this.bridgeViewId)
      console.info(
        '[ballshow-mobile][realtime]',
        `[RealtimeBridge] renderjs ready id=${this.bridgeViewId} ts=${payload.ts || 0}`
      )
    },
    onBridgeEvent(event: BridgeEvent) {
      handleBridgeEvent(event)
    }
  }
}
</script>

<script module="wsBridge" lang="renderjs">
const toText = (value) => {
  if (typeof value === 'string') {
    return value
  }
  if (value == null) {
    return ''
  }
  return String(value)
}

const sanitizeDebugText = (value) =>
  toText(value).replace(
    /(Authorization:Bearer\s+)([A-Za-z0-9._-]+)/g,
    (_matched, prefix, token) => {
      if (token.length <= 12) {
        return `${prefix}${token}`
      }
      return `${prefix}${token.slice(0, 6)}...${token.slice(-4)}`
    }
  )

export default {
  data() {
    return {
      sockets: {},
      lastSeq: 0,
      commandSourceElement: null,
      commandObserver: null,
      commandPollTimer: null,
      lastObservedCommandText: ''
    }
  },
  mounted() {
    console.info('[realtime-bridge][renderjs] mounted')
    this.$ownerInstance.callMethod('onRenderBridgeReady', { ts: Date.now() })
    this.bindCommandSource()
  },
  beforeDestroy() {
    this.teardown()
  },
  beforeUnmount() {
    this.teardown()
  },
  methods: {
    teardown() {
      try {
        if (this.commandObserver && typeof this.commandObserver.disconnect === 'function') {
          this.commandObserver.disconnect()
        }
      } catch (_) {}
      if (this.commandPollTimer) {
        clearInterval(this.commandPollTimer)
      }
      this.commandSourceElement = null
      this.commandObserver = null
      this.commandPollTimer = null
      this.lastObservedCommandText = ''
    },
    bindCommandSource(attempt = 0) {
      if (typeof document === 'undefined') {
        return
      }
      const elements = document.querySelectorAll('.realtime-bridge__command-text')
      const element = elements && elements.length > 0 ? elements[elements.length - 1] : null
      if (!element) {
        if (attempt < 8) {
          setTimeout(() => {
            this.bindCommandSource(attempt + 1)
          }, 80)
        } else {
          console.warn('[realtime-bridge][renderjs] commandSource:not-found')
        }
        return
      }
      this.commandSourceElement = element
      this.lastObservedCommandText = String(
        element.textContent || element.innerText || ''
      ).trim()
      console.info('[realtime-bridge][renderjs] commandSource:bound')
      console.info(
        '[realtime-bridge][renderjs] commandSource:baseline',
        this.lastObservedCommandText.length
      )
      this.observeCommandSource(this.$ownerInstance)
      this.consumeCommandSourceText(this.$ownerInstance)
    },
    observeCommandSource(ownerInstance) {
      if (!this.commandSourceElement) {
        return
      }
      if (typeof MutationObserver === 'function') {
        try {
          this.commandObserver = new MutationObserver(() => {
            this.consumeCommandSourceText(ownerInstance)
          })
          this.commandObserver.observe(this.commandSourceElement, {
            childList: true,
            characterData: true,
            subtree: true
          })
          console.info('[realtime-bridge][renderjs] commandSource:observer:ready')
        } catch (error) {
          console.error('[realtime-bridge][renderjs] commandSource:observer:error', error)
        }
      }
      if (!this.commandPollTimer) {
        this.commandPollTimer = setInterval(() => {
          this.consumeCommandSourceText(ownerInstance)
        }, 120)
        console.info('[realtime-bridge][renderjs] commandSource:poll:ready', 120)
      }
    },
    consumeCommandSourceText(ownerInstance) {
      const element = this.commandSourceElement
      if (!element) {
        return
      }
      const rawText = String(element.textContent || element.innerText || '').trim()
      if (!rawText || rawText === this.lastObservedCommandText) {
        return
      }
      this.lastObservedCommandText = rawText
      console.info('[realtime-bridge][renderjs] commandSource:update', rawText.length)
      this.handleCommandPayload(rawText, ownerInstance)
    },
    handleCommandPayload(newCommandJson, ownerInstance) {
      console.info(
        '[realtime-bridge][renderjs] onCommandChange raw',
        typeof newCommandJson,
        sanitizeDebugText(newCommandJson)
      )
      if (!newCommandJson) {
        return
      }

      let command = null
      try {
        command = JSON.parse(String(newCommandJson))
      } catch (error) {
        console.error('[realtime-bridge][renderjs] bad command json', error)
        return
      }

      if (!command || typeof command.seq !== 'number') {
        return
      }
      if (command.type === 'noop') {
        return
      }
      if (command.seq <= this.lastSeq) {
        return
      }
      this.lastSeq = command.seq
      console.info('[realtime-bridge][renderjs] command received', command.type, command.seq)

      switch (command.type) {
        case 'create':
          this.createSocket(command, ownerInstance)
          break
        case 'send':
          this.sendSocketPayload(command)
          break
        case 'close':
          this.closeSocket(command)
          break
        default:
          break
      }
    },
    onCommandChange(newCommandJson, _oldCommandJson, ownerInstance) {
      this.handleCommandPayload(newCommandJson, ownerInstance)
    },
    createSocket(command, ownerInstance) {
      const socketId = String(command.id)
      try {
        console.info('[realtime-bridge][renderjs] new WebSocket', command.url, command.protocols)
        const ws = Array.isArray(command.protocols) && command.protocols.length > 0
          ? new WebSocket(command.url, command.protocols)
          : new WebSocket(command.url)

        this.sockets[socketId] = ws

        ws.onopen = () => {
          console.info('[realtime-bridge][renderjs] open', socketId)
          ownerInstance.callMethod('onBridgeEvent', { id: command.id, type: 'open' })
        }
        ws.onmessage = (event) => {
          ownerInstance.callMethod('onBridgeEvent', {
            id: command.id,
            type: 'message',
            data: toText(event && event.data)
          })
        }
        ws.onclose = (event) => {
          console.info('[realtime-bridge][renderjs] close', socketId, event && event.code, event && event.reason)
          delete this.sockets[socketId]
          ownerInstance.callMethod('onBridgeEvent', {
            id: command.id,
            type: 'close',
            code: event && typeof event.code === 'number' ? event.code : 1006,
            reason: event && event.reason ? String(event.reason) : '',
            wasClean: Boolean(event && event.wasClean)
          })
        }
        ws.onerror = () => {
          console.error('[realtime-bridge][renderjs] error', socketId)
          ownerInstance.callMethod('onBridgeEvent', {
            id: command.id,
            type: 'error',
            message: 'websocket-error'
          })
        }
      } catch (error) {
        const message = error && error.message ? String(error.message) : String(error)
        console.error('[realtime-bridge][renderjs] new WebSocket threw', message)
        ownerInstance.callMethod('onBridgeEvent', { id: command.id, type: 'error', message })
        ownerInstance.callMethod('onBridgeEvent', {
          id: command.id,
          type: 'close',
          code: 1006,
          reason: message,
          wasClean: false
        })
      }
    },
    sendSocketPayload(command) {
      const ws = this.sockets[String(command.id)]
      if (!ws || ws.readyState !== 1) {
        console.warn(
          '[realtime-bridge][renderjs] send skipped',
          command.id,
          ws ? ws.readyState : 'missing'
        )
        return
      }
      try {
        ws.send(command.data)
      } catch (error) {
        console.error('[realtime-bridge][renderjs] send failed', error)
      }
    },
    closeSocket(command) {
      const ws = this.sockets[String(command.id)]
      if (!ws) {
        console.warn('[realtime-bridge][renderjs] close skipped missing socket', command.id)
        return
      }
      try {
        ws.close(command.code, command.reason)
      } catch (error) {
        console.error('[realtime-bridge][renderjs] close failed', error)
      }
    }
  }
}
</script>

<style scoped>
.realtime-bridge {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
  opacity: 0;
}

.realtime-bridge__inner {
  width: 0;
  height: 0;
  overflow: hidden;
}

.realtime-bridge__command-text {
  width: 0;
  height: 0;
  overflow: hidden;
  opacity: 0;
  font-size: 0;
  line-height: 0;
}
</style>
