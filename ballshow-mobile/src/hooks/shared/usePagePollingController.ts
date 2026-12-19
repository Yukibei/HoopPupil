import { ref } from 'vue'
import { onHide, onUnload } from '@dcloudio/uni-app'

export const usePagePollingController = () => {
  const activeToken = ref(0)

  const cancelPolling = () => {
    activeToken.value += 1
  }

  const beginPolling = () => {
    cancelPolling()
    return activeToken.value
  }

  const isPollingActive = (token: number) => token === activeToken.value

  onHide(cancelPolling)
  onUnload(cancelPolling)

  return {
    cancelPolling,
    beginPolling,
    isPollingActive
  }
}
