import { computed, ref } from 'vue'
import { onReady } from '@dcloudio/uni-app'
import { useAppStore } from '../../store/app'
import { resolveRuntimePlatform } from '../../utils/platform'

const STARTUP_SPLASH_DURATION_MS = 960
const ENABLE_APP_PLUS_STARTUP_SPLASH = false

export const useStartupSplash = () => {
  const appStore = useAppStore()
  const startupSplashVisible = ref(
    ENABLE_APP_PLUS_STARTUP_SPLASH &&
      resolveRuntimePlatform() === 'app-plus' &&
      appStore.consumeStartupSplash()
  )
  let hideTimer: ReturnType<typeof setTimeout> | null = null

  const clearTimers = () => {
    if (hideTimer) {
      clearTimeout(hideTimer)
      hideTimer = null
    }
  }

  const finishSplash = () => {
    clearTimers()
    startupSplashVisible.value = false
    appStore.markReady()
  }

  onReady(() => {
    if (!startupSplashVisible.value) {
      appStore.markReady()
      return
    }

    hideTimer = setTimeout(() => {
      finishSplash()
    }, STARTUP_SPLASH_DURATION_MS)
  })

  return {
    startupSplashVisible: computed(() => startupSplashVisible.value),
    finishStartupSplash: finishSplash
  }
}
