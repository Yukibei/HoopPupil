import type { LobsterFloatingPlacement, LobsterFloatingSide } from './floatingPositionPolicy.js'

export interface LobsterFloatingViewport {
  widthPx: number
  heightPx: number
  safeTopPx: number
  safeBottomPx: number
}

export interface LobsterFloatingDockState {
  side: LobsterFloatingSide
  topPx: number
  edgePx: number
  collapsed: boolean
}

export interface LobsterFloatingPoint {
  leftPx: number
  topPx: number
}

interface UniWindowInfoLike {
  windowWidth?: number
  windowHeight?: number
  screenWidth?: number
  screenHeight?: number
  safeArea?: {
    top?: number
    bottom?: number
  }
  safeAreaInsets?: {
    top?: number
    bottom?: number
  }
}

interface UniRuntimeLike {
  getWindowInfo?: () => UniWindowInfoLike
  getSystemInfoSync?: () => UniWindowInfoLike
  getStorageSync?: (key: string) => unknown
  setStorageSync?: (key: string, value: unknown) => void
}

const STORAGE_KEY = 'lobster-floating-dock-v1'
export const LOBSTER_FLOATING_ENTRY_SIZE_RPX = 104
export const LOBSTER_FLOATING_VISIBLE_RPX = 44
const DESIGN_WIDTH_RPX = 750
const DEFAULT_VIEWPORT: LobsterFloatingViewport = {
  widthPx: 375,
  heightPx: 667,
  safeTopPx: 0,
  safeBottomPx: 0
}

const toNumber = (value: unknown, fallback = 0) => {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue : fallback
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max)

const resolveUniRuntime = (): UniRuntimeLike | null => {
  try {
    if (typeof uni === 'undefined') {
      return null
    }
    return uni as unknown as UniRuntimeLike
  } catch {
    return null
  }
}

const normalizeViewport = (info?: UniWindowInfoLike): LobsterFloatingViewport => {
  const widthPx = toNumber(info?.windowWidth || info?.screenWidth, DEFAULT_VIEWPORT.widthPx)
  const heightPx = toNumber(info?.windowHeight || info?.screenHeight, DEFAULT_VIEWPORT.heightPx)
  const safeTopPx = toNumber(info?.safeAreaInsets?.top ?? info?.safeArea?.top, 0)
  const safeBottomPx = toNumber(
    info?.safeAreaInsets?.bottom ??
      (typeof info?.safeArea?.bottom === 'number' ? heightPx - info.safeArea.bottom : 0),
    0
  )
  return { widthPx, heightPx, safeTopPx, safeBottomPx }
}

export const resolveLobsterFloatingViewport = (): LobsterFloatingViewport => {
  const uniRuntime = resolveUniRuntime()
  try {
    const info = typeof uniRuntime?.getWindowInfo === 'function'
      ? uniRuntime.getWindowInfo()
      : uniRuntime?.getSystemInfoSync?.()
    return normalizeViewport(info)
  } catch {
    return DEFAULT_VIEWPORT
  }
}

export const lobsterRpxToPx = (
  rpx: number,
  viewport = resolveLobsterFloatingViewport()
) => rpx * viewport.widthPx / DESIGN_WIDTH_RPX

const clampTop = (topPx: number, viewport: LobsterFloatingViewport) => {
  const entrySizePx = lobsterRpxToPx(LOBSTER_FLOATING_ENTRY_SIZE_RPX, viewport)
  const topMinPx = Math.max(12, viewport.safeTopPx + 12)
  const topMaxPx = Math.max(topMinPx, viewport.heightPx - viewport.safeBottomPx - entrySizePx - 24)
  return clamp(topPx, topMinPx, topMaxPx)
}

const resolvePlacementEdgePx = (
  placement: LobsterFloatingPlacement,
  viewport: LobsterFloatingViewport
) => Math.max(0, lobsterRpxToPx(placement.edgeRpx, viewport))

const resolveDefaultTopPx = (
  placement: LobsterFloatingPlacement,
  viewport: LobsterFloatingViewport
) => {
  const entrySizePx = lobsterRpxToPx(LOBSTER_FLOATING_ENTRY_SIZE_RPX, viewport)
  const bottomPx = lobsterRpxToPx(placement.bottomRpx, viewport)
  return clampTop(viewport.heightPx - viewport.safeBottomPx - bottomPx - entrySizePx, viewport)
}

