import {
  createBaseTrainingSessionState,
  tickBaseTrainingSessionState,
} from './trainingSessionState.js'

const SHOOTING_PHASES = [
  { id: 1, label: '\u8d77\u624b\u533a', shortLabel: '\u8d77\u624b' },
  { id: 2, label: '\u62ac\u5347\u533a', shortLabel: '\u4e0a\u5347' },
  { id: 3, label: '\u91ca\u653e\u533a', shortLabel: '\u91ca\u653e' },
]

const READY_PHASE = '\u8d77\u624b'
const RISING_PHASE = '\u4e0a\u5347'
const RELEASE_PHASE = '\u91ca\u653e'
const RESET_PHASE = '\u56de\u6536'

const READY_FEEDBACK = '\u5148\u56de\u5230\u8d77\u624b\u533a\uff0c\u518d\u987a\u7740\u8f68\u8ff9\u8fde\u8d2f\u51fa\u624b'
const WAITING_FEEDBACK = '\u7b49\u5f85\u6295\u7bee\u624b\u8fdb\u5165\u8bc6\u522b\u8303\u56f4'
const RISING_FEEDBACK = '\u8f68\u8ff9\u5df2\u542f\u52a8\uff0c\u7ee7\u7eed\u628a\u624b\u8155\u9001\u5411\u6700\u9ad8\u70b9'
const RELEASE_FEEDBACK = '\u5230\u8fbe\u9ad8\u70b9\uff0c\u987a\u52bf\u5b8c\u6210\u51fa\u624b'
const RESET_FEEDBACK = '\u5b8c\u6574\u51fa\u624b\u5df2\u8bb0\u5f55\uff0c\u56de\u5230\u8d77\u624b\u533a\u8854\u63a5\u4e0b\u4e00\u6b21'
const BREAK_FEEDBACK = '\u8f68\u8ff9\u4e2d\u65ad\uff0c\u56de\u5230\u8d77\u624b\u533a\u91cd\u65b0\u8fde\u8d2f\u51fa\u624b'
const COOLDOWN_FEEDBACK = '\u5148\u628a\u624b\u8155\u6536\u56de\u8d77\u624b\u533a\uff0c\u518d\u5f00\u59cb\u4e0b\u4e00\u6b21'

const MOTION_READY = 'ready'
const MOTION_RISING = 'rising'
const MOTION_RELEASE = 'release'
const MOTION_COOLDOWN = 'cooldown'

const LOW_HEIGHT_THRESHOLD = 0.3
const START_HEIGHT_THRESHOLD = 0.34
const HIGH_HEIGHT_THRESHOLD = 0.72
const RESET_HEIGHT_THRESHOLD = 0.26
const START_RISE_DELTA = 0.045
const CONTINUED_RISE_DELTA = 0.006
const PEAK_RETURN_DELTA = 0.018
const BASE_MEMORY_MS = 1400
const RISE_STALL_MS = 650
const SHOT_TIMEOUT_MS = 2400
const RELEASE_CONFIRM_MS = 140
const RELEASE_TIMEOUT_MS = 900
const RELEASE_EXTENSION_THRESHOLD = 0.54

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function toFiniteNumber(value) {
  return Number.isFinite(value) ? value : null
}

function getPhase(targetId) {
  return SHOOTING_PHASES.find((item) => item.id === Number(targetId || 1)) || SHOOTING_PHASES[0]
}

function getNextPhase(targetId) {
  const currentIndex = SHOOTING_PHASES.findIndex((item) => item.id === Number(targetId || 1))
  return SHOOTING_PHASES[currentIndex + 1] || SHOOTING_PHASES[0]
}

function applyLabels(state, shortLabel = '') {
  const phase = getPhase(state.current_target_id)
  const nextPhase = getNextPhase(state.current_target_id)
  return {
    ...state,
    current_target_label: phase.label,
    next_target_label: nextPhase.label,
    shooting_phase_label: shortLabel || phase.shortLabel,
  }
}

