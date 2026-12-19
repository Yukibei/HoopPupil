<template>
  <MessageStompBridgeRenderer
    :session-payload="sessionPayload"
    :command-payload="commandPayload"
    @render-ready="onRenderBridgeReady"
    @bridge-event="onBridgeEvent"
  />
</template>

<script lang="ts">
import MessageStompBridgeRenderer from './MessageStompBridgeRenderer.vue'
import {
  emitAppStompBridgeEvent,
  registerAppStompBridgeHost,
  unregisterAppStompBridgeHost,
  type AppStompBridgeHost
} from '../../../utils/realtime/appStompBridge'

interface RenderBridgeReadyPayload {
  ts?: number
}

const EMPTY_SESSION_PAYLOAD = JSON.stringify({
  active: false,
  url: '',
  token: '',
  protocols: [],
  seq: 0
})

const EMPTY_COMMAND_PAYLOAD = JSON.stringify({
  type: 'noop',
  seq: 0
})

export default {
  name: 'MessageStompBridge',
  components: {
    MessageStompBridgeRenderer
  },
  data() {
    return {
      sessionPayload: EMPTY_SESSION_PAYLOAD,
      commandPayload: EMPTY_COMMAND_PAYLOAD,
      bridgeHost: null as AppStompBridgeHost | null,
      hostRegistered: false,
      registerTimer: null as ReturnType<typeof setTimeout> | null
    }
  },
  mounted() {
    this.bridgeHost = {
      setSessionPayload: (payload) => {
        console.info('[ballshow-mobile][realtime][bridge-vue]', `[session] prop-update len=${payload.length}`)
        this.sessionPayload = payload
      },
      setCommandPayload: (payload) => {
        console.info('[ballshow-mobile][realtime][bridge-vue]', `[command] prop-update len=${payload.length}`)
        this.commandPayload = payload
      }
    }

    console.info('[ballshow-mobile][realtime][bridge-vue]', '[host] prepared, waiting renderjs ready')
  },
  beforeUnmount() {
    if (this.registerTimer) {
      clearTimeout(this.registerTimer)
      this.registerTimer = null
    }

    if (this.bridgeHost && this.hostRegistered) {
      unregisterAppStompBridgeHost(this.bridgeHost)
      this.hostRegistered = false
    }

    this.bridgeHost = null
  },
  methods: {
    onRenderBridgeReady(payload: RenderBridgeReadyPayload = {}) {
      console.info('[ballshow-mobile][realtime][bridge-vue]', `[renderjs-ready] ts=${payload.ts || 0}`)
      if (this.bridgeHost && !this.hostRegistered && !this.registerTimer) {
        this.registerTimer = setTimeout(() => {
          this.registerTimer = null
          if (!this.bridgeHost || this.hostRegistered) {
            return
          }
          registerAppStompBridgeHost(this.bridgeHost)
          this.hostRegistered = true
          console.info('[ballshow-mobile][realtime][bridge-vue]', '[host] registered after renderjs ready')
        }, 0)
      }
    },
    onBridgeEvent(payload: unknown) {
      emitAppStompBridgeEvent(payload as never)
    }
  }
}
</script>
