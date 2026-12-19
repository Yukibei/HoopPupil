import { resolveDribbleHit } from './trainingDribbleRuntime.js'
import { resolveShootingProgress } from './trainingShootingRuntime.js'
import { resolveDefenseHit } from './trainingDefenseRuntime.js'
import { processSpotShootingEvent } from './trainingSpotShootingRuntime.js'
import { processFreeThrowEvent } from './trainingFreeThrowRuntime.js'
import { resolveCrossoverHit } from './trainingCrossoverRuntime.js'
import { resolveFreshBallTracking } from './trainingBallTrackingState.js'

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/**
 * 根据难度获取标准模式命中冷却时间
 * 难度越高冷却越短，判定越灵敏
 */
function getStandardHitCooldown(difficulty) {
  if (difficulty >= 3) return 180
  if (difficulty >= 2) return 220
  return 280
}

export function getFreshBallTracking(frameData, now, maxAge) {
  return resolveFreshBallTracking(frameData, now, maxAge)
}

export function processStandardModeHit({ state, trackingPoint, targets, now, lastHitAt, difficulty = 1 }) {
  if (!trackingPoint || !targets.length) {
    return {
      didHit: false,
      hitTargetId: null,
      nextLastHitAt: lastHitAt,
      nextState: state,
    }
  }

  const target = targets.find((item) => item.active)
  if (!target) {
    return {
      didHit: false,
      hitTargetId: null,
      nextLastHitAt: lastHitAt,
      nextState: state,
    }
  }

  const cooldown = getStandardHitCooldown(difficulty)
  if (distance(trackingPoint, target) > target.radius || now - lastHitAt < cooldown) {
    return {
      didHit: false,
      hitTargetId: null,
      nextLastHitAt: lastHitAt,
      nextState: state,
    }
  }

  const combo = Number(state.combo || 0) + 1
  return {
    didHit: true,
    hitTargetId: target.id,
    nextLastHitAt: now,
    nextState: {
      ...state,
      combo,
      max_combo: Math.max(Number(state.max_combo || 0), combo),
      score: Number(state.score || 0) + 10 + Math.max(0, combo - 1) * 2,
      targets_hit: Number(state.targets_hit || 0) + 1,
    },
  }
}

export function processDribbleModeFrame({ state, trackingPoint, controlSignal, targets, now }) {
  return resolveDribbleHit({
    state,
    trackingPoint,
    controlSignal,
    targets,
    now,
  })
}

export function processShootingModeFrame({ state, signal, now }) {
  return resolveShootingProgress({
    state,
    signal,
    now,
  })
}

export function processDefenseModeFrame(frame) {
  return resolveDefenseHit(frame)
}

/**
 * 处理定点投篮模式的 shot_result 事件
 * 注意: 定点投篮的计分来自 WebSocket 推送，不是本地碰撞检测
 */
export function processSpotShootingModeEvent({ state, shotResult, now }) {
  return processSpotShootingEvent(state, shotResult, now)
}

/**
 * 处理罚球模式的 shot_result 事件
 * 注意: 罚球的计分来自 WebSocket 推送，不是本地碰撞检测
 */
export function processFreeThrowModeEvent({ state, shotResult, now }) {
  return processFreeThrowEvent(state, shotResult, now)
}

/**
 * 处理变向运球模式的帧数据（碰撞检测与 dribble_touch 类似）
 */
export function processCrossoverModeFrame({ state, trackingPoint, controlSignal, targets, now }) {
  return resolveCrossoverHit({
    state,
    trackingPoint,
    controlSignal,
    targets,
    now,
  })
}
