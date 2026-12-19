import type { TrainingBox, TrainingPoint } from './liveTrainingModes'
import type { KeypointMap } from './trainingPoseDetection'

export interface BallCandidateFilterInput {
  box: TrainingBox | null | undefined
  point: TrainingPoint | null | undefined
  confidence: number
  minConfidence: number
  keypointMap?: KeypointMap | null
  rejectUpperBody?: boolean
  rejectFaceRegion?: boolean
}

export interface BallCandidateFilterResult {
  accepted: boolean
  reason: string
}

const clampUnit = (value: number) => Math.max(0, Math.min(1, Number(value) || 0))

const resolveHeadBottom = (keypointMap: KeypointMap | null | undefined) => {
  const candidates = [
    keypointMap?.nose?.y,
    keypointMap?.left_eye?.y,
    keypointMap?.right_eye?.y,
    keypointMap?.left_ear?.y,
    keypointMap?.right_ear?.y
  ].filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
  return candidates.length ? Math.max(...candidates) : null
}

const resolveShoulderLine = (keypointMap: KeypointMap | null | undefined) => {
  const candidates = [
    keypointMap?.left_shoulder?.y,
    keypointMap?.right_shoulder?.y
  ].filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
  return candidates.length ? candidates.reduce((sum, value) => sum + value, 0) / candidates.length : null
}

const isPointNearFace = (
  point: TrainingPoint,
  keypointMap: KeypointMap | null | undefined
) => {
  const headBottom = resolveHeadBottom(keypointMap)
  return headBottom !== null && point.y <= headBottom + 0.08
}

const isPointAboveShoulders = (
  point: TrainingPoint,
  keypointMap: KeypointMap | null | undefined
) => {
  const shoulderLine = resolveShoulderLine(keypointMap)
  return shoulderLine !== null && point.y <= shoulderLine - 0.02
}

export const filterBallCandidate = ({
  box,
  point,
  confidence,
  minConfidence,
  keypointMap,
  rejectUpperBody = false,
  rejectFaceRegion = true
}: BallCandidateFilterInput): BallCandidateFilterResult => {
  if (!box || !point) return { accepted: false, reason: 'missing-box-or-point' }
  if (!Number.isFinite(confidence) || confidence < minConfidence) return { accepted: false, reason: 'low-confidence' }

  const width = clampUnit(box.w)
  const height = clampUnit(box.h)
  if (width <= 0 || height <= 0) return { accepted: false, reason: 'empty-box' }
  if (width > 0.55 || height > 0.85 || width * height > 0.45) return { accepted: false, reason: 'oversized-box' }

  const minSide = Math.min(width, height)
  const maxSide = Math.max(width, height)
  if (minSide < 0.025) return { accepted: false, reason: 'tiny-box' }
  if (maxSide / Math.max(minSide, 0.001) > 2.8) return { accepted: false, reason: 'elongated-box' }

  const centerY = clampUnit(box.y) + height / 2
  if (centerY < 0.16 || point.y < 0.14) return { accepted: false, reason: 'top-region' }
  if (rejectFaceRegion && isPointNearFace(point, keypointMap)) return { accepted: false, reason: 'face-region' }
  if (rejectUpperBody && isPointAboveShoulders(point, keypointMap)) return { accepted: false, reason: 'upper-body-region' }

  return { accepted: true, reason: 'accepted' }
}
