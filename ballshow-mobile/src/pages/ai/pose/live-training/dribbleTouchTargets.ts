import type { LiveTrainingDecoratedTarget, LiveTrainingModeKey, LiveTrainingTarget } from './liveTrainingModes.ts'

export const DRIBBLE_TOUCH_TARGET_QUEUE_SIZE = 4

type DribbleSide = 'left' | 'right'

interface DribbleTouchLane {
  side: DribbleSide
  height: 'low' | 'high'
  xRange: [number, number]
  yRange: [number, number]
}

const DRIBBLE_LANES: DribbleTouchLane[] = [
  { side: 'left', height: 'low', xRange: [0.16, 0.31], yRange: [0.72, 0.84] },
  { side: 'right', height: 'high', xRange: [0.69, 0.84], yRange: [0.50, 0.62] },
  { side: 'left', height: 'high', xRange: [0.17, 0.33], yRange: [0.50, 0.64] },
  { side: 'right', height: 'low', xRange: [0.70, 0.86], yRange: [0.72, 0.84] }
]

const X_JITTER = [0.18, 0.72, 0.42, 0.88, 0.28, 0.62, 0.78, 0.36]
const Y_JITTER = [0.84, 0.24, 0.67, 0.48, 0.12, 0.93, 0.38, 0.58]

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

const normalizeCursor = (cursor: number) => Math.max(0, Math.floor(Number(cursor) || 0))

const resolveActiveSlot = (cursor: number) => normalizeCursor(cursor) % DRIBBLE_LANES.length

const resolveLane = (slot: number) => DRIBBLE_LANES[slot % DRIBBLE_LANES.length]

const interpolate = ([min, max]: [number, number], ratio: number) => min + (max - min) * ratio

const resolvePoint = (cursor: number, lane: DribbleTouchLane) => {
  const cycle = Math.floor(cursor / DRIBBLE_LANES.length)
  const xRatio = X_JITTER[(cursor + cycle * 5) % X_JITTER.length]
  const yRatio = Y_JITTER[(cursor * 3 + cycle * 5) % Y_JITTER.length]
  const sideBias = lane.side === 'left'
    ? Math.min(xRatio, 0.72)
    : Math.max(xRatio, 0.28)
  return {
    x: Number(clamp(interpolate(lane.xRange, sideBias), lane.xRange[0], lane.xRange[1]).toFixed(3)),
    y: Number(clamp(interpolate(lane.yRange, yRatio), lane.yRange[0], lane.yRange[1]).toFixed(3))
  }
}

const resolveLabel = (side: DribbleSide, height: 'low' | 'high') => {
  const prefix = side === 'left' ? '左侧' : '右侧'
  return `${prefix}${height === 'low' ? '低' : '高'}触点`
}

export const isDynamicDribbleTouchMode = (mode: LiveTrainingModeKey) => mode === 'dribble_touch'

export const resolveDynamicDribbleActiveSlot = (cursor: number) => resolveActiveSlot(cursor)

const resolveSlotCycle = (slot: number, cursor: number) => {
  const safeCursor = normalizeCursor(cursor)
  const activeSlot = resolveActiveSlot(safeCursor)
  const cycle = Math.floor(safeCursor / DRIBBLE_LANES.length)
  return cycle + (slot < activeSlot ? 1 : 0)
}

const createDynamicDribbleTargetForSlot = (
  slot: number,
  cursor: number
): LiveTrainingTarget => {
  const safeSlot = Math.max(0, Math.floor(Number(slot) || 0)) % DRIBBLE_LANES.length
  const lane = resolveLane(safeSlot)
  const virtualCursor = safeSlot + resolveSlotCycle(safeSlot, cursor) * DRIBBLE_LANES.length
  const point = resolvePoint(virtualCursor, lane)
  return {
    id: safeSlot + 1,
    x: point.x,
    y: point.y,
    label: resolveLabel(lane.side, lane.height),
    side: lane.side,
    height: lane.height,
    badgePlacement: `${lane.side}-${lane.height}`
  }
}

export const createDynamicDribbleTarget = (cursor: number): LiveTrainingTarget => {
  const safeCursor = normalizeCursor(cursor)
  return createDynamicDribbleTargetForSlot(resolveActiveSlot(safeCursor), safeCursor)
}

export const createDynamicDribbleTargetQueue = (
  cursor: number,
  size = DRIBBLE_TOUCH_TARGET_QUEUE_SIZE,
  hitSlots: number[] = []
): LiveTrainingDecoratedTarget[] => {
  const safeCursor = normalizeCursor(cursor)
  const visibleSize = Math.max(1, Math.min(DRIBBLE_TOUCH_TARGET_QUEUE_SIZE, Math.floor(Number(size) || 0)))
  return Array.from({ length: visibleSize }, (_, slot) => ({
    ...createDynamicDribbleTargetForSlot(slot, safeCursor),
    status: hitSlots.includes(slot) ? 'hit' as const : 'active' as const
  }))
}

export const decorateDynamicDribbleTargets = (cursor: number, hitSlots: number[] = []): LiveTrainingDecoratedTarget[] =>
  createDynamicDribbleTargetQueue(cursor, DRIBBLE_TOUCH_TARGET_QUEUE_SIZE, hitSlots)
