import { onUnmounted, watch, type WatchSource } from 'vue'
import {
  connectSocket,
  socketConnected,
  socketConnectStage,
  subscribeSocket,
  type StompSubscriptionLike
} from '../../utils/realtime/stomp'
import { getToken } from '../../utils/storage'

const SUBSCRIBE_RETRY_DELAY_MS = 500
const CONNECT_RETRY_DELAY_MS = 800
const CONNECT_BOOTSTRAP_THROTTLE_MS = 3000

const summarizePayload = (payload: unknown) => {
  if (!payload || typeof payload !== 'object') {
    return { kind: typeof payload }
  }

  const data = payload as Record<string, unknown>
  return {
    type: data.type,
    id: data.id,
    senderId: data.senderId,
    receiverId: data.receiverId,
    readByUserId: data.readByUserId
  }
}

export const useSocketQueueSubscription = <T>(
  destination: string,
  dependencies: WatchSource<unknown>[],
  enabled: () => boolean,
  handler: (payload: T) => void
) => {
  let subscription: StompSubscriptionLike | null = null
  let retryTimer: ReturnType<typeof setTimeout> | null = null
  let lastConnectBootstrapAt = 0

  const clearRetryTimer = () => {
    if (!retryTimer) {
      return
    }

    clearTimeout(retryTimer)
    retryTimer = null
  }

  const clearSubscription = () => {
    clearRetryTimer()
    subscription?.unsubscribe()
    if (subscription) {
      console.info('[ballshow-mobile][chat-realtime]', 'unsubscribe', { destination })
    }
    subscription = null
  }

  const scheduleRetry = (delayMs = SUBSCRIBE_RETRY_DELAY_MS) => {
    clearRetryTimer()
    retryTimer = setTimeout(() => {
      retryTimer = null
      ensureSubscription()
    }, delayMs)
  }

  const bootstrapSocket = () => {
    const token = getToken()
    if (!token) {
      console.warn('[ballshow-mobile][chat-realtime]', 'connect skipped: missing token', { destination })
      return
    }

    const now = Date.now()
    if (now - lastConnectBootstrapAt < CONNECT_BOOTSTRAP_THROTTLE_MS) {
      return
    }
    if (socketConnectStage.value === 'connecting' && lastConnectBootstrapAt > 0) {
      return
    }
    lastConnectBootstrapAt = now

    try {
      connectSocket(token)
      console.info('[ballshow-mobile][chat-realtime]', 'connect requested', {
        destination,
        stage: socketConnectStage.value
      })
    } catch (error) {
      console.warn('[ballshow-mobile][chat-realtime]', 'connect failed', {
        destination,
        message: error instanceof Error ? error.message : String(error)
      })
    }
  }

  const ensureSubscription = () => {
    if (!enabled()) {
      clearSubscription()
      return
    }

    if (subscription) {
      return
    }

    if (!socketConnected.value) {
      bootstrapSocket()
      scheduleRetry(CONNECT_RETRY_DELAY_MS)
      return
    }

    subscription = subscribeSocket<T>(destination, (payload) => {
      console.info('[ballshow-mobile][chat-realtime]', 'received', {
        destination,
        payload: summarizePayload(payload)
      })
      handler(payload)
    })
    if (!subscription) {
      console.warn('[ballshow-mobile][chat-realtime]', 'subscribe failed, will retry', { destination })
      scheduleRetry()
      return
    }

    console.info('[ballshow-mobile][chat-realtime]', 'subscribed', { destination })
  }

  watch([socketConnected, ...dependencies], ([connected]) => {
    if (enabled()) {
      if (!connected) {
        subscription?.unsubscribe()
        subscription = null
      }
      ensureSubscription()
      return
    }
    clearSubscription()
  }, { immediate: true })

  onUnmounted(() => {
    clearSubscription()
  })
}
