import type { LiveTrainingModeKey, TrainingPoint } from './liveTrainingModes'

export interface DribbleTouchChallengeConfig {
  sessionDurationMs: number
  targetDurationMs: number
  hitDistance: number
  hitScore: number
}

export interface DribbleTouchHitFeedback {
  id: number
  targetId: number
  targetLabel: string
  x: number
  y: number
  scoreDelta: number
  streak: number
  at: number
}

const DRIBBLE_TOUCH_CHALLENGE: DribbleTouchChallengeConfig = {
  sessionDurationMs: 60_000,
  targetDurationMs: 12_000,
  hitDistance: 0.16,
  hitScore: 8
}

const DEFAULT_ORDERED_TARGET_DURATION_MS = 0
const DEFAULT_ORDERED_TARGET_HIT_DISTANCE = 0.09

export const isDribbleTouchChallengeMode = (mode: LiveTrainingModeKey) => mode === 'dribble_touch'

export const getModeChallengeDurationMs = (mode: LiveTrainingModeKey) =>
  isDribbleTouchChallengeMode(mode) ? DRIBBLE_TOUCH_CHALLENGE.sessionDurationMs : 0

export const getModeTargetDurationMs = (mode: LiveTrainingModeKey) => {
  if (isDribbleTouchChallengeMode(mode)) {
    return DRIBBLE_TOUCH_CHALLENGE.targetDurationMs
  }
  if (mode === 'crossover_drill') {
    return 2_200
  }
  return DEFAULT_ORDERED_TARGET_DURATION_MS
}

export const getModeTargetHitDistance = (mode: LiveTrainingModeKey) => {
  if (isDribbleTouchChallengeMode(mode)) {
    return DRIBBLE_TOUCH_CHALLENGE.hitDistance
  }
  if (mode === 'crossover_drill') {
    return 0.12
  }
  if (mode === 'defense_slide') {
    return 0.11
  }
  return DEFAULT_ORDERED_TARGET_HIT_DISTANCE
}

export const getModeTargetScore = (mode: LiveTrainingModeKey) => {
  if (isDribbleTouchChallengeMode(mode)) {
    return DRIBBLE_TOUCH_CHALLENGE.hitScore
  }
  if (mode === 'crossover_drill') {
    return 8
  }
  if (mode === 'shooting_form' || mode === 'defense_slide') {
    return 10
  }
  return 0
}

export const createDribbleTouchHitFeedback = (
  id: number,
  target: { id: number; label: string } & TrainingPoint,
  scoreDelta: number,
  streak: number,
  at: number
): DribbleTouchHitFeedback => ({
  id,
  targetId: target.id,
  targetLabel: target.label,
  x: target.x,
  y: target.y,
  scoreDelta,
  streak,
  at
})
