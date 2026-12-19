<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import LobsterFloatingRoot from '../ai-assistant/floating/LobsterFloatingRoot.vue'
// #ifdef APP-PLUS
import RealtimeBridge from '../realtime/RealtimeBridge.vue'
import { bridgeCommandPayload } from '../../utils/realtime/bridgedWebSocket'
// #endif
import {
  activateAppFloatingLayer,
  createAppFloatingLayerId,
  removeAppFloatingLayer,
  useIsActiveAppFloatingLayer
} from './appFloatingLayerRegistry'

const layerId = createAppFloatingLayerId()
const active = useIsActiveAppFloatingLayer(layerId)

const activate = () => {
  activateAppFloatingLayer(layerId)
}

onMounted(activate)

onShow(() => {
  activate()
})

onUnmounted(() => {
  removeAppFloatingLayer(layerId)
})
</script>

<template>
  <view v-if="active" class="app-floating-layer">
    <!-- #ifdef APP-PLUS -->
    <RealtimeBridge :command-json="bridgeCommandPayload" />
    <!-- #endif -->
    <LobsterFloatingRoot />
  </view>
</template>

<style scoped lang="scss">
.app-floating-layer {
  position: fixed;
  inset: 0;
  z-index: 118;
  pointer-events: none;
}
</style>
