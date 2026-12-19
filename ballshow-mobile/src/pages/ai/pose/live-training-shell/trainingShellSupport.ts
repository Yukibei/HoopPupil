export interface TrainingShellTarget { id: number; x: number; y: number; label: string; status?: TrainingShellTargetStatus; side?: string; height?: string; badgePlacement?: string }

export type TrainingShellTargetStatus = 'active' | 'pending' | 'completed' | 'hit'

export interface TrainingShellConfig { modeKey: string; modeLabel: string; targetHint: string; targets: TrainingShellTarget[] }

export interface TrainingShellTargetView extends TrainingShellTarget { status: TrainingShellTargetStatus; style: string }

interface TrainingShellStageRect { left: number; top: number; width: number; height: number }

export interface TrainingShellViewportSize { width: number; height: number }

export interface TrainingShellRouteQuery extends Partial<TrainingShellConfig> {
  probeTs?: number | string
  mode?: string
  sessionId?: string
  autoStart?: number | string
  autoLoop?: number | string
  loopIntervalMs?: number | string
  targetsJson?: string
}

const DEFAULT_SHELL_CONFIG: TrainingShellConfig = {
  modeKey: 'dribble_touch',
  modeLabel: '实时训练',
  targetHint: '保持手机稳定，按目标点顺序完成动作。',
  targets: []
}

const FALLBACK_STAGE_SIZE_PX: TrainingShellViewportSize = { width: 960, height: 540 }
const CARD_STAGE_RECT: TrainingShellStageRect = { left: 30, top: 244, width: 690, height: 560 }
const TARGET_RADIUS_PX = 34
const ACTIVE_TARGET_RADIUS_PX = 40
const TARGET_EDGE_GAP_PX = 20
const TARGET_MIN_GAP_PX = 28
const RIGHT_TOP_HUD_WIDTH_PX = 138
const TOP_HUD_HEIGHT_PX = 78
const BOTTOM_ACTION_WIDTH_PX = 330
const BOTTOM_ACTION_HEIGHT_PX = 104
const LEFT_HUD_WIDTH_PX = 248
const LEFT_HUD_HEIGHT_PX = 82
const PREVIEW_READY_STATE_CODES = new Set([1007, 1008])

const clamp01 = (value: number) => Math.max(0, Math.min(1, value))
const clampNumber = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const normalizeTargetStatus = (value: unknown): TrainingShellTargetStatus => (
  value === 'active' || value === 'completed' || value === 'hit' ? value : 'pending'
)
const normalizeStateCode = (value: unknown) => {
  const code = Number(value)
  return Number.isFinite(code) ? code : null
}

const normalizeViewportSize = (size?: Partial<TrainingShellViewportSize> | number): TrainingShellViewportSize => {
  if (typeof size === 'number') return { width: FALLBACK_STAGE_SIZE_PX.width, height: Number.isFinite(size) && size > 0 ? Math.round(size) : FALLBACK_STAGE_SIZE_PX.height }

  const width = Number(size?.width || 0)
  const height = Number(size?.height || 0)
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return FALLBACK_STAGE_SIZE_PX
  return { width: Math.round(width), height: Math.round(height) }
}

const getStageRect = (expanded: boolean, viewportSize?: Partial<TrainingShellViewportSize> | number): TrainingShellStageRect => {
  if (!expanded) return CARD_STAGE_RECT
  const normalizedSize = normalizeViewportSize(viewportSize)
  return { left: 0, top: 0, width: normalizedSize.width, height: normalizedSize.height }
}

const rectToStyle = (rect: TrainingShellStageRect) => `left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;`

const queryValue = (value: unknown) => encodeURIComponent(String(value ?? ''))

const decodeQueryValue = (value: unknown) => {
  const raw = String(value ?? '')
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

const parseTargets = (value: unknown): TrainingShellTarget[] => {
  const raw = decodeQueryValue(value)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as Array<Partial<TrainingShellTarget>>
    return parsed
      .map((item, index) => ({
        id: Number(item.id || index + 1),
        x: Number(item.x),
        y: Number(item.y),
        label: String(item.label || index + 1),
        status: normalizeTargetStatus(item.status),
        side: typeof item.side === 'string' ? item.side : undefined,
        height: typeof item.height === 'string' ? item.height : undefined,
        badgePlacement: typeof item.badgePlacement === 'string' ? item.badgePlacement : undefined
      }))
      .filter((item) => Number.isFinite(item.x) && Number.isFinite(item.y))
  } catch {
    return []
  }
}