function ensureMotionFields(state) {
  return {
    ...state,
    shot_motion_state: state.shot_motion_state || MOTION_READY,
    shot_base_y: toFiniteNumber(state.shot_base_y),
    shot_base_seen_at: Number(state.shot_base_seen_at || 0),
    shot_last_y: toFiniteNumber(state.shot_last_y),
    shot_peak_y: toFiniteNumber(state.shot_peak_y),
    shot_started_at: Number(state.shot_started_at || 0),
    shot_last_rise_at: Number(state.shot_last_rise_at || 0),
    shot_release_seen_at: Number(state.shot_release_seen_at || 0),
    shooting_rise_progress: Number(state.shooting_rise_progress || 0),
  }
}

function applySignalMetrics(state, signal) {
  const nextState = ensureMotionFields(state)
  return {
    ...nextState,
    shooting_side_locked: nextState.shooting_side_locked || signal?.shootingSide || '',
    release_height_score: Number(signal?.releaseHeightScore || 0),
    arm_extension_score: Number(signal?.armExtensionScore || 0),
    shot_quality_score: Number(signal?.shotQualityScore || 0),
    shooting_feedback: nextState.shooting_feedback || signal?.feedback || READY_FEEDBACK,
  }
}

function calculateRiseProgress(baseY, peakY, releaseHeightScore) {
  const riseDistance = Number.isFinite(baseY) && Number.isFinite(peakY)
    ? clamp((baseY - peakY) / 0.32, 0, 1)
    : 0
  return Number(Math.max(riseDistance, clamp(Number(releaseHeightScore || 0), 0, 1)).toFixed(3))
}

function resetMotion(state, now, feedback, combo, attemptDelta = 0) {
  return applyLabels({
    ...state,
    combo,
    current_target_id: 1,
    hold_started_at: 0,
    phase_started_at: now,
    follow_hold_ms: 0,
    shot_motion_state: MOTION_READY,
    shot_base_y: null,
    shot_base_seen_at: 0,
    shot_last_y: null,
    shot_peak_y: null,
    shot_started_at: 0,
    shot_last_rise_at: 0,
    shot_release_seen_at: 0,
    shooting_rise_progress: 0,
    targets_total: Number(state.targets_total || 0) + attemptDelta,
    shooting_feedback: feedback,
  }, READY_PHASE)
}

function resetAfterMiss(state, now, feedback) {
  const combo = Math.max(0, Number(state.combo || 0) - 1)
  return resetMotion(state, now, feedback, combo, 1)
}

function enterReadyWindow(state, pointY, now, feedback = READY_FEEDBACK) {
  return applyLabels({
    ...state,
    current_target_id: 1,
    phase_started_at: now,
    hold_started_at: 0,
    shot_motion_state: MOTION_READY,
    shot_base_y: pointY,
    shot_base_seen_at: now,
    shot_last_y: pointY,
    shot_peak_y: null,
    shot_started_at: 0,
    shot_last_rise_at: 0,
    shot_release_seen_at: 0,
    follow_hold_ms: 0,
    shooting_rise_progress: 0,
    shooting_feedback: feedback,
  }, READY_PHASE)
}

function enterCooldown(state, now) {
  return applyLabels({
    ...state,
    current_target_id: 1,
    phase_started_at: now,
    hold_started_at: 0,
    shot_motion_state: MOTION_COOLDOWN,
    shot_base_y: null,
    shot_base_seen_at: 0,
    shot_peak_y: null,
    shot_started_at: 0,
    shot_last_rise_at: 0,
    shot_release_seen_at: 0,
    shooting_rise_progress: 1,
    shooting_feedback: RESET_FEEDBACK,
  }, RESET_PHASE)
}

function scoreShot(state, now) {
  const shotBonus = Math.round(clamp(Number(state.shot_quality_score || 0), 0, 1) * 6)
  const releaseBonus = Math.round(clamp(Number(state.release_height_score || 0), 0, 1) * 3)
  const scoreGain = 10 + shotBonus + releaseBonus
  const combo = Number(state.combo || 0) + 1

  return {
    didScore: true,
    hitTargetId: 3,
    nextState: enterCooldown({
      ...state,
      score: Number(state.score || 0) + scoreGain,
      combo,
      max_combo: Math.max(Number(state.max_combo || 0), combo),
      targets_hit: Number(state.targets_hit || 0) + 1,
      targets_total: Number(state.targets_total || 0) + 1,
    }, now),
  }
}

