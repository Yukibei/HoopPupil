import { getModeSequence } from './trainingModeConfig.js'
import { createBaseTrainingSessionState } from './trainingSessionState.js'

const CROSSOVER_SESSION_SECONDS = 60
const BALL_RADIUS_BONUS = 0.035
const HIT_FEEDBACK_LIFETIME = 560
const CROSSOVER_BONUS = 4

const CROSSOVER_LEVELS = [
  { level: 1, goal: 5, score: 8, radiusScale: 1.20, hitCooldownMs: 120, targetLifetimeMs: 4200, previewLifetimeMs: 5800 },
  { level: 2, goal: 7, score: 10, radiusScale: 1.10, hitCooldownMs: 160, targetLifetimeMs: 3600, previewLifetimeMs: 5000 },
  { level: 3, goal: 9, score: 10, radiusScale: 1.00, hitCooldownMs: 200, targetLifetimeMs: 3000, previewLifetimeMs: 4200 },
  { level: 4, goal: 11, score: 12, radiusScale: 0.92, hitCooldownMs: 200, targetLifetimeMs: 2600, previewLifetimeMs: 3800 },
]

function clamp(v, min, max) { return Math.min(max, Math.max(min, v)) }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y) }

function formatClock(totalSeconds) {
  const s = Math.max(0, Number(totalSeconds || 0))
  return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, '0')}`
}

function getLevelConfig(n) {
  return CROSSOVER_LEVELS.find((l) => l.level === n) || CROSSOVER_LEVELS[0]
}

function nextId(cur, total) {
  return total <= 1 ? 1 : (cur >= total ? 1 : cur + 1)
}

function cleanFeedbacks(list, now) {
  return (list || []).filter((f) => Number(f?.expires_at || 0) > now)
}

function makeTargetWindow(now, curId, total, levelNum) {
  const lv = getLevelConfig(levelNum)
  return {
    current_target_id: curId,
    next_target_id: nextId(curId, total),
    current_target_started_at: now,
    current_target_expires_at: now + lv.targetLifetimeMs,
    next_target_started_at: now,
    next_target_expires_at: now + lv.previewLifetimeMs,
  }
}

function advanceWindow(state, now, opts = {}) {
  const seq = getModeSequence('crossover_drill')
  const total = Math.max(seq.length, 1)
  const lvNum = Number(opts.levelNumber || state.level || 1)
  const nxt = Number(opts.nextCurrentTargetId || state.next_target_id || 1)
  return {
    ...state,
    ...makeTargetWindow(now, nxt, total, lvNum),
    combo: opts.resetCombo ? 0 : Number(state.combo || 0),
    last_hand_side: opts.resetCombo ? null : state.last_hand_side,
    targets_total: Number(state.targets_total || 0) + 1,
  }
}

function applyLabels(state) {
  const seq = getModeSequence('crossover_drill')
  const total = Math.max(seq.length, 1)
  const ci = Math.max(0, (Number(state.current_target_id || 1) - 1) % total)
  const ni = Math.max(0, (Number(state.next_target_id || 1) - 1) % total)
  return { ...state, current_target_label: seq[ci]?.label || '', next_target_label: seq[ni]?.label || '' }
}

// ─── 状态创建 ──────────────────────────────────────────────

export function createCrossoverSessionState(now) {
  const seq = getModeSequence('crossover_drill')
  const lv = getLevelConfig(1)
  return applyLabels({
    ...createBaseTrainingSessionState(now, { levelLabel: 'CROSSOVER', recognitionOverlaySeconds: 20 }),
    remaining_sec: CROSSOVER_SESSION_SECONDS,
    remaining_label: formatClock(CROSSOVER_SESSION_SECONDS),
    session_duration_sec: CROSSOVER_SESSION_SECONDS,
    time_up: false, frame_now: now,
    score: 0, combo: 0, max_combo: 0,
    targets_hit: 0, targets_total: seq.length ? 1 : 0,
    ...makeTargetWindow(now, 1, Math.max(seq.length, 1), 1),
    level: 1, level_label: 'Lv1', level_hits: 0, level_goal: lv.goal,
    level_progress: 0, target_radius_scale: lv.radiusScale,
    hit_feedbacks: [],
    ball_in_control: false, control_hand_side: '', control_score: '0.00',
    last_hit_at: 0,
    crossover_count: 0, last_hand_side: null, pattern_step: 0,
  })
}

// ─── 时间 tick ─────────────────────────────────────────────

export function tickCrossoverSession(state, now) {
  const startedAt = Number(state.started_at || now)
  const elapsedMs = Math.max(0, now - startedAt)
  const remainingMs = Math.max(0, CROSSOVER_SESSION_SECONDS * 1000 - elapsedMs)
  const remainingSec = Math.ceil(remainingMs / 1000)

  let next = {
    ...state,
    elapsed_sec: (elapsedMs / 1000).toFixed(1),
    remaining_sec: remainingSec,
    remaining_label: formatClock(remainingSec),
    hit_feedbacks: cleanFeedbacks(state.hit_feedbacks, Date.now()),
    frame_now: now,
    time_up: remainingMs <= 0,
  }

  if (!next.time_up && now >= Number(next.current_target_expires_at || 0)) {
    next = advanceWindow(next, now, { resetCombo: true })
  }
  return applyLabels(next)
}

// ─── 靶点装饰 ──────────────────────────────────────────────

export function decorateCrossoverTargets(targets, state) {
  const lv = getLevelConfig(state.level || 1)
  const rs = Number(state.target_radius_scale || lv.radiusScale || 1)
  const now = Number(state.frame_now || 0)
  const curLife = Math.max(Number(state.current_target_expires_at || 0) - Number(state.current_target_started_at || 0), 1)
  const preLife = Math.max(Number(state.next_target_expires_at || 0) - Number(state.next_target_started_at || 0), 1)

  return targets.map((t) => {
    const isCur = t.id === state.current_target_id
    const isNxt = t.id === state.next_target_id
    const curProg = clamp((Number(state.current_target_expires_at || 0) - now) / curLife, 0, 1)
    const nxtProg = clamp((Number(state.next_target_expires_at || 0) - now) / preLife, 0, 1)
    return {
      ...t,
      radius: Number((t.radius * rs).toFixed(4)),
      active: isCur, preview: isNxt,
      progress: isCur ? curProg : (isNxt ? nxtProg : 0),
      opacity: isCur ? 0.42 + curProg * 0.58 : (isNxt ? 0.24 + nxtProg * 0.52 : 0),
      order: t.id,
    }
  })
}

// ─── 命中判定 ──────────────────────────────────────────────

export function resolveCrossoverHit({ state, trackingPoint, controlSignal, targets, now }) {
  const cur = tickCrossoverSession(state, now)
  if (cur.time_up) return { didHit: false, hitTargetId: null, nextState: cur }

  const active = targets.find((t) => t.id === cur.current_target_id)
  if (!trackingPoint || !active) return { didHit: false, hitTargetId: null, nextState: cur }

  const hand = controlSignal?.handSide
  const lv = getLevelConfig(cur.level || 1)
  if (!controlSignal?.isControlled || hand !== active.side
      || dist(trackingPoint, active) > active.radius + BALL_RADIUS_BONUS
      || now - cur.last_hit_at < lv.hitCooldownMs) {
    return { didHit: false, hitTargetId: null, nextState: cur }
  }
  return applyHit(cur, trackingPoint, active, targets, lv, hand, now)
}

function applyHit(cur, pt, active, targets, lv, hand, now) {
  const seq = getModeSequence('crossover_drill')
  const didCross = Boolean(cur.last_hand_side && hand !== cur.last_hand_side)
  const total = lv.score + (didCross ? CROSSOVER_BONUS : 0)
  const combo = Number(cur.combo || 0) + 1
  const nxtTgtId = nextId(cur.current_target_id, Math.max(targets.length, 1))
  let lvNum = Number(cur.level || 1)
  let lvHits = Number(cur.level_hits || 0) + 1

  if (lvHits >= lv.goal && lvNum < CROSSOVER_LEVELS.length) { lvNum += 1; lvHits = 0 }

  const nxtLv = getLevelConfig(lvNum)
  const scored = {
    ...cur,
    score: Number(cur.score || 0) + total, combo,
    max_combo: Math.max(Number(cur.max_combo || 0), combo),
    targets_hit: Number(cur.targets_hit || 0) + 1,
    level: lvNum, level_label: `Lv${lvNum}`, level_hits: lvHits,
    level_goal: nxtLv.goal, level_progress: clamp(lvHits / nxtLv.goal, 0, 1),
    target_radius_scale: nxtLv.radiusScale,
    crossover_count: Number(cur.crossover_count || 0) + (didCross ? 1 : 0),
    last_hand_side: hand,
    pattern_step: (Number(cur.pattern_step || 0) + 1) % Math.max(seq.length, 1),
    hit_feedbacks: [
      ...cleanFeedbacks(cur.hit_feedbacks, Date.now()),
      { id: `${now}-${nxtTgtId}`, x: pt.x, y: pt.y, score: total, type: didCross ? 'crossover' : 'full', expires_at: Date.now() + HIT_FEEDBACK_LIFETIME },
    ],
    last_hit_at: now,
  }

  const next = applyLabels(advanceWindow(scored, now, { levelNumber: lvNum, nextCurrentTargetId: nxtTgtId }))
  return { didHit: true, hitTargetId: active.id, nextState: tickCrossoverSession(next, now) }
}