const normalizeTrainingShellTargets = (targets: TrainingShellTarget[], activeIndex = 0): TrainingShellTarget[] => {
  if (!Array.isArray(targets) || !targets.length) return []
  const hasActive = targets.some((target) => normalizeTargetStatus(target.status) === 'active')
  const safeActiveIndex = clampNumber(Math.floor(Number(activeIndex) || 0), 0, targets.length - 1)
  const normalized = targets
    .map((target, index) => {
      const nextStatus = hasActive
        ? normalizeTargetStatus(target.status)
        : index === safeActiveIndex ? 'active' : normalizeTargetStatus(target.status)
      return { ...target, status: nextStatus }
    })
    .filter((target) => {
      const status = normalizeTargetStatus(target.status)
      return status === 'active' || status === 'pending'
    })
  const activeOffset = normalized.findIndex((target) => normalizeTargetStatus(target.status) === 'active')
  if (activeOffset <= 0) return normalized
  const activeTarget = normalized[activeOffset]
  return [activeTarget, ...normalized.slice(0, activeOffset), ...normalized.slice(activeOffset + 1)]
}

export const normalizeTrainingShellConfig = (
  payload: Partial<TrainingShellConfig> | null | undefined
): TrainingShellConfig => ({
  modeKey: decodeQueryValue(payload?.modeKey) || DEFAULT_SHELL_CONFIG.modeKey,
  modeLabel: decodeQueryValue(payload?.modeLabel) || DEFAULT_SHELL_CONFIG.modeLabel,
  targetHint: decodeQueryValue(payload?.targetHint) || DEFAULT_SHELL_CONFIG.targetHint,
  targets: normalizeTrainingShellTargets(Array.isArray(payload?.targets)
    ? payload.targets
    : parseTargets((payload as TrainingShellRouteQuery | null | undefined)?.targetsJson), Number((payload as { activeTargetIndex?: number } | null | undefined)?.activeTargetIndex || 0))
})

