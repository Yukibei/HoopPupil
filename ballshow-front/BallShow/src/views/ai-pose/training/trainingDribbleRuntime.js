import { getModeSequence } from './trainingModeConfig.js'

const DRIBBLE_SESSION_SECONDS = 60
const DRIBBLE_BALL_RADIUS_BONUS = 0.035
const DRIBBLE_CONTROL_GRACE_MS = 220
const HIT_FEEDBACK_LIFETIME = 560

const DRIBBLE_LEVELS = [
  { level: 1, goal: 6, score: 6, radiusScale: 1.18, hitCooldownMs: 120, targetLifetimeMs: 3800, previewLifetimeMs: 5200 },
  { level: 2, goal: 8, score: 8, radiusScale: 1.08, hitCooldownMs: 160, targetLifetimeMs: 3200, previewLifetimeMs: 4500 },
  { level: 3, goal: 10, score: 8, radiusScale: 0.98, hitCooldownMs: 200, targetLifetimeMs: 2800, previewLifetimeMs: 4000 },
  { level: 4, goal: 12, score: 10, radiusScale: 0.90, hitCooldownMs: 200, targetLifetimeMs: 2400, previewLifetimeMs: 3600 },
]

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function formatClock(totalSeconds) {
  const seconds = Math.max(0, Number(totalSeconds || 0))
  const minute = Math.floor(seconds / 60)
  const second = Math.floor(seconds % 60)
  return `${minute}:${second.toString().padStart(2, '0')}`
}

function getLevelConfig(levelNumber) {
  return DRIBBLE_LEVELS.find((item) => item.level === levelNumber) || DRIBBLE_LEVELS[0]
}

function getNextTargetId(currentTargetId, total) {
  if (total <= 1) {
    return 1
  }
  return currentTargetId >= total ? 1 : currentTargetId + 1
}

function cleanupHitFeedbacks(feedbacks, now) {
  return (feedbacks || []).filter((item) => Number(item?.expires_at || 0) > now)
}

function hasRecentControl(state, now) {
  const lastControlAt = Number(state.control_seen_at || 0)
  return lastControlAt > 0 && now - lastControlAt <= DRIBBLE_CONTROL_GRACE_MS
}

function createTargetWindowState(now, currentTargetId, totalTargets, levelNumber) {
  const level = getLevelConfig(levelNumber)
  const nextTargetId = getNextTargetId(currentTargetId, totalTargets)
  return {
    current_target_id: currentTargetId,
    next_target_id: nextTargetId,
    current_target_started_at: now,
    current_target_expires_at: now + level.targetLifetimeMs,
    next_target_started_at: now,
    next_target_expires_at: now + level.previewLifetimeMs,
  }
}

function advanceTargetWindow(state, now, options = {}) {
  const sequence = getModeSequence('dribble_touch')
  const totalTargets = Math.max(sequence.length, 1)
  const levelNumber = Number(options.levelNumber || state.level || 1)
  const nextCurrentTargetId = Number(options.nextCurrentTargetId || state.next_target_id || 1)

  return {
    ...state,
    ...createTargetWindowState(now, nextCurrentTargetId, totalTargets, levelNumber),
    combo: options.resetCombo ? 0 : Number(state.combo || 0),
    targets_total: Number(state.targets_total || 0) + 1,
  }
}

function applySequenceLabels(state) {
  const sequence = getModeSequence('dribble_touch')
  const currentIndex = Math.max(0, (Number(state.current_target_id || 1) - 1) % Math.max(sequence.length, 1))
  const nextIndex = Math.max(0, (Number(state.next_target_id || 1) - 1) % Math.max(sequence.length, 1))
  return {
    ...state,
    current_target_label: sequence[currentIndex]?.label || '',
    next_target_label: sequence[nextIndex]?.label || '',
  }
}

export function createDribbleSessionState(now) {
  const sequence = getModeSequence('dribble_touch')
  const level = getLevelConfig(1)
  return applySequenceLabels({
    started_at: now,
    elapsed_sec: '0.0',
    remaining_sec: DRIBBLE_SESSION_SECONDS,
    remaining_label: formatClock(DRIBBLE_SESSION_SECONDS),
    session_duration_sec: DRIBBLE_SESSION_SECONDS,
    score: 0,
    combo: 0,
    max_combo: 0,
    targets_hit: 0,
    targets_total: sequence.length ? 1 : 0,
    ...createTargetWindowState(now, 1, Math.max(sequence.length, 1), 1),
    level: 1,
    level_label: 'Lv1',
    level_hits: 0,
    level_goal: level.goal,
    level_progress: 0,
    target_radius_scale: level.radiusScale,
    recognition_overlay_seconds: 20,
    hit_feedbacks: [],
    ball_in_control: false,
    control_hand_side: '',
    control_seen_at: 0,
    control_score: '0.00',
    ball_ever_seen: false,
    last_hit_at: 0,
    frame_now: now,
    time_up: false,
  })
}

