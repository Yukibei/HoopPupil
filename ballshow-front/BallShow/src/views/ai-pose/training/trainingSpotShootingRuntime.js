/**
 * 定点投篮状态机 (spot_shooting)
 *
 * 与 shooting_form 的区别:
 * - shooting_form 追踪手臂出手轨迹（起手→抬升→释放）
 * - spot_shooting 结合 ShotTracker 推送的 shot_result 事件统计 make/miss
 *
 * 状态流转: waiting → shooting → result(make/miss) → waiting
 * 计分: make = 基础分(15) + combo 加成, miss = 0
 */

import {
  createBaseTrainingSessionState,
} from './trainingSessionState.js'

// ─── 常量 ──────────────────────────────────────────────────

const SPOT_BASE_SCORE = 15
const SPOT_COMBO_BONUS = 3

const FEEDBACK_WAITING = '对准篮筐投篮，系统自动判定进球'
const FEEDBACK_MAKE = '命中！保持节奏继续'
const FEEDBACK_MISS = '未进，调整角度再来'
const FEEDBACK_STREAK_3 = '三连中！手感火热'
const FEEDBACK_STREAK_5 = '五连中！神射模式'
const HIT_FEEDBACK_LIFETIME = 560

// ─── 工具 ──────────────────────────────────────────────────

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function cleanupHitFeedbacks(feedbacks, now) {
  return (feedbacks || []).filter((item) => Number(item?.expires_at || 0) > now)
}

function calcShotPct(made, total) {
  if (!total) return 0
  return Math.round((made / total) * 100)
}

// ─── 状态创建 ──────────────────────────────────────────────

/**
 * 创建定点投篮会话状态
 * @param {number} now - performance.now()
 * @returns {Object} 初始状态
 */
export function createSpotShootingSessionState(now) {
  return {
    ...createBaseTrainingSessionState(now, {
      levelLabel: 'SPOT SHOT',
      showPoseOverlay: true,
      timerDisplayMode: 'elapsed',
    }),
    time_up: false,
    frame_now: now,
    // 投篮统计
    shots_made: 0,
    shots_total: 0,
    shot_pct: 0,
    shot_streak: 0,
    max_shot_streak: 0,
    last_shot_result: null,   // 'make' | 'miss' | null
    hoop_set: false,          // 篮筐位置是否已设置
    // 反馈
    spot_feedback: FEEDBACK_WAITING,
    hit_feedbacks: [],
  }
}

// ─── 时间 tick ─────────────────────────────────────────────

/**
 * 每帧更新计时器
 * @param {Object} state - 当前状态
 * @param {number} now - performance.now()
 * @returns {Object} 更新后的状态
 */
export function tickSpotShootingSession(state, now) {
  const startedAt = Number(state.started_at || now)
  const elapsedMs = Math.max(0, now - startedAt)
  const feedbackNow = Date.now()

  return {
    ...state,
    elapsed_sec: (elapsedMs / 1000).toFixed(1),
    hit_feedbacks: cleanupHitFeedbacks(state.hit_feedbacks, feedbackNow),
    frame_now: now,
    time_up: false,
    session_paused: false,
    pause_label: '',
  }
}

// ─── 投篮事件处理 ──────────────────────────────────────────

/**
 * 处理来自 ShotTracker 的投篮结果事件
 *
 * 状态流转:
 *   waiting ──(shot_result)──→ result(make/miss) ──(自动)──→ waiting
 *
 * @param {Object} state - 当前会话状态
 * @param {{ result: 'make'|'miss' }} shotResult - 投篮结果
 * @param {number} now - performance.now()
 * @returns {{ nextState: Object, didScore: boolean }}
 */
export function processSpotShootingEvent(state, shotResult, now) {
  const isMake = shotResult?.result === 'make'
  const feedbackNow = Date.now()

  const nextShotsTotal = Number(state.shots_total || 0) + 1
  const nextShotsMade = Number(state.shots_made || 0) + (isMake ? 1 : 0)
  const nextStreak = isMake ? Number(state.shot_streak || 0) + 1 : 0
  const nextMaxStreak = Math.max(Number(state.max_shot_streak || 0), nextStreak)

  // 计分: make 时获得基础分 + combo 加成
  const combo = isMake ? Number(state.combo || 0) + 1 : 0
  const scoreGain = isMake
    ? SPOT_BASE_SCORE + Math.max(0, combo - 1) * SPOT_COMBO_BONUS
    : 0

  // 选择反馈文案
  let feedback = isMake ? FEEDBACK_MAKE : FEEDBACK_MISS
  if (isMake && nextStreak >= 5) feedback = FEEDBACK_STREAK_5
  else if (isMake && nextStreak >= 3) feedback = FEEDBACK_STREAK_3

  const hitFeedbacks = isMake
    ? [
      ...cleanupHitFeedbacks(state.hit_feedbacks, feedbackNow),
      {
        id: `${now}-spot`,
        x: 0.5,
        y: 0.24,
        score: scoreGain,
        type: 'make',
        expires_at: feedbackNow + HIT_FEEDBACK_LIFETIME,
      },
    ]
    : cleanupHitFeedbacks(state.hit_feedbacks, feedbackNow)

  const nextState = {
    ...state,
    shots_made: nextShotsMade,
    shots_total: nextShotsTotal,
    shot_pct: calcShotPct(nextShotsMade, nextShotsTotal),
    shot_streak: nextStreak,
    max_shot_streak: nextMaxStreak,
    last_shot_result: isMake ? 'make' : 'miss',
    score: Number(state.score || 0) + scoreGain,
    combo,
    max_combo: Math.max(Number(state.max_combo || 0), combo),
    targets_hit: Number(state.targets_hit || 0) + (isMake ? 1 : 0),
    targets_total: Number(state.targets_total || 0) + 1,
    spot_feedback: feedback,
    hit_feedbacks: hitFeedbacks,
  }

  return { nextState, didScore: isMake }
}

// ─── 靶点装饰 ──────────────────────────────────────────────

/**
 * 装饰定点投篮靶点（仅篮筐视觉标记）
 * @param {Array} targets - 原始靶点
 * @param {Object} state - 当前状态
 * @returns {Array} 装饰后的靶点
 */
export function decorateSpotShootingTargets(targets, state) {
  const lastResult = state.last_shot_result

  return targets.map((target) => ({
    ...target,
    active: true,
    preview: false,
    opacity: lastResult === 'make' ? 1 : (lastResult === 'miss' ? 0.6 : 0.8),
    order: target.id,
  }))
}
