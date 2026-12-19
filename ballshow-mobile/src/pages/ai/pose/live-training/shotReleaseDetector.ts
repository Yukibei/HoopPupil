import type { KeypointMap } from './trainingPoseDetection'
import type { TrainingPoint } from './liveTrainingModes'

export interface ShotSignal {
  point: TrainingPoint | null
  shootingSide: 'left' | 'right'
  releaseHeightScore: number
  armExtensionScore: number
  isFollowPose: boolean
}

export interface ShotReleaseEvent {
  releasePoint: TrainingPoint | null
  shootingSide: 'left' | 'right'
  peakHeightScore: number
  peakExtensionScore: number
  timestamp: number
}

export type ShotReleasePhase = 'idle' | 'cocking' | 'releasing' | 'released' | 'cooldown'

export interface ShotReleaseDetector {
  update: (signal: ShotSignal | null, now: number) => { released: boolean; event: ShotReleaseEvent | null }
  reset: () => void
  readonly phase: ShotReleasePhase
  readonly lastRelease: ShotReleaseEvent | null
}

const COCKING_HEIGHT_THRESHOLD = 0.2
const RELEASING_HEIGHT_THRESHOLD = 0.5
const RELEASING_EXTENSION_THRESHOLD = 0.6
const RELEASE_CONFIRM_HEIGHT = 0.65
const RELEASE_CONFIRM_EXTENSION = 0.55
const HEIGHT_DROP_THRESHOLD = 0.06
const COOLDOWN_MS = 1500
const COCKING_TIMEOUT_MS = 3000
const RELEASING_TIMEOUT_MS = 1500

