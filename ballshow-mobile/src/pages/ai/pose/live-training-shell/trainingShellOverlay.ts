import type { TrainingShellTarget } from './trainingShellSupport'

export type TrainingShellOverlayTargetStatus = 'pending' | 'active' | 'completed' | 'hit'

export interface TrainingShellEventChannel {
  on?: (eventName: string, callback: (payload: Record<string, unknown> | null | undefined) => void) => void
  off?: (eventName: string, callback: (payload: Record<string, unknown> | null | undefined) => void) => void
  emit?: (eventName: string, payload: Record<string, unknown>) => void
}

export interface TrainingShellHitFeedbackPayload {
  id: number
  targetId: number
  targetLabel: string
  x: number
  y: number
  scoreDelta: number
  streak: number
  at: number
}

export interface TrainingShellOverlayPayload extends Record<string, unknown> {
  reason: string
  rev: string
  shellSessionId: string
  modeKey: string
  modeLabel: string
  targetHint: string
  targets: TrainingShellTarget[]
  activeTargetIndex: number
  targetDurationMs: number
  targetTimeLeftMs: number
  targetProgressRatio: number
  challengeDurationMs: number
  challengeTimeLeftMs: number
  challengeProgressRatio: number
  challengeCompleted: boolean
  score: number
  reps: number
  streak: number
  lastHitFeedback: TrainingShellHitFeedbackPayload | null
  phaseLabel: string
  statusLabel: string
  overlayStateJson: string
  posePayload: Record<string, unknown> | null
  mirrored: boolean
  previewMirrored: boolean
  snapshotMirrored: boolean
  overlayMirrorX: boolean
  frameWidth: number
  frameHeight: number
  latencyCompleteFrameId: number
}

export interface TrainingShellOverlayBuildInput {
  reason: string
  rev: string
  shellSessionId: string
  modeKey: string
  modeLabel: string
  targetHint: string
  targets: TrainingShellTarget[]
  targetDurationMs: number
  targetTimeLeftMs: number
  targetProgressRatio: number
  challengeDurationMs: number
  challengeTimeLeftMs: number
  challengeProgressRatio: number
  challengeCompleted: boolean
  score: number
  reps: number
  streak: number
  lastHitFeedback: TrainingShellHitFeedbackPayload | null
  phaseLabel: string
  statusLabel: string
  overlayStateJson: string
  posePayload: Record<string, unknown> | null
  mirrored: boolean
  previewMirrored: boolean
  snapshotMirrored: boolean
  overlayMirrorX: boolean
  frameWidth: number
  frameHeight: number
  latencyCompleteFrameId: number
}

export interface NativeCoverTarget {
  id: number
  label: string
  status: TrainingShellOverlayTargetStatus
  style: string
}

export interface NativeCoverOverlayState {
  targets?: Array<{
    id?: number
    x?: number
    y?: number
    label?: string
    status?: TrainingShellOverlayTargetStatus
  }>
  phaseLabel?: string
  statusLabel?: string
  targetHint?: string
  fps?: number
}

export const clampTrainingUnit = (value: unknown, fallback = 0) => {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return fallback
  return Math.max(0, Math.min(1, numeric))
}

const normalizeOverlayTargets = (targets: TrainingShellTarget[], activeIndex: number) => {
  if (!targets.length) return []
  const normalized = targets.map((target, index) => ({
    ...target,
    status: target.status === 'active' || target.status === 'pending' || target.status === 'completed' || target.status === 'hit'
      ? target.status
      : index === activeIndex ? 'active' : 'pending'
  }))
  const hasActive = normalized.some((target) => target.status === 'active')
  const withActive = hasActive
    ? normalized
    : normalized.map((target, index) => ({
      ...target,
      status: index === activeIndex ? 'active' : target.status || 'pending'
    }))
  return withActive.filter((target) => target.status === 'active' || target.status === 'pending')
}

export const buildTrainingShellOverlayPayload = (
  input: TrainingShellOverlayBuildInput
): TrainingShellOverlayPayload => {
  const rawActiveIndex = input.targets.findIndex((target) => target.status === 'active')
  const activeTargetIndex = Math.max(Number(rawActiveIndex), 0)
  const targets = normalizeOverlayTargets(input.targets, activeTargetIndex)
  return {
    reason: input.reason,
    rev: input.rev,
    shellSessionId: input.shellSessionId,
    modeKey: input.modeKey,
    modeLabel: input.modeLabel,
    targetHint: input.targetHint.replace('目标：', ''),
    targets,
    activeTargetIndex,
    targetDurationMs: Math.max(0, input.targetDurationMs),
    targetTimeLeftMs: Math.max(0, input.targetTimeLeftMs),
    targetProgressRatio: clampTrainingUnit(input.targetProgressRatio),
    challengeDurationMs: Math.max(0, input.challengeDurationMs),
    challengeTimeLeftMs: Math.max(0, input.challengeTimeLeftMs),
    challengeProgressRatio: clampTrainingUnit(input.challengeProgressRatio),
    challengeCompleted: input.challengeCompleted,
    score: Math.max(0, input.score),
    reps: Math.max(0, input.reps),
    streak: Math.max(0, input.streak),
    lastHitFeedback: input.lastHitFeedback,
    phaseLabel: input.posePayload ? input.phaseLabel : '等待骨架',
    statusLabel: input.statusLabel,
    overlayStateJson: input.overlayStateJson,
    posePayload: input.posePayload,
    mirrored: input.mirrored,
    previewMirrored: input.previewMirrored,
    snapshotMirrored: input.snapshotMirrored,
    overlayMirrorX: input.overlayMirrorX,
    frameWidth: Math.max(0, input.frameWidth),
    frameHeight: Math.max(0, input.frameHeight),
    latencyCompleteFrameId: Math.max(0, input.latencyCompleteFrameId)
  }
}

export const buildTrainingShellOverlayDedupKey = (payload: TrainingShellOverlayPayload) =>
  JSON.stringify({
    reason: payload.reason,
    shellSessionId: payload.shellSessionId,
    targets: payload.targets.map((target) => ({
      id: target.id,
      status: target.status,
      x: target.x,
      y: target.y
    })),
    activeTargetIndex: payload.activeTargetIndex,
    targetTimeLeftMs: payload.targetTimeLeftMs,
    targetProgressRatio: payload.targetProgressRatio,
    challengeTimeLeftMs: payload.challengeTimeLeftMs,
    challengeProgressRatio: payload.challengeProgressRatio,
    score: payload.score,
    reps: payload.reps,
    streak: payload.streak,
    lastHitFeedback: payload.lastHitFeedback,
    phaseLabel: payload.phaseLabel,
    statusLabel: payload.statusLabel,
    overlayStateJson: payload.overlayStateJson,
    poseTs: Number(payload.posePayload?.ts || 0),
    mirrored: payload.mirrored,
    previewMirrored: payload.previewMirrored,
    snapshotMirrored: payload.snapshotMirrored,
    overlayMirrorX: payload.overlayMirrorX,
    frameWidth: payload.frameWidth,
    frameHeight: payload.frameHeight,
    latencyCompleteFrameId: payload.latencyCompleteFrameId
  })

export const parseNativeCoverOverlayState = (raw: string): NativeCoverOverlayState | null => {
  const source = raw.trim()
  if (!source) return null
  try {
    return JSON.parse(source) as NativeCoverOverlayState
  } catch {
    return null
  }
}
