/**
 * 罚球练习状态机 (free_throw)
 *
 * 与 spot_shooting 类似但更专注:
 * - 不再限制固定回合数，训练时长无限
 * - 持续累计命中率，不自动结束
 * - 追踪命中率，不看连击，看总命中率
 *
 * 状态流转: waiting → shooting → result(make/miss) → waiting
 * 计分: make = 20分, miss = 0
 */

import {
  createBaseTrainingSessionState,
} from './trainingSessionState.js'

// ─── 常量 ──────────────────────────────────────────────────

const FREE_THROW_BASE_SCORE = 20

const FEEDBACK_READY = '站上罚球线，准备出手'
const FEEDBACK_MAKE = '命中！稳定节奏'
const FEEDBACK_MISS = '未进，保持镇定继续'
const HIT_FEEDBACK_LIFETIME = 560

// ─── 工具 ──────────────────────────────────────────────────

function cleanupHitFeedbacks(feedbacks, now) {
  return (feedbacks || []).filter((item) => Number(item?.expires_at || 0) > now)
}

function calcShotPct(made, total) {
  if (!total) return 0
  return Math.round((made / total) * 100)
}

// ─── 状态创建 ──────────────────────────────────────────────

/**
 * 创建罚球练习会话状态
 * @param {number} now - performance.now()
 * @param {number} [roundTotal=0] - 兼容保留字段，不再用于结束训练
 * @returns {Object} 初始状态
 */
export function createFreeThrowSessionState(now, roundTotal = 0) {
  return {
    ...createBaseTrainingSessionState(now, {
      levelLabel: 'FREE THROW',
      showPoseOverlay: true,
      timerDisplayMode: 'elapsed',
    }),
    frame_now: now,
    round_total: Math.max(0, Number(roundTotal || 0)),
    round_current: 0,
    round_complete: false,
    // 投篮统计
    shots_made: 0,
    shots_total: 0,
    shot_pct: 0,
    last_shot_result: null, // 'make' | 'miss' | null
    hoop_set: false,        // 篮筐位置是否已设置
    // 反馈
    ft_feedback: FEEDBACK_READY,
    hit_feedbacks: [],
  }
}

// ─── 时间 tick ─────────────────────────────────────────────

/**
 * 每帧更新（罚球模式无倒计时，仅更新 elapsed 和清理 feedbacks）
 * @param {Object} state - 当前状态
 * @param {number} now - performance.now()
 * @returns {Object} 更新后的状态
 */
export function tickFreeThrowSession(state, now) {
  const startedAt = Number(state.started_at || now)
  const elapsedMs = Math.max(0, now - startedAt)
  const feedbackNow = Date.now()

  return {
    ...state,
    elapsed_sec: (elapsedMs / 1000).toFixed(1),
    hit_feedbacks: cleanupHitFeedbacks(state.hit_feedbacks, feedbackNow),
    frame_now: now,
    session_paused: false,
    pause_label: '',
  }
}

// ─── 罚球事件处理 ──────────────────────────────────────────

/**
 * 处理来自 ShotTracker 的罚球结果事件
 *
 * 状态流转:
 *   waiting ──(shot_result)──→ result(make/miss) → waiting
 *
 * @param {Object} state - 当前会话状态
 * @param {{ result: 'make'|'miss' }} shotResult - 投篮结果
 * @param {number} now - performance.now()
 * @returns {{ nextState: Object, didScore: boolean, roundComplete: boolean }}
 */
export function processFreeThrowEvent(state, shotResult, now) {
  const isMake = shotResult?.result === 'make'
  const feedbackNow = Date.now()

  const nextRoundCurrent = Number(state.round_current || 0) + 1
  const nextShotsTotal = Number(state.shots_total || 0) + 1
  const nextShotsMade = Number(state.shots_made || 0) + (isMake ? 1 : 0)

  // 计分: 罚球固定分数，不看连击
  const scoreGain = isMake ? FREE_THROW_BASE_SCORE : 0

  const feedback = isMake ? FEEDBACK_MAKE : FEEDBACK_MISS

  const hitFeedbacks = isMake
    ? [
      ...cleanupHitFeedbacks(state.hit_feedbacks, feedbackNow),
      {
        id: `${now}-ft`,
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
    round_current: nextRoundCurrent,
    round_complete: false,
    shots_made: nextShotsMade,
    shots_total: nextShotsTotal,
    shot_pct: calcShotPct(nextShotsMade, nextShotsTotal),
    last_shot_result: isMake ? 'make' : 'miss',
    score: Number(state.score || 0) + scoreGain,
    // 罚球不使用 combo 加成，但保留字段兼容 summary
    combo: isMake ? Number(state.combo || 0) + 1 : 0,
    max_combo: Math.max(
      Number(state.max_combo || 0),
      isMake ? Number(state.combo || 0) + 1 : 0,
    ),
    targets_hit: Number(state.targets_hit || 0) + (isMake ? 1 : 0),
    targets_total: Number(state.targets_total || 0) + 1,
    ft_feedback: feedback,
    hit_feedbacks: hitFeedbacks,
  }

  return {
    nextState,
    didScore: isMake,
    roundComplete: false,
  }
}

// ─── 靶点装饰 ──────────────────────────────────────────────

/**
 * 装饰罚球靶点（仅篮筐视觉标记）
 * @param {Array} targets - 原始靶点
 * @param {Object} state - 当前状态
 * @returns {Array} 装饰后的靶点
 */
export function decorateFreeThrowTargets(targets, state) {
  const roundProgress = Math.min(Number(state.shots_total || 0) / 10, 1)

  return targets.map((target) => ({
    ...target,
    active: true,
    preview: false,
    opacity: 0.6 + roundProgress * 0.4,
    progress: roundProgress,
    order: target.id,
  }))
}
