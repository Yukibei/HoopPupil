const DEFAULT_WAIT_TIMEOUT_MS = 30000
const DEFAULT_POLL_INTERVAL_MS = 50
const DEFAULT_ABORTED_MESSAGE = '已停止当前动作'

/**
 * 等待进度阶段消息。轮询过程中按 elapsed 时间依次触发。
 * 每条消息只触发一次。
 */
export const PROGRESS_MESSAGES = [
  { afterMs: 0, text: '正在等待后端处理...' },
  { afterMs: 5000, text: '还在处理中，模型正在逐帧分析...' },
  { afterMs: 15000, text: '快了，正在生成结果...' },
  { afterMs: 30000, text: '处理时间较长，请耐心等待...' }
]

function normalizeMessage(message, fallback) {
  return typeof message === 'string' && message.trim() ? message.trim() : fallback
}

function createAbortError(message) {
  return new Error(normalizeMessage(message, DEFAULT_ABORTED_MESSAGE))
}

function ensureNotAborted(signal, abortedMessage) {
  if (signal?.aborted) {
    throw createAbortError(abortedMessage)
  }
}

function sleep(ms, signal, abortedMessage) {
  return new Promise((resolve, reject) => {
    if (!signal) {
      setTimeout(resolve, ms)
      return
    }

    if (signal.aborted) {
      reject(createAbortError(abortedMessage))
      return
    }

    const handleAbort = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', handleAbort)
      reject(createAbortError(abortedMessage))
    }

    const timer = setTimeout(() => {
      signal.removeEventListener('abort', handleAbort)
      resolve()
    }, ms)

    signal.addEventListener('abort', handleAbort, { once: true })
  })
}

export async function waitForPageCondition({
  isReady,
  isFailed,
  signal,
  timeoutMs = DEFAULT_WAIT_TIMEOUT_MS,
  pollIntervalMs = DEFAULT_POLL_INTERVAL_MS,
  abortedMessage = DEFAULT_ABORTED_MESSAGE,
  timeoutMessage = '页面结果等待超时',
  onProgress
}) {
  if (typeof isReady !== 'function') {
    return
  }

  const deadline = Date.now() + Math.max(timeoutMs, pollIntervalMs)
  const startTime = Date.now()
  let progressIndex = 0

  while (true) {
    ensureNotAborted(signal, abortedMessage)

    if (isReady()) {
      return
    }

    const failure = typeof isFailed === 'function' ? isFailed() : ''
    if (failure) {
      throw new Error(normalizeMessage(failure, '页面结果未生成'))
    }

    if (Date.now() >= deadline) {
      throw new Error(normalizeMessage(timeoutMessage, '页面结果等待超时'))
    }

    // 进度回调：按 elapsed 时间触发阶段性消息，每条只推送一次
    if (typeof onProgress === 'function' && progressIndex < PROGRESS_MESSAGES.length) {
      const elapsed = Date.now() - startTime
      const next = PROGRESS_MESSAGES[progressIndex]
      if (elapsed >= next.afterMs) {
        try { onProgress(next.text) } catch { /* noop */ }
        progressIndex++
      }
    }

    await sleep(pollIntervalMs, signal, abortedMessage)
  }
}
