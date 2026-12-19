import type { TrainingBox, TrainingPoint } from './liveTrainingModes.ts'

export interface BallBoxFitOptions {
  minSize?: number
  maxSize?: number
  paddingRatio?: number
}

export interface TargetOverlapOptions {
  radius?: number
  minBallCoverage?: number
  minTargetCoverage?: number
}

const DEFAULT_VISUAL_BALL_BOX_OPTIONS: Required<BallBoxFitOptions> = {
  minSize: 0.07,
  maxSize: 0.38,
  paddingRatio: 0.08
}

const DEFAULT_TARGET_OVERLAP_OPTIONS: Required<TargetOverlapOptions> = {
  radius: 0.16,
  minBallCoverage: 0.08,
  minTargetCoverage: 0.12
}

const clampUnit = (value: number) => Math.max(0, Math.min(1, Number(value) || 0))

const clampBoxSize = (value: number, options: Required<BallBoxFitOptions>) =>
  Math.max(options.minSize, Math.min(options.maxSize, value))

export const fitVisualBallBox = (
  box: TrainingBox | null,
  options: BallBoxFitOptions = {}
): TrainingBox | null => {
  if (!box) return null
  const config = { ...DEFAULT_VISUAL_BALL_BOX_OPTIONS, ...options }
  const rawW = clampUnit(box.w)
  const rawH = clampUnit(box.h)
  if (rawW <= 0 || rawH <= 0) return null
  const centerX = clampUnit(box.x) + rawW / 2
  const centerY = clampUnit(box.y) + rawH / 2
  const size = clampBoxSize(Math.max(rawW, rawH) * (1 + config.paddingRatio), config)
  return {
    x: Math.max(0, Math.min(1 - size, centerX - size / 2)),
    y: Math.max(0, Math.min(1 - size, centerY - size / 2)),
    w: size,
    h: size
  }
}

export const getBallBoxCenter = (box: TrainingBox): TrainingPoint => ({
  x: clampUnit(box.x) + clampUnit(box.w) / 2,
  y: clampUnit(box.y) + clampUnit(box.h) / 2
})

export const mirrorTrainingBoxX = (box: TrainingBox): TrainingBox => ({
  x: Math.max(0, 1 - clampUnit(box.x) - clampUnit(box.w)),
  y: clampUnit(box.y),
  w: clampUnit(box.w),
  h: clampUnit(box.h)
})

const closestPointOnBox = (point: TrainingPoint, box: TrainingBox): TrainingPoint => ({
  x: Math.max(box.x, Math.min(box.x + box.w, point.x)),
  y: Math.max(box.y, Math.min(box.y + box.h, point.y))
})

const resolveCircleRectOverlap = (
  box: TrainingBox,
  target: TrainingPoint,
  radius: number
) => {
  const closest = closestPointOnBox(target, box)
  const edgeDistance = Math.hypot(closest.x - target.x, closest.y - target.y)
  const center = getBallBoxCenter(box)
  const centerDistance = Math.hypot(center.x - target.x, center.y - target.y)
  const halfDiagonal = Math.hypot(box.w, box.h) / 2
  const overlapDepth = Math.max(0, radius + halfDiagonal - centerDistance)
  const ballCoverage = overlapDepth / Math.max(halfDiagonal * 2, 0.001)
  const targetCoverage = overlapDepth / Math.max(radius * 2, 0.001)
  return {
    edgeDistance,
    centerDistance,
    ballCoverage,
    targetCoverage,
    intersects: edgeDistance <= radius
  }
}

export const resolveBallTargetOverlap = (
  box: TrainingBox | null,
  target: TrainingPoint,
  options: TargetOverlapOptions = {}
) => {
  if (!box) {
    return {
      hit: false,
      edgeDistance: Number.POSITIVE_INFINITY,
      centerDistance: Number.POSITIVE_INFINITY,
      ballCoverage: 0,
      targetCoverage: 0
    }
  }
  const config = { ...DEFAULT_TARGET_OVERLAP_OPTIONS, ...options }
  const fitted = fitVisualBallBox(box, {
    minSize: Math.max(0.055, Math.min(config.radius * 1.1, 0.09)),
    maxSize: 0.34,
    paddingRatio: 0.02
  })
  if (!fitted) {
    return {
      hit: false,
      edgeDistance: Number.POSITIVE_INFINITY,
      centerDistance: Number.POSITIVE_INFINITY,
      ballCoverage: 0,
      targetCoverage: 0
    }
  }
  const overlap = resolveCircleRectOverlap(fitted, target, config.radius)
  return {
    ...overlap,
    hit: overlap.intersects
      && overlap.ballCoverage >= config.minBallCoverage
      && overlap.targetCoverage >= config.minTargetCoverage
  }
}