export const buildTrainingShellQuery = (payload: TrainingShellRouteQuery) => {
  return [
    ['probeTs', payload.probeTs],
    ['mode', payload.mode || 'training'],
    ['sessionId', payload.sessionId],
    ['autoStart', payload.autoStart ?? 1],
    ['autoLoop', payload.autoLoop ?? 0],
    ['loopIntervalMs', payload.loopIntervalMs]
  ]
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${key}=${queryValue(value)}`)
    .join('&')
}

export const readTrainingShellConfig = (query: Record<string, unknown> | null | undefined): TrainingShellConfig => ({
  modeKey: decodeQueryValue(query?.modeKey) || DEFAULT_SHELL_CONFIG.modeKey,
  modeLabel: decodeQueryValue(query?.modeLabel) || DEFAULT_SHELL_CONFIG.modeLabel,
  targetHint: decodeQueryValue(query?.targetHint) || DEFAULT_SHELL_CONFIG.targetHint,
  targets: parseTargets(query?.targetsJson)
})

export const normalizeMessage = (error: unknown, fallback: string) => {
  if (!error) return fallback
  if (typeof error === 'string') return error
  const candidate = error as { errMsg?: string; message?: string; code?: number | string }
  return candidate.errMsg || candidate.message || (candidate.code ? `${fallback}(${candidate.code})` : fallback)
}

export const normalizeState = (event: unknown) => {
  const source = event && typeof event === 'object' && 'detail' in event ? (event as { detail?: unknown }).detail : event
  const detail = source && typeof source === 'object' ? source as { code?: unknown; message?: unknown } : null
  return {
    code: detail && typeof detail.code !== 'undefined' ? normalizeStateCode(detail.code) : null,
    message: detail && typeof detail.message === 'string' ? detail.message : ''
  }
}

export const isTrainingShellPreviewReadyCode = (code: unknown) => {
  const normalizedCode = normalizeStateCode(code)
  return normalizedCode !== null && PREVIEW_READY_STATE_CODES.has(normalizedCode)
}

export const buildTrainingShellTargetViews = (
  targets: TrainingShellTarget[],
  activeIndex: number,
  expanded = false,
  viewportSize: Partial<TrainingShellViewportSize> | number = FALLBACK_STAGE_SIZE_PX
): TrainingShellTargetView[] => {
  const rect = getStageRect(expanded, viewportSize)
  const visibleTargets = normalizeTrainingShellTargets(targets, activeIndex)
  const placed: Array<{ x: number; y: number; radius: number }> = []
  const safeRight = rect.left + rect.width
  const safeBottom = rect.top + rect.height
  const hasExplicitActive = visibleTargets.some((target) => normalizeTargetStatus(target.status) === 'active')

  return visibleTargets.map((target, index) => {
    const targetStatus = normalizeTargetStatus(target.status)
    const status = hasExplicitActive ? targetStatus : index === 0 ? 'active' : targetStatus
    const radius = status === 'active' ? ACTIVE_TARGET_RADIUS_PX : TARGET_RADIUS_PX
    const minX = rect.left + radius + TARGET_EDGE_GAP_PX
    const maxX = safeRight - radius - TARGET_EDGE_GAP_PX
    const minY = rect.top + radius + TARGET_EDGE_GAP_PX
    const maxY = safeBottom - radius - TARGET_EDGE_GAP_PX
    const rawX = rect.left + clamp01(target.x) * rect.width
    const rawY = rect.top + clamp01(target.y) * rect.height
    let x = clampNumber(rawX, minX, maxX)
    let y = clampNumber(rawY, minY, maxY)

    const inRightTopHud = status !== 'active' && x > safeRight - RIGHT_TOP_HUD_WIDTH_PX && y < rect.top + TOP_HUD_HEIGHT_PX
    if (inRightTopHud) x = Math.min(x, safeRight - RIGHT_TOP_HUD_WIDTH_PX - radius - TARGET_EDGE_GAP_PX)

    const inLeftHud = x < rect.left + LEFT_HUD_WIDTH_PX && y < rect.top + LEFT_HUD_HEIGHT_PX
    if (inLeftHud) y = Math.min(safeBottom - radius - TARGET_EDGE_GAP_PX, rect.top + LEFT_HUD_HEIGHT_PX + radius + TARGET_EDGE_GAP_PX)

    const inTopCenterHud = x > rect.left + rect.width * 0.34 && x < rect.left + rect.width * 0.66 && y < rect.top + TOP_HUD_HEIGHT_PX
    if (inTopCenterHud) y = rect.top + TOP_HUD_HEIGHT_PX + radius + TARGET_EDGE_GAP_PX

    const inBottomActions = x > safeRight - BOTTOM_ACTION_WIDTH_PX && y > safeBottom - BOTTOM_ACTION_HEIGHT_PX
    if (inBottomActions) y = Math.min(y, safeBottom - BOTTOM_ACTION_HEIGHT_PX - radius - TARGET_EDGE_GAP_PX)

    for (let attempt = 0; attempt < 2; attempt += 1) placed.forEach((previous, placedIndex) => {
      const minDistance = radius + previous.radius + TARGET_MIN_GAP_PX
      const dx = x - previous.x
      const dy = y - previous.y
      const distance = Math.sqrt(dx * dx + dy * dy)
      if (distance >= minDistance) return
      const angle = distance > 0.1 ? Math.atan2(dy, dx) : (index + placedIndex + 1) * 1.37
      const shift = minDistance - distance
      x = clampNumber(x + Math.cos(angle) * shift, minX, maxX)
      y = clampNumber(y + Math.sin(angle) * shift, minY, maxY)
    })

    placed.push({ x, y, radius })
    return { ...target, status, style: `left:${Math.round(x)}px;top:${Math.round(y)}px;` }
  })
}

export const summarizeTrainingShellTargets = (
  targets: TrainingShellTarget[],
  activeIndex = 0
) => normalizeTrainingShellTargets(targets, activeIndex).map((target) => ({
  id: target.id,
  status: target.status,
  x: Number(target.x.toFixed(3)),
  y: Number(target.y.toFixed(3)),
  label: target.label
}))

export const __trainingShellSupportInternals = {
  normalizeTrainingShellTargets
}

export const buildTrainingShellStageStyle = (
  expanded = false,
  viewportSize: Partial<TrainingShellViewportSize> | number = FALLBACK_STAGE_SIZE_PX
) => rectToStyle(getStageRect(expanded, viewportSize))

export const resolveTrainingShellViewportSizePx = (): TrainingShellViewportSize => {
  try {
    const systemInfo = uni.getSystemInfoSync()
    const width = Number(systemInfo.windowWidth || systemInfo.screenWidth || 0)
    const height = Number(systemInfo.windowHeight || systemInfo.screenHeight || 0)
    if (width <= 0 || height <= 0) return FALLBACK_STAGE_SIZE_PX
    return { width: Math.round(Math.max(width, height)), height: Math.round(Math.min(width, height)) }
  } catch {
    return FALLBACK_STAGE_SIZE_PX
  }
}

export const formatElapsedSeconds = (seconds: number) => {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const minute = Math.floor(safeSeconds / 60)
  const second = safeSeconds % 60
  return `${minute}:${String(second).padStart(2, '0')}`
}
