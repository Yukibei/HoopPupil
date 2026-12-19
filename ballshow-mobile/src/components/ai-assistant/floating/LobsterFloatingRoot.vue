<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import {
  getCurrentRoutePath,
  resolveLobsterFloatingPlacement,
  shouldShowLobsterFloating
} from '../../../utils/ai/mobile-agent'
import { useLobsterFloatingAgent } from '../../../hooks/ai/mobile-agent/useLobsterFloatingAgent'
import LobsterConfirmSheet from './LobsterConfirmSheet.vue'
import LobsterFloatingEntry from './LobsterFloatingEntry.vue'
import LobsterInputSheet from './LobsterInputSheet.vue'

const floatingVisible = ref(shouldShowLobsterFloating())
const currentRoute = ref(getCurrentRoutePath())
const {
  canSend,
  confirmRequest,
  automationSteps,
  answerText,
  imageAttachments,
  inputText,
  sending,
  sheetVisible,
  status,
  statusText,
  cancelConfirm,
  close,
  confirm,
  expandAssistant,
  open,
  pickImages,
  removeImageAttachment,
  send,
  stop
} = useLobsterFloatingAgent()

const entryLabel = computed(() => {
  if (status.value === 'idle') return ''
  return statusText.value
})

const placement = computed(() => resolveLobsterFloatingPlacement(currentRoute.value, status.value))

const handleVoice = () => {
  uni.showToast({ title: '语音播报准备中', icon: 'none' })
}

const handleQuickCommand = (value: string) => {
  inputText.value = value
}

const ROUTE_REFRESH_RETRY_DELAYS = [0, 80, 240, 600] as const
let routeRefreshTimers: ReturnType<typeof setTimeout>[] = []
let latestVisibleRouteState = ''

const refreshFloatingVisible = () => {
  const nextVisible = shouldShowLobsterFloating()
  const nextRoute = getCurrentRoutePath()
  const nextRouteState = `${nextVisible ? '1' : '0'}:${nextRoute}`
  if (latestVisibleRouteState === nextRouteState && floatingVisible.value === nextVisible) {
    return
  }
  latestVisibleRouteState = nextRouteState
  currentRoute.value = nextRoute
  floatingVisible.value = nextVisible
}

const handleFloatingRefresh = () => {
  clearRouteRefreshTimers()
  routeRefreshTimers = ROUTE_REFRESH_RETRY_DELAYS.map((delay) =>
    setTimeout(refreshFloatingVisible, delay)
  )
}

const clearRouteRefreshTimers = () => {
  routeRefreshTimers.forEach((timer) => clearTimeout(timer))
  routeRefreshTimers = []
}

onShow(() => {
  handleFloatingRefresh()
})

onMounted(() => {
  uni.$on('lobster-floating:refresh', handleFloatingRefresh)
  handleFloatingRefresh()
})

onUnmounted(() => {
  clearRouteRefreshTimers()
  uni.$off('lobster-floating:refresh', handleFloatingRefresh)
})
</script>

<template>
  <view v-if="floatingVisible" class="lobster-root">
    <LobsterFloatingEntry
      :status="status"
      :label="entryLabel"
      :placement="placement"
      @open="open"
    />
    <LobsterInputSheet
      v-model="inputText"
      :visible="sheetVisible"
      :sending="sending"
      :can-send="canSend"
      :status-text="statusText"
      :answer-text="answerText"
      :image-attachments="imageAttachments"
      :automation-steps="automationSteps"
      @send="send"
      @quick="handleQuickCommand"
      @pick-images="pickImages"
      @remove-image="removeImageAttachment"
      @stop="stop"
      @close="close"
      @expand="expandAssistant"
      @voice="handleVoice"
    />
    <LobsterConfirmSheet
      :visible="Boolean(confirmRequest)"
      :title="confirmRequest?.title || ''"
      :description="confirmRequest?.description || ''"
      :steps="confirmRequest?.steps || []"
      :confirm-text="confirmRequest?.confirmText || '继续'"
      :cancel-text="confirmRequest?.cancelText || '取消'"
      :loading="sending"
      @confirm="confirm"
      @cancel="cancelConfirm"
    />
  </view>
</template>

<style scoped lang="scss">
.lobster-root {
  position: fixed;
  inset: 0;
  z-index: 118;
  pointer-events: none;
}

.lobster-root :deep(.lobster-entry),
.lobster-root :deep(.lobster-sheet-mask),
.lobster-root :deep(.lobster-confirm-mask) {
  pointer-events: auto;
}
</style>
