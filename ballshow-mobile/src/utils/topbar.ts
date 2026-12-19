interface MpMenuButtonMetrics {
  menuHeight: number
  menuTop: number
  rightInset: number
  windowWidth: number
}

interface MpWindowInfoLike {
  windowWidth?: number
}

interface MpMenuButtonRectLike {
  top?: number
  height?: number
  left?: number
}

declare const wx:
  | {
      getWindowInfo?: () => MpWindowInfoLike
      getMenuButtonBoundingClientRect?: () => MpMenuButtonRectLike
    }
  | undefined

interface MpTopBarOffsetOptions {
  baseTopRpx: number
  contentHeightRpx: number
}

interface MpTopBarRightOptions {
  baseRightRpx: number
  capsuleGapRpx?: number
}

const RPX_BASE_WIDTH = 750
const DEFAULT_CAPSULE_GAP_RPX = 12

let cachedMpMenuButtonMetrics: MpMenuButtonMetrics | null | undefined

const resolveWechatApi = () => (typeof wx !== 'undefined' ? wx : undefined)

const formatPx = (value: number) => {
  const normalized = Math.abs(value) < 0.01 ? 0 : Math.round(value * 100) / 100
  return `${normalized}px`
}

const rpxToPx = (rpx: number, windowWidth: number) => (rpx * windowWidth) / RPX_BASE_WIDTH

const resolveMpWindowWidth = () => {
  // #ifndef MP-WEIXIN
  return 0
  // #endif

  const wechatApi = resolveWechatApi()
  const getWindowInfo = wechatApi?.getWindowInfo
  if (typeof getWindowInfo === 'function') {
    return Number(getWindowInfo!()?.windowWidth || 0)
  }

  return 0
}

const resolveMpMenuButtonRect = (): MpMenuButtonRectLike | null => {
  // #ifndef MP-WEIXIN
  return null
  // #endif

  if (typeof uni.getMenuButtonBoundingClientRect === 'function') {
    return uni.getMenuButtonBoundingClientRect()
  }

  const wechatApi = resolveWechatApi()
  const getMenuButtonBoundingClientRect = wechatApi?.getMenuButtonBoundingClientRect
  if (typeof getMenuButtonBoundingClientRect === 'function') {
    return getMenuButtonBoundingClientRect!()
  }

  return null
}

const resolveMpMenuButtonMetrics = (): MpMenuButtonMetrics | null => {
  if (cachedMpMenuButtonMetrics !== undefined) {
    return cachedMpMenuButtonMetrics ?? null
  }

  // #ifndef MP-WEIXIN
  cachedMpMenuButtonMetrics = null
  return cachedMpMenuButtonMetrics ?? null
  // #endif

  const menuButtonRect = resolveMpMenuButtonRect()
  if (menuButtonRect == null) {
    cachedMpMenuButtonMetrics = null
    return cachedMpMenuButtonMetrics ?? null
  }

  const menuButton: MpMenuButtonRectLike = menuButtonRect!
  const windowWidth = resolveMpWindowWidth()
  const menuTop = Number(menuButton.top ?? 0)
  const menuHeight = Number(menuButton.height ?? 0)
  const rightInset = Math.max(windowWidth - Number(menuButton.left ?? 0), 0)

  if (!windowWidth || !menuTop || !menuHeight) {
    cachedMpMenuButtonMetrics = null
    return cachedMpMenuButtonMetrics ?? null
  }

  cachedMpMenuButtonMetrics = {
    menuHeight,
    menuTop,
    rightInset,
    windowWidth
  }
  return cachedMpMenuButtonMetrics ?? null
}

export const resolveMpTopBarOffsetVars = (
  options: MpTopBarOffsetOptions
): Record<string, string> => {
  const metrics = resolveMpMenuButtonMetrics()
  if (!metrics) {
    return {}
  }

  const baseTopPx = rpxToPx(options.baseTopRpx, metrics.windowWidth)
  const contentHeightPx = rpxToPx(options.contentHeightRpx, metrics.windowWidth)
  const desiredTopPx = metrics.menuTop + metrics.menuHeight / 2 - contentHeightPx / 2

  return {
    '--app-safe-top-offset': formatPx(desiredTopPx - baseTopPx)
  }
}

export const resolveMpTopBarRightVars = (
  options: MpTopBarRightOptions
): Record<string, string> => {
  const metrics = resolveMpMenuButtonMetrics()
  if (!metrics) {
    return {}
  }

  const baseRightPx = rpxToPx(options.baseRightRpx, metrics.windowWidth)
  const capsuleGapPx = rpxToPx(
    options.capsuleGapRpx ?? DEFAULT_CAPSULE_GAP_RPX,
    metrics.windowWidth
  )

  return {
    '--app-safe-topbar-right-offset': formatPx(
      Math.max(metrics.rightInset + capsuleGapPx - baseRightPx, 0)
    )
  }
}
