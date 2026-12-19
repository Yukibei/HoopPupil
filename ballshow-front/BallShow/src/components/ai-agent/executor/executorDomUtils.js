/**
 * Agent 执行器 - DOM 工具函数
 *
 * 负责主题检测、元素位置计算、滚动定位、视口判断等 DOM 操作
 * 从原 useAgentExecutor.js 提取，纯函数无副作用
 */

/**
 * 检测当前是否为深色主题
 */
export function isDarkThemeActive() {
  const html = document?.documentElement
  const body = document?.body
  return Boolean(
    html?.classList?.contains('dark') ||
    html?.classList?.contains('theme-dark') ||
    body?.classList?.contains('dark') ||
    body?.classList?.contains('theme-dark')
  )
}

/**
 * 根据当前主题返回聚光灯配色方案
 */
export function getSpotlightPalette() {
  if (isDarkThemeActive()) {
    return {
      overlayShadow: 'rgba(8, 2, 4, 0.74)',
      border: 'rgba(248, 113, 113, 0.96)',
      outline: 'rgba(255, 228, 230, 0.34)',
      glow: 'rgba(248, 113, 113, 0.18)'
    }
  }

  return {
    overlayShadow: 'rgba(0, 0, 20, 0.58)',
    border: 'rgba(96, 165, 250, 0.96)',
    outline: 'rgba(255,255,255,0.34)',
    glow: 'rgba(96, 165, 250, 0.14)'
  }
}

/**
 * 安全读取元素计算样式
 */
export function readComputedStyleSafe(element) {
  if (!element) {
    return null
  }

  const styleReader = typeof globalThis.getComputedStyle === 'function'
    ? globalThis.getComputedStyle.bind(globalThis)
    : typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
      ? window.getComputedStyle.bind(window)
      : null

  if (!styleReader) {
    return null
  }

  try {
    return styleReader(element)
  } catch {
    return null
  }
}

/**
 * 判断元素是否可滚动
 */
export function isScrollableElement(element) {
  if (!element || element === document.body || element === document.documentElement) {
    return false
  }

  const style = readComputedStyleSafe(element)
  const overflowY = style?.overflowY || style?.overflow || ''
  return /(auto|scroll|overlay)/.test(overflowY) && element.scrollHeight > element.clientHeight
}

/**
 * 查找最近的可滚动父元素
 */
export function getScrollParent(element) {
  let current = element?.parentElement || null
  while (current) {
    if (isScrollableElement(current)) {
      return current
    }
    current = current.parentElement
  }
  return null
}

/**
 * 将 scrollTop 值限制在合法范围内
 */
export function clampScrollTop(value, maxScrollTop) {
  if (!(maxScrollTop > 0)) {
    return 0
  }
  return Math.min(Math.max(value, 0), maxScrollTop)
}

/**
 * 将元素滚动到容器可视区域中央
 */
export function scrollElementWithinContainer(element) {
  const container = getScrollParent(element)
  if (!container) {
    element.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
    return
  }

  const elementRect = element.getBoundingClientRect()
  const containerRect = container.getBoundingClientRect()
  const offsetTop = elementRect.top - containerRect.top + container.scrollTop
  const nextScrollTop = offsetTop - ((container.clientHeight - elementRect.height) / 2)
  container.scrollTo({
    top: clampScrollTop(nextScrollTop, container.scrollHeight - container.clientHeight),
    behavior: 'smooth'
  })
}

/**
 * 安全获取元素的 bounding rect
 */
export function captureElementRect(element) {
  if (!element?.getBoundingClientRect) {
    return { left: 0, top: 0, width: 0, height: 0 }
  }

  const rect = element.getBoundingClientRect()
  return {
    left: Number(rect.left || 0),
    top: Number(rect.top || 0),
    width: Number(rect.width || 0),
    height: Number(rect.height || 0)
  }
}

/**
 * 比较两个 rect 是否位置稳定（差异 < 1px）
 */
export function isRectStable(previousRect, nextRect) {
  return ['left', 'top', 'width', 'height'].every((key) => (
    Math.abs((previousRect?.[key] || 0) - (nextRect?.[key] || 0)) < 1
  ))
}

/**
 * 判断 rect 是否在视口内
 */
export function isRectInsideViewport(rect) {
  const viewportWidth = Number(window?.innerWidth || 0)
  const viewportHeight = Number(window?.innerHeight || 0)
  const right = rect.left + rect.width
  const bottom = rect.top + rect.height
  return rect.top < viewportHeight && bottom > 0 && rect.left < viewportWidth && right > 0
}
