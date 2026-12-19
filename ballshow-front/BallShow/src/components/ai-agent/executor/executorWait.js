/**
 * Agent 执行器 - 等待与超时工具
 *
 * 提供帧等待、可中断延迟、页面上下文轮询、超时包装等异步工具
 * 从原 useAgentExecutor.js 提取
 */

import {
  PAGE_CONTEXT_WAIT_TIMEOUT_MS,
  PAGE_CONTEXT_POLL_INTERVAL_MS
} from './executorConstants.js'

/**
 * 等待下一帧绘制
 */
export function waitForNextPaint() {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve())
      return
    }
    setTimeout(resolve, 16)
  })
}

/**
 * 创建中断错误
 */
export function createAbortError() {
  return new Error('已停止当前动作')
}

/**
 * 检查信号是否已中断，是则抛出
 */
export function ensureActionNotAborted(signal) {
  if (signal?.aborted) {
    throw createAbortError()
  }
}

/**
 * 可中断的延迟等待
 * @param {number} ms - 等待毫秒数
 * @param {AbortSignal} [signal] - 可选的中断信号
 */
export function wait(ms, signal) {
  if (!(ms > 0)) {
    return Promise.resolve()
  }

  ensureActionNotAborted(signal)

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', handleAbort)
      resolve()
    }, ms)

    function handleAbort() {
      clearTimeout(timer)
      signal?.removeEventListener('abort', handleAbort)
      reject(createAbortError())
    }

    signal?.addEventListener('abort', handleAbort, { once: true })
  })
}

/**
 * 轮询等待页面上下文可用
 * @param {string} pageKey - 页面标识
 * @param {function} getPageContext - 获取上下文的函数
 * @param {AbortSignal} [signal] - 可选的中断信号
 * @param {number} [timeoutMs] - 超时毫秒数
 */
export async function waitForPageContext(
  pageKey,
  getPageContext,
  signal,
  timeoutMs = PAGE_CONTEXT_WAIT_TIMEOUT_MS
) {
  const immediateContext = getPageContext(pageKey)
  if (immediateContext) {
    return immediateContext
  }

  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    ensureActionNotAborted(signal)
    await wait(PAGE_CONTEXT_POLL_INTERVAL_MS, signal)
    const nextContext = getPageContext(pageKey)
    if (nextContext) {
      return nextContext
    }
  }

  // 最终检查一次
  const finalContext = getPageContext(pageKey)
  if (finalContext) return finalContext

  // 超时仍未就绪，抛出错误以便上层给出明确提示
  throw new Error(`页面 ${pageKey} 上下文等待超时（${timeoutMs}ms），组件可能未渲染`)
}

/**
 * 为异步任务添加超时限制
 * @param {function} task - 异步任务函数
 * @param {number} timeoutMs - 超时毫秒数
 * @param {string} timeoutMessage - 超时错误消息
 */
export function withTimeout(task, timeoutMs, timeoutMessage) {
  if (!(timeoutMs > 0)) {
    return Promise.resolve().then(task)
  }

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(timeoutMessage))
    }, timeoutMs)

    Promise.resolve()
      .then(task)
      .then((result) => {
        clearTimeout(timer)
        resolve(result)
      })
      .catch((error) => {
        clearTimeout(timer)
        reject(error)
      })
  })
}
