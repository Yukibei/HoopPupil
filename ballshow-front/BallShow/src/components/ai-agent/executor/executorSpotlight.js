/**
 * Agent 执行器 - 聚光灯高亮效果
 *
 * 提供元素聚光灯遮罩、位置追踪、高亮动画等视觉反馈
 * 从原 useAgentExecutor.js 提取
 */

import { HIGHLIGHT_HOLD_MS, HIGHLIGHT_FADE_MS, RECT_SETTLE_TIMEOUT_MS, RECT_STABLE_FRAMES } from './executorConstants.js'
import {
  getSpotlightPalette,
  scrollElementWithinContainer,
  captureElementRect,
  isRectStable,
  isRectInsideViewport
} from './executorDomUtils.js'
import { waitForNextPaint, ensureActionNotAborted, wait } from './executorWait.js'

/**
 * 将聚光灯遮罩定位到指定 rect
 */
export function applySpotlightRect(overlay, rect, padding = 6) {
  if (!overlay?.style) {
    return
  }

  overlay.style.left = `${rect.left - padding}px`
  overlay.style.top = `${rect.top - padding}px`
  overlay.style.width = `${rect.width + padding * 2}px`
  overlay.style.height = `${rect.height + padding * 2}px`
}

/**
 * 持续追踪元素位置并更新遮罩（用于滚动/动画时保持对齐）
 * @returns {function} 停止追踪的清理函数
 */
export function trackSpotlightRect(overlay, element, padding = 6) {
  let disposed = false
  let frameHandle = 0

  const schedule = () => {
    if (disposed) {
      return
    }
    if (typeof requestAnimationFrame === 'function') {
      frameHandle = requestAnimationFrame(sync)
      return
    }
    frameHandle = setTimeout(sync, 16)
  }

  const cancel = () => {
    if (!frameHandle) {
      return
    }
    if (typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(frameHandle)
    } else {
      clearTimeout(frameHandle)
    }
    frameHandle = 0
  }

  const sync = () => {
    if (disposed) {
      return
    }
    applySpotlightRect(overlay, captureElementRect(element), padding)
    schedule()
  }

  sync()

  return () => {
    disposed = true
    cancel()
  }
}

/**
 * 将元素滚动到视口并等待位置稳定
 * @returns {Object} 稳定后的 rect
 */
export async function bringElementIntoView(element, signal) {
  if (!element) {
    return captureElementRect(element)
  }

  scrollElementWithinContainer(element)

  let previousRect = captureElementRect(element)
  let stableFrames = 0
  let observedMovement = false
  const deadline = Date.now() + RECT_SETTLE_TIMEOUT_MS

  while (Date.now() < deadline) {
    ensureActionNotAborted(signal)
    await waitForNextPaint()
    const nextRect = captureElementRect(element)

    if (isRectStable(previousRect, nextRect)) {
      if (!observedMovement && !isRectInsideViewport(nextRect)) {
        previousRect = nextRect
        continue
      }
      stableFrames += 1
      if (stableFrames >= RECT_STABLE_FRAMES) {
        return nextRect
      }
    } else {
      observedMovement = true
      stableFrames = 0
    }

    previousRect = nextRect
  }

  return captureElementRect(element)
}

/**
 * 创建聚光灯高亮效果
 * 遮罩整个页面，仅目标元素区域透出
 */
export async function highlightElement(element, action, successMessage, signal, buildOkResult, buildFailedResult) {
  if (!element) {
    return buildFailedResult(action, '未找到 targetKey 对应的目标区域')
  }

  const rect = await bringElementIntoView(element, signal)
  const palette = getSpotlightPalette()
  const overlay = document.createElement('div')
  overlay.className = 'agent-spotlight-overlay'
  overlay.style.cssText = [
    'position: fixed',
    'z-index: 1210',
    'pointer-events: none',
    'background: radial-gradient(circle at center, rgba(255,255,255,0.02), rgba(255,255,255,0) 58%)',
    `box-shadow: 0 0 0 9999px ${palette.overlayShadow}`,
    'border-radius: 12px',
    `border: 2px solid ${palette.border}`,
    `outline: 1px solid ${palette.outline}`,
    'transition: opacity 0.3s ease, transform 0.3s ease',
    'opacity: 0',
    'transform: scale(0.985)'
  ].join(';')

  document.body.appendChild(overlay)
  applySpotlightRect(overlay, rect)
  const stopTracking = trackSpotlightRect(overlay, element)
  requestAnimationFrame(() => {
    overlay.style.opacity = '1'
    overlay.style.transform = 'scale(1)'
    element.style.transition = 'transform 0.32s ease, box-shadow 0.32s ease'
    element.style.transform = 'scale(1.02)'
    element.style.boxShadow = `0 0 0 4px ${palette.glow}`
  })

  try {
    await wait(HIGHLIGHT_HOLD_MS, signal)
    overlay.style.opacity = '0'
    overlay.style.transform = 'scale(1.012)'
    element.style.transform = ''
    element.style.boxShadow = ''
    await wait(HIGHLIGHT_FADE_MS, signal)
    return buildOkResult(action, successMessage)
  } finally {
    stopTracking()
    overlay.remove()
    element.style.transition = ''
    element.style.transform = ''
    element.style.boxShadow = ''
  }
}
