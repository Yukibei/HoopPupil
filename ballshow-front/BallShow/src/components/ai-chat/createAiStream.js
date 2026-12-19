import { ref } from 'vue'

const STREAM_TIMEOUT_MS = 180000

export function createAiStream(streamAssistantChat, options = {}) {
  const timeoutMs = options.timeoutMs ?? STREAM_TIMEOUT_MS
  const streaming = ref(false)
  const abortController = ref(null)
  const signal = ref(null)

  async function startStream(payload, handlers = {}) {
    if (streaming.value) {
      stopStream()
    }

    const controller = new AbortController()
    let timedOut = false
    const timeoutId = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)
    abortController.value = controller
    signal.value = controller.signal
    streaming.value = true

    try {
      await streamAssistantChat(payload, {
        signal: controller.signal,
        onEvent: handlers.onEvent
      })
    } catch (error) {
      if (timedOut) {
        await handlers.onError?.(new Error('AI 回复超时，正在停止任务，请稍后查看执行记录'))
      } else if (controller.signal.aborted) {
        handlers.onAbort?.()
      } else {
        await handlers.onError?.(error)
      }
    } finally {
      clearTimeout(timeoutId)
      // 只在自己仍是 active controller 时才清全局 streaming 状态。
      // 防止旧 stream 被新 stream 的 stopStream() abort 后，旧 stream 的 finally
      // 异步执行时把新 stream 的 streaming.value 错误清成 false，造成 UI 状态混乱。
      const isActiveOwner = abortController.value === controller
      if (isActiveOwner) {
        abortController.value = null
        signal.value = null
        streaming.value = false
      }
      try {
        await handlers.onFinally?.()
      } catch (error) {
        await handlers.onError?.(error)
      }
    }
  }

  function stopStream() {
    abortController.value?.abort()
  }

  return {
    streaming,
    signal,
    startStream,
    stopStream
  }
}