export function tickDribbleSession(state, now) {
  const startedAt = Number(state.started_at || now)
  const elapsedMs = Math.max(0, now - startedAt)
  const remainingMs = Math.max(0, DRIBBLE_SESSION_SECONDS * 1000 - elapsedMs)
  const remainingSec = Math.ceil(remainingMs / 1000)
  const feedbackNow = Date.now()
  let nextState = {
    ...state,
    elapsed_sec: (elapsedMs / 1000).toFixed(1),
    remaining_sec: remainingSec,
    remaining_label: formatClock(remainingSec),
    hit_feedbacks: cleanupHitFeedbacks(state.hit_feedbacks, feedbackNow),
    frame_now: now,
    time_up: remainingMs <= 0,
  }

  if (!nextState.time_up && now >= Number(nextState.current_target_expires_at || 0)) {
    nextState = advanceTargetWindow(nextState, now, { resetCombo: true })
  }

  return applySequenceLabels(nextState)
}

export function decorateDribbleTargets(targets, state) {
  const level = getLevelConfig(state.level || 1)
  const radiusScale = Number(state.target_radius_scale || level.radiusScale || 1)
  const now = Number(state.frame_now || 0)
  const currentLifetime = Math.max(
    Number(state.current_target_expires_at || 0) - Number(state.current_target_started_at || 0),
    1,
  )
  const previewLifetime = Math.max(
    Number(state.next_target_expires_at || 0) - Number(state.next_target_started_at || 0),
    1,
  )

  return targets.map((target) => ({
    ...target,
    radius: Number((target.radius * radiusScale).toFixed(4)),
    active: target.id === state.current_target_id,
    preview: target.id === state.next_target_id,
    progress: target.id === state.current_target_id
      ? clamp((Number(state.current_target_expires_at || 0) - now) / currentLifetime, 0, 1)
      : (target.id === state.next_target_id
          ? clamp((Number(state.next_target_expires_at || 0) - now) / previewLifetime, 0, 1)
          : 0),
    opacity: target.id === state.current_target_id
      ? 0.42 + clamp((Number(state.current_target_expires_at || 0) - now) / currentLifetime, 0, 1) * 0.58
      : (target.id === state.next_target_id
          ? 0.24 + clamp((Number(state.next_target_expires_at || 0) - now) / previewLifetime, 0, 1) * 0.52
          : 0),
    order: target.id,
  }))
}

export function resolveDribbleHit({ state, trackingPoint, controlSignal, targets, now }) {
  const currentState = tickDribbleSession(state, now)
  if (currentState.time_up) {
    return { didHit: false, hitTargetId: null, nextState: currentState }
  }

  const activeTarget = targets.find((target) => target.id === currentState.current_target_id)
  if (!trackingPoint || !activeTarget) {
    return { didHit: false, hitTargetId: null, nextState: currentState }
  }
  const isControlled = Boolean(controlSignal?.isControlled) || hasRecentControl(currentState, now)
  const level = getLevelConfig(currentState.level || 1)
  const hitRadius = activeTarget.radius + DRIBBLE_BALL_RADIUS_BONUS
  const dist = distance(trackingPoint, activeTarget)
  const withinRange = dist <= hitRadius
  const cooldownReady = now - Number(currentState.last_hit_at || 0) >= level.hitCooldownMs

  if (!isControlled) {
    return { didHit: false, hitTargetId: null, nextState: currentState }
  }

  if (!cooldownReady || !withinRange) {
    return { didHit: false, hitTargetId: null, nextState: currentState }
  }

  return applyDribbleHitResult(currentState, trackingPoint, activeTarget, targets, level, level.score, 'full', now)
}

function applyDribbleHitResult(currentState, trackingPoint, activeTarget, targets, level, hitValue, hitType, now) {
  const combo = Number(currentState.combo || 0) + 1
  const totalTargets = Math.max(targets.length, 1)
  const nextTargetId = getNextTargetId(currentState.current_target_id, totalTargets)
  const feedbackNow = Date.now()
  let nextLevelNumber = Number(currentState.level || 1)
  let nextLevelHits = Number(currentState.level_hits || 0) + 1

  if (nextLevelHits >= level.goal && nextLevelNumber < DRIBBLE_LEVELS.length) {
    nextLevelNumber += 1
    nextLevelHits = 0
  }

  const nextLevel = getLevelConfig(nextLevelNumber)
  const scoredState = {
    ...currentState,
    score: Number(currentState.score || 0) + hitValue,
    combo,
    max_combo: Math.max(Number(currentState.max_combo || 0), combo),
    targets_hit: Number(currentState.targets_hit || 0) + 1,
    level: nextLevelNumber,
    level_label: `Lv${nextLevelNumber}`,
    level_hits: nextLevelHits,
    level_goal: nextLevel.goal,
    level_progress: clamp(nextLevelHits / nextLevel.goal, 0, 1),
    target_radius_scale: nextLevel.radiusScale,
    hit_feedbacks: [
      ...cleanupHitFeedbacks(currentState.hit_feedbacks, feedbackNow),
      {
        id: `${now}-${nextTargetId}`,
        x: trackingPoint.x,
        y: trackingPoint.y,
        score: hitValue,
        type: hitType,
        expires_at: feedbackNow + HIT_FEEDBACK_LIFETIME,
      },
    ],
    last_hit_at: now,
  }
  const nextState = applySequenceLabels(advanceTargetWindow(scoredState, now, {
    levelNumber: nextLevelNumber,
    nextCurrentTargetId: nextTargetId,
  }))

  return {
    didHit: true,
    hitTargetId: activeTarget.id,
    nextState: tickDribbleSession(nextState, now),
  }
}
