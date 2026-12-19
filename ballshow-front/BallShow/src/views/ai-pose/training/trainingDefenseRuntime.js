import { getModeSequence } from './trainingModeConfig.js'
import { createBaseTrainingSessionState } from './trainingSessionState.js'

const DEFENSE_HOLD_MS = 300
const MAX_POSE_GAP_MS = 230
const HIT_FEEDBACK_LIFETIME = 560
const DEFENSE_BASE_SCORE = 10
const DEFENSE_STABILITY_BONUS = 5
const DEFENSE_TARGET_TIMEOUT_MS = 7500
const DEFENSE_RADIUS_BONUS = 0.025
const MAX_HOLD_DRIFT = 0.035
const STABLE_HOLD_DRIFT = 0.018

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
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

function applySequenceLabels(state) {
  const sequence = getModeSequence('defense_slide')
  const total = Math.max(sequence.length, 1)
  const currentIndex = Math.max(0, (Number(state.current_target_id || 1) - 1) % total)
  const nextIndex = Math.max(0, (Number(state.next_target_id || 1) - 1) % total)
  return {
    ...state,
    current_target_label: sequence[currentIndex]?.label || '',
    next_target_label: sequence[nextIndex]?.label || '',
  }
}

export function createDefenseSessionState(now) {
  const sequence = getModeSequence('defense_slide')
  const total = Math.max(sequence.length, 1)
  const base = createBaseTrainingSessionState(now, {
    levelLabel: 'DEF',
    recognitionOverlaySeconds: 0,
    showPoseOverlay: true,
    timerDisplayMode: 'elapsed',
  })
  return applySequenceLabels({
    ...base,
    time_up: false,
    frame_now: now,
    current_target_id: 1,
    next_target_id: getNextTargetId(1, total),
    current_target_started_at: now,
    targets_total: sequence.length ? 1 : 0,
    hold_started_at: 0,
    hold_anchor: null,
    hold_last_seen_at: 0,
    hold_progress: 0,
    slide_count: 0,
    hit_feedbacks: [],
    defense_feedback: '准备好防守姿势，向第一个目标滑步',
  })
}

export function tickDefenseSession(state, now) {
  const startedAt = Number(state.started_at || now)
  const elapsedMs = Math.max(0, now - startedAt)
  const feedbackNow = Date.now()
  const sequence = getModeSequence('defense_slide')
  const total = Math.max(sequence.length, 1)

  let nextState = {
    ...state,
    elapsed_sec: (elapsedMs / 1000).toFixed(1),
    hit_feedbacks: cleanupHitFeedbacks(state.hit_feedbacks, feedbackNow),
    frame_now: now,
    time_up: false,
    session_paused: false,
    pause_label: '',
  }

  const targetAge = now - Number(nextState.current_target_started_at || now)
  if (targetAge >= DEFENSE_TARGET_TIMEOUT_MS) {
    const nextCurrentTargetId = getNextTargetId(Number(nextState.current_target_id || 1), total)
    nextState = {
      ...nextState,
      current_target_id: nextCurrentTargetId,
      next_target_id: getNextTargetId(nextCurrentTargetId, total),
      current_target_started_at: now,
      targets_total: Number(nextState.targets_total || 0) + 1,
      hold_started_at: 0,
      hold_anchor: null,
      hold_last_seen_at: 0,
      hold_progress: 0,
      combo: 0,
      defense_feedback: '超时，移向下一个目标',
    }
  }

  return applySequenceLabels(nextState)
}

export function decorateDefenseTargets(targets, state) {
  const currentId = Number(state.current_target_id || 1)
  const nextId = Number(state.next_target_id || 2)
  const holdProgress = clamp(Number(state.hold_progress || 0), 0, 1)

  return targets.map((target) => ({
    ...target,
    active: target.id === currentId,
    preview: target.id === nextId,
    progress: target.id === currentId ? holdProgress : 0,
    opacity: target.id === currentId
      ? 0.5 + holdProgress * 0.5
      : (target.id === nextId ? 0.3 : 0.12),
    order: target.id,
  }))
}