function handleReadyState(state, pointY, height, signal, now) {
  const baseY = state.shot_base_y
  const baseSeenAt = Number(state.shot_base_seen_at || 0)
  const baseStillValid = Number.isFinite(baseY) && now - baseSeenAt <= BASE_MEMORY_MS
  const riseFromBase = baseStillValid ? baseY - pointY : 0

  if (height <= LOW_HEIGHT_THRESHOLD) {
    return {
      didScore: false,
      hitTargetId: null,
      nextState: enterReadyWindow(state, pointY, now, READY_FEEDBACK),
    }
  }

  if (baseStillValid && riseFromBase >= START_RISE_DELTA && height >= START_HEIGHT_THRESHOLD) {
    return {
      didScore: false,
      hitTargetId: 1,
      nextState: applyLabels({
        ...state,
        current_target_id: 2,
        phase_started_at: now,
        hold_started_at: 0,
        shot_motion_state: MOTION_RISING,
        shot_last_y: pointY,
        shot_peak_y: pointY,
        shot_started_at: now,
        shot_last_rise_at: now,
        follow_hold_ms: 0,
        shooting_rise_progress: calculateRiseProgress(baseY, pointY, height),
        shooting_feedback: RISING_FEEDBACK,
      }, RISING_PHASE),
    }
  }

  const staleBasePatch = baseStillValid
    ? {}
    : { shot_base_y: null, shot_base_seen_at: 0 }

  return {
    didScore: false,
    hitTargetId: null,
    nextState: applyLabels({
      ...state,
      shot_last_y: pointY,
      shooting_feedback: signal?.feedback || READY_FEEDBACK,
      ...staleBasePatch,
    }, READY_PHASE),
  }
}

function handleRisingState(state, pointY, height, extension, now) {
  const prevPeakY = Number.isFinite(state.shot_peak_y) ? state.shot_peak_y : pointY
  const prevLastY = Number.isFinite(state.shot_last_y) ? state.shot_last_y : pointY
  const deltaY = prevLastY - pointY
  const peakY = Math.min(prevPeakY, pointY)
  const lastRiseAt = deltaY >= CONTINUED_RISE_DELTA
    ? now
    : Number(state.shot_last_rise_at || state.shot_started_at || now)
  const startedAt = Number(state.shot_started_at || now)
  const progress = calculateRiseProgress(state.shot_base_y, peakY, height)
  const nearingRelease = height >= HIGH_HEIGHT_THRESHOLD * 0.88
  const nextState = applyLabels({
    ...state,
    current_target_id: nearingRelease ? 3 : 2,
    shot_last_y: pointY,
    shot_peak_y: peakY,
    shot_last_rise_at: lastRiseAt,
    shooting_rise_progress: progress,
    shooting_feedback: nearingRelease ? RELEASE_FEEDBACK : RISING_FEEDBACK,
  }, nearingRelease ? RELEASE_PHASE : RISING_PHASE)

  if (height >= HIGH_HEIGHT_THRESHOLD && extension >= RELEASE_EXTENSION_THRESHOLD) {
    return {
      didScore: false,
      hitTargetId: 2,
      nextState: applyLabels({
        ...nextState,
        current_target_id: 3,
        shot_motion_state: MOTION_RELEASE,
        shot_release_seen_at: now,
        follow_hold_ms: 0,
        shooting_feedback: RELEASE_FEEDBACK,
      }, RELEASE_PHASE),
    }
  }

  if (now - lastRiseAt > RISE_STALL_MS || now - startedAt > SHOT_TIMEOUT_MS) {
    return {
      didScore: false,
      hitTargetId: null,
      nextState: resetAfterMiss(nextState, now, BREAK_FEEDBACK),
    }
  }

  return {
    didScore: false,
    hitTargetId: null,
    nextState,
  }
}