export const createShotReleaseDetector = (): ShotReleaseDetector => {
  let phase: ShotReleasePhase = 'idle'
  let phaseEnteredAt = 0
  let peakHeightScore = 0
  let peakExtensionScore = 0
  let peakPosition: TrainingPoint | null = null
  let releasePoint: TrainingPoint | null = null
  let lastRelease: ShotReleaseEvent | null = null

  const toIdle = (now: number) => {
    phase = 'idle'
    phaseEnteredAt = now
    peakHeightScore = 0
    peakExtensionScore = 0
    peakPosition = null
    releasePoint = null
  }

  const update = (signal: ShotSignal | null, now: number): { released: boolean; event: ShotReleaseEvent | null } => {
    if (!signal) {
      return { released: false, event: null }
    }

    const height = signal.releaseHeightScore
    const extension = signal.armExtensionScore
    const isFollow = signal.isFollowPose
    const point = signal.point

    if (phase === 'cooldown') {
      if (now - phaseEnteredAt >= COOLDOWN_MS && height < COCKING_HEIGHT_THRESHOLD) {
        toIdle(now)
      }
      return { released: false, event: null }
    }

    if (phase === 'idle') {
      if (height >= COCKING_HEIGHT_THRESHOLD && point) {
        phase = 'cocking'
        phaseEnteredAt = now
        peakHeightScore = height
        releasePoint = point
      }
      return { released: false, event: null }
    }

    if (phase === 'cocking') {
      if (now - phaseEnteredAt > COCKING_TIMEOUT_MS) {
        toIdle(now)
        return { released: false, event: null }
      }

      peakHeightScore = Math.max(peakHeightScore, height)
      if (height >= peakHeightScore && point) {
        peakPosition = { x: point.x, y: point.y }
      }

      if (height >= RELEASING_HEIGHT_THRESHOLD && extension >= RELEASING_EXTENSION_THRESHOLD) {
        phase = 'releasing'
        phaseEnteredAt = now
        peakExtensionScore = extension
        if (point) releasePoint = point
      } else if (height < COCKING_HEIGHT_THRESHOLD * 0.6) {
        toIdle(now)
      }
      return { released: false, event: null }
    }

    if (phase === 'releasing') {
      if (now - phaseEnteredAt > RELEASING_TIMEOUT_MS) {
        toIdle(now)
        return { released: false, event: null }
      }

      peakHeightScore = Math.max(peakHeightScore, height)
      peakExtensionScore = Math.max(peakExtensionScore, extension)
      if (height >= peakHeightScore && point) {
        peakPosition = { x: point.x, y: point.y }
      }
      if (point) releasePoint = point

      const heightDropped = peakHeightScore - height > HEIGHT_DROP_THRESHOLD
      const meetsMinimum = peakHeightScore >= RELEASE_CONFIRM_HEIGHT
        && peakExtensionScore >= RELEASE_CONFIRM_EXTENSION

      if (meetsMinimum && (isFollow || heightDropped)) {
        const event: ShotReleaseEvent = {
          releasePoint: peakPosition || (releasePoint ? { x: releasePoint.x, y: releasePoint.y } : null),
          shootingSide: signal.shootingSide,
          peakHeightScore,
          peakExtensionScore,
          timestamp: now
        }
        lastRelease = event
        phase = 'cooldown'
        phaseEnteredAt = now
        return { released: true, event }
      }

      if (height < COCKING_HEIGHT_THRESHOLD) {
        toIdle(now)
      }

      return { released: false, event: null }
    }

    return { released: false, event: null }
  }

  const reset = () => {
    toIdle(0)
    lastRelease = null
  }

  return {
    update,
    reset,
    get phase() { return phase },
    get lastRelease() { return lastRelease }
  }
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const distance = (a: TrainingPoint, b: TrainingPoint) => Math.hypot(a.x - b.x, a.y - b.y)

const resolveShootingSide = (keypointMap: KeypointMap): 'left' | 'right' => {
  const leftShoulder = keypointMap.left_shoulder
  const rightShoulder = keypointMap.right_shoulder
  const leftWrist = keypointMap.left_wrist
  const rightWrist = keypointMap.right_wrist

  const leftLift = leftWrist && leftShoulder
    ? leftShoulder.y - leftWrist.y
    : Number.NEGATIVE_INFINITY
  const rightLift = rightWrist && rightShoulder
    ? rightShoulder.y - rightWrist.y
    : Number.NEGATIVE_INFINITY

  if (Number.isFinite(leftLift) && Number.isFinite(rightLift)) {
    const shoulderWidth = leftShoulder && rightShoulder
      ? Math.abs(leftShoulder.x - rightShoulder.x)
      : 0.16
    const torsoHeight = resolveTorsoHeight(keypointMap)
    if (Math.abs(leftLift - rightLift) > torsoHeight * 0.06) {
      return rightLift > leftLift ? 'right' : 'left'
    }
    const leftReach = Math.abs((leftWrist?.x ?? 0) - (leftShoulder?.x ?? 0))
    const rightReach = Math.abs((rightWrist?.x ?? 0) - (rightShoulder?.x ?? 0))
    return rightReach >= leftReach ? 'right' : 'left'
  }

  if (rightWrist) return 'right'
  if (leftWrist) return 'left'
  return 'right'
}

const resolveTorsoHeight = (keypointMap: KeypointMap): number => {
  const leftShoulder = keypointMap.left_shoulder
  const rightShoulder = keypointMap.right_shoulder
  const leftHip = keypointMap.left_hip
  const rightHip = keypointMap.right_hip

  const shoulderY = leftShoulder && rightShoulder
    ? (leftShoulder.y + rightShoulder.y) / 2
    : (leftShoulder?.y ?? rightShoulder?.y ?? 0.3)
  const hipY = leftHip && rightHip
    ? (leftHip.y + rightHip.y) / 2
    : (leftHip?.y ?? rightHip?.y ?? 0.6)

  return Math.max(hipY - shoulderY, 0.08)
}

export const resolveShootingSignal = (keypointMap: KeypointMap): ShotSignal => {
  const side = resolveShootingSide(keypointMap)
  const shoulder = keypointMap[`${side}_shoulder`]
  const elbow = keypointMap[`${side}_elbow`]
  const wrist = keypointMap[`${side}_wrist`]
  const supportWrist = keypointMap[side === 'left' ? 'right_wrist' : 'left_wrist']

  if (!shoulder || !wrist) {
    return {
      point: null,
      shootingSide: side,
      releaseHeightScore: 0,
      armExtensionScore: 0,
      isFollowPose: false
    }
  }

  const torsoHeight = resolveTorsoHeight(keypointMap)

  const armChain = Math.max(
    elbow ? distance(shoulder, elbow) + distance(elbow, wrist) : distance(shoulder, wrist),
    1e-6
  )
  const armExtensionScore = clamp(distance(shoulder, wrist) / armChain, 0, 1)

  const releaseHeightScore = clamp(
    ((shoulder.y + torsoHeight * 0.18) - wrist.y) / Math.max(torsoHeight * 0.86, 1e-6),
    0,
    1
  )

  const supportBalance = supportWrist
    ? clamp(1 - Math.abs(supportWrist.y - wrist.y) / Math.max(torsoHeight * 0.9, 1e-6), 0, 1)
    : 0.46

  const isFollowPose = wrist.y <= shoulder.y - torsoHeight * 0.04
    && armExtensionScore >= 0.56

  return {
    point: { x: wrist.x, y: clamp(wrist.y - torsoHeight * 0.03, 0.08, 0.96) },
    shootingSide: side,
    releaseHeightScore: Number(releaseHeightScore.toFixed(3)),
    armExtensionScore: Number(armExtensionScore.toFixed(3)),
    isFollowPose
  }
}