export function resolveDefenseHit({ state, trackingPoint, feetVisible, targets, now }) {
  const poseVisible = Boolean(trackingPoint && feetVisible)
  const frameGap = Math.max(0, now - state.frame_now)
  const targetPaused = !poseVisible || state.defense_pose_visible === false || frameGap > MAX_POSE_GAP_MS
  const currentState = tickDefenseSession({
    ...state,
    defense_pose_visible: poseVisible,
    current_target_started_at: state.current_target_started_at + (targetPaused ? frameGap : 0),
  }, now)
  const activeTarget = targets.find((target) => target.id === Number(currentState.current_target_id))
  const withinRange = poseVisible && activeTarget && Math.abs(trackingPoint.x - activeTarget.x) <= activeTarget.radius + DEFENSE_RADIUS_BONUS
  if (!withinRange) {
    return {
      didHit: false,
      hitTargetId: null,
      nextState: {
        ...currentState,
        hold_started_at: 0,
        hold_anchor: null,
        hold_last_seen_at: 0,
        hold_progress: 0,
        defense_feedback: poseVisible ? `移向${activeTarget?.label || '当前目标'}` : '后退一点，让髋部和双脚都入镜',
      },
    }
  }

  const holdAnchor = currentState.hold_anchor
  const drift = holdAnchor ? distance(trackingPoint, holdAnchor) : 0
  const canContinueHold = holdAnchor && now - currentState.hold_last_seen_at <= MAX_POSE_GAP_MS && drift <= MAX_HOLD_DRIFT
  const effectiveHoldStart = canContinueHold ? currentState.hold_started_at : now
  const holdElapsed = now - effectiveHoldStart
  const holdProgress = clamp(holdElapsed / DEFENSE_HOLD_MS, 0, 1)

  if (holdElapsed < DEFENSE_HOLD_MS) {
    return {
      didHit: false,
      hitTargetId: null,
      nextState: {
        ...currentState,
        hold_started_at: effectiveHoldStart,
        hold_anchor: canContinueHold ? holdAnchor : trackingPoint,
        hold_last_seen_at: now,
        hold_progress: holdProgress,
        defense_feedback: '已到位，保持站稳',
      },
    }
  }

  const sequence = getModeSequence('defense_slide')
  const total = Math.max(sequence.length, 1)
  const stableHold = drift <= STABLE_HOLD_DRIFT
  const hitValue = DEFENSE_BASE_SCORE + (stableHold ? DEFENSE_STABILITY_BONUS : 0)
  const combo = Number(currentState.combo || 0) + 1
  const nextCurrentTargetId = getNextTargetId(Number(currentState.current_target_id), total)
  const feedbackNow = Date.now()

  const scoredState = {
    ...currentState,
    score: Number(currentState.score || 0) + hitValue,
    combo,
    max_combo: Math.max(Number(currentState.max_combo || 0), combo),
    targets_hit: Number(currentState.targets_hit || 0) + 1,
    targets_total: Number(currentState.targets_total || 0) + 1,
    slide_count: Number(currentState.slide_count || 0) + 1,
    current_target_id: nextCurrentTargetId,
    next_target_id: getNextTargetId(nextCurrentTargetId, total),
    current_target_started_at: now,
    hold_started_at: 0,
    hold_anchor: null,
    hold_last_seen_at: 0,
    hold_progress: 0,
    defense_feedback: '本次已计分，移向下一个目标',
    hit_feedbacks: [
      ...cleanupHitFeedbacks(currentState.hit_feedbacks, feedbackNow),
      {
        id: `${now}-${activeTarget.id}`,
        x: trackingPoint.x,
        y: trackingPoint.y,
        score: hitValue,
        type: stableHold ? 'full' : 'fallback',
        expires_at: feedbackNow + HIT_FEEDBACK_LIFETIME,
      },
    ],
  }

  return {
    didHit: true,
    hitTargetId: activeTarget.id,
    nextState: applySequenceLabels(tickDefenseSession(scoredState, now)),
  }
}