function handleReleaseState(state, pointY, height, extension, signal, now) {
  const prevPeakY = Number.isFinite(state.shot_peak_y) ? state.shot_peak_y : pointY
  const peakY = Math.min(prevPeakY, pointY)
  const releaseSeenAt = Number(state.shot_release_seen_at || now)
  const holdMs = Math.max(0, now - releaseSeenAt)
  const progress = calculateRiseProgress(state.shot_base_y, peakY, height)
  const nextState = applyLabels({
    ...state,
    current_target_id: 3,
    shot_last_y: pointY,
    shot_peak_y: peakY,
    follow_hold_ms: holdMs,
    shooting_rise_progress: progress,
    shooting_feedback: RELEASE_FEEDBACK,
  }, RELEASE_PHASE)

  const turnedDown = pointY - peakY >= PEAK_RETURN_DELTA
  const heldLongEnough = holdMs >= RELEASE_CONFIRM_MS
  const completed = height >= HIGH_HEIGHT_THRESHOLD
    && extension >= RELEASE_EXTENSION_THRESHOLD
    && (turnedDown || heldLongEnough || signal?.isFollowPose)

  if (completed) {
    return scoreShot(nextState, now)
  }

  if (holdMs > RELEASE_TIMEOUT_MS) {
    return {
      didScore: false,
      hitTargetId: null,
      nextState: resetAfterMiss(nextState, now, BREAK_FEEDBACK),
    }
  }

  return {
    didScore: false,
    hitTargetId: null,
    nextState,
  }
}

function handleCooldownState(state, pointY, height, now) {
  if (height <= RESET_HEIGHT_THRESHOLD) {
    return {
      didScore: false,
      hitTargetId: null,
      nextState: enterReadyWindow(state, pointY, now, READY_FEEDBACK),
    }
  }

  return {
    didScore: false,
    hitTargetId: null,
    nextState: applyLabels({
      ...state,
      shot_last_y: pointY,
      shooting_feedback: COOLDOWN_FEEDBACK,
    }, RESET_PHASE),
  }
}

export function createShootingSessionState(now) {
  return applyLabels({
    ...createBaseTrainingSessionState(now, {
      levelLabel: 'SHOT FLOW',
      recognitionOverlaySeconds: 20,
    }),
    current_target_id: 1,
    targets_total: 1,
    shooting_side_locked: '',
    shooting_feedback: READY_FEEDBACK,
    release_height_score: 0,
    arm_extension_score: 0,
    shot_quality_score: 0,
    hold_started_at: 0,
    phase_started_at: now,
    follow_hold_ms: 0,
    shot_motion_state: MOTION_READY,
    shot_base_y: null,
    shot_base_seen_at: 0,
    shot_last_y: null,
    shot_peak_y: null,
    shot_started_at: 0,
    shot_last_rise_at: 0,
    shot_release_seen_at: 0,
    shooting_rise_progress: 0,
  }, READY_PHASE)
}

export function decorateShootingTargets(targets, state) {
  const currentTargetId = Number(state.current_target_id || 1)
  const nextTargetId = getNextPhase(currentTargetId).id
  return targets.map((target) => ({
    ...target,
    active: target.id === currentTargetId,
    preview: target.id === nextTargetId,
    opacity: target.id === currentTargetId ? 1 : (target.id === nextTargetId ? 0.62 : 0.24),
  }))
}

export function resolveShootingProgress({ state, signal, now }) {
  const nextState = applySignalMetrics(tickBaseTrainingSessionState(state, now), signal)
  const sameHand = !state.shooting_side_locked || !signal?.shootingSide || state.shooting_side_locked === signal.shootingSide
  const pointY = sameHand ? toFiniteNumber(signal?.point?.y) : null
  const height = clamp(Number(signal?.releaseHeightScore || 0), 0, 1)
  const extension = clamp(Number(signal?.armExtensionScore || 0), 0, 1)

  if (!Number.isFinite(pointY)) {
    const feedback = sameHand ? (signal?.feedback || WAITING_FEEDBACK) : WAITING_FEEDBACK
    return {
      didScore: false,
      hitTargetId: null,
      nextState: nextState.shot_motion_state === MOTION_COOLDOWN
        ? { ...nextState, shooting_feedback: feedback }
        : resetMotion({ ...nextState, shooting_side_locked: '' }, now, feedback, nextState.combo),
    }
  }

  if (nextState.shot_motion_state === MOTION_COOLDOWN) {
    return handleCooldownState(nextState, pointY, height, now)
  }

  if (nextState.shot_motion_state === MOTION_RISING) {
    return handleRisingState(nextState, pointY, height, extension, now)
  }

  if (nextState.shot_motion_state === MOTION_RELEASE) {
    return handleReleaseState(nextState, pointY, height, extension, signal, now)
  }

  return handleReadyState(nextState, pointY, height, signal, now)
}