const normalizeStoredDockState = (
  value: unknown,
  placement: LobsterFloatingPlacement,
  viewport: LobsterFloatingViewport
): LobsterFloatingDockState | null => {
  if (!value || typeof value !== 'object') {
    return null
  }
  const stored = value as Partial<LobsterFloatingDockState>
  return {
    side: stored.side === 'left' ? 'left' : 'right',
    topPx: clampTop(toNumber(stored.topPx, resolveDefaultTopPx(placement, viewport)), viewport),
    edgePx: resolvePlacementEdgePx(placement, viewport),
    collapsed: Boolean(stored.collapsed)
  }
}

export const resolveLobsterFloatingDockState = (
  placement: LobsterFloatingPlacement,
  viewport = resolveLobsterFloatingViewport()
): LobsterFloatingDockState => {
  const uniRuntime = resolveUniRuntime()
  const rawStored = uniRuntime?.getStorageSync?.(STORAGE_KEY)
  const parsedStored = typeof rawStored === 'string'
    ? (() => {
        try { return JSON.parse(rawStored) as unknown } catch { return null }
      })()
    : rawStored
  const storedState = normalizeStoredDockState(parsedStored, placement, viewport)
  if (storedState) {
    return storedState
  }
  return {
    side: placement.side,
    topPx: resolveDefaultTopPx(placement, viewport),
    edgePx: resolvePlacementEdgePx(placement, viewport),
    collapsed: false
  }
}

export const syncLobsterFloatingDockPlacement = (
  state: LobsterFloatingDockState,
  placement: LobsterFloatingPlacement,
  viewport = resolveLobsterFloatingViewport()
): LobsterFloatingDockState => ({
  ...state,
  topPx: clampTop(state.topPx, viewport),
  edgePx: resolvePlacementEdgePx(placement, viewport)
})

export const persistLobsterFloatingDockState = (state: LobsterFloatingDockState) => {
  try {
    resolveUniRuntime()?.setStorageSync?.(STORAGE_KEY, {
      side: state.side,
      topPx: Math.round(state.topPx),
      collapsed: state.collapsed
    })
  } catch {
    // 本地存储失败不影响浮窗使用。
  }
}

export const resolveLobsterFloatingLeftPx = (
  state: LobsterFloatingDockState,
  viewport = resolveLobsterFloatingViewport(),
  widthPx = lobsterRpxToPx(LOBSTER_FLOATING_ENTRY_SIZE_RPX, viewport)
) => {
  const entrySizePx = lobsterRpxToPx(LOBSTER_FLOATING_ENTRY_SIZE_RPX, viewport)
  const hiddenPx = entrySizePx - lobsterRpxToPx(LOBSTER_FLOATING_VISIBLE_RPX, viewport)
  const edgePx = state.collapsed ? -hiddenPx : state.edgePx
  if (state.side === 'left') {
    return edgePx
  }
  return viewport.widthPx - widthPx - edgePx
}

export const clampLobsterFloatingPoint = (
  point: LobsterFloatingPoint,
  viewport = resolveLobsterFloatingViewport(),
  widthPx = lobsterRpxToPx(LOBSTER_FLOATING_ENTRY_SIZE_RPX, viewport)
): LobsterFloatingPoint => {
  return {
    leftPx: clamp(point.leftPx, 0, Math.max(0, viewport.widthPx - widthPx)),
    topPx: clampTop(point.topPx, viewport)
  }
}

export const dockLobsterFloatingPoint = (
  point: LobsterFloatingPoint,
  placement: LobsterFloatingPlacement,
  viewport = resolveLobsterFloatingViewport()
): LobsterFloatingDockState => {
  const entrySizePx = lobsterRpxToPx(LOBSTER_FLOATING_ENTRY_SIZE_RPX, viewport)
  const side = point.leftPx + entrySizePx / 2 < viewport.widthPx / 2 ? 'left' : 'right'
  return {
    side,
    topPx: clampTop(point.topPx, viewport),
    edgePx: resolvePlacementEdgePx(placement, viewport),
    collapsed: false
  }
}
