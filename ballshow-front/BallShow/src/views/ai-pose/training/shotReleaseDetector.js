/**
 * 投篮出手检测器 — 基于姿态信号的事件驱动出手检测
 *
 * 完全依赖本地 MediaPipe 姿态数据（30fps），零网络延迟。
 * 通过 resolveShootingSignal 的输出检测出手事件。
 *
 * 状态机:
 *   IDLE → COCKING → RELEASING → RELEASED(触发!) → COOLDOWN → IDLE
 *
 * 设计参考: HomeCourt 的事件驱动架构
 */

const PHASE_IDLE = 'idle'
const PHASE_COCKING = 'cocking'
const PHASE_RELEASING = 'releasing'
const PHASE_RELEASED = 'released'
const PHASE_COOLDOWN = 'cooldown'

// ─── 阈值（基于 resolveShootingSignal 输出） ─────────────

const COCKING_HEIGHT_THRESHOLD = 0.2     // releaseHeightScore 开始上升
const RELEASING_HEIGHT_THRESHOLD = 0.5   // 进入释放准备
const RELEASING_EXTENSION_THRESHOLD = 0.6 // armExtensionScore 伸展
const RELEASE_CONFIRM_HEIGHT = 0.65      // 确认出手高度
const RELEASE_CONFIRM_EXTENSION = 0.55   // 确认出手伸展
const HEIGHT_DROP_THRESHOLD = 0.06       // 高度开始回落 = 已出手
const COOLDOWN_MS = 1500                 // 出手后冷却（防重复）
const COCKING_TIMEOUT_MS = 3000          // 起手超时
const RELEASING_TIMEOUT_MS = 1500        // 释放超时

/**
 * 创建出手检测器实例
 *
 * @returns {{ update(signal, now), reset(), phase, lastRelease }}
 */
export function createShotReleaseDetector() {
  let phase = PHASE_IDLE
  let phaseEnteredAt = 0
  let peakHeightScore = 0
  let peakExtensionScore = 0
  let peakPosition = null   // 峰值时刻的手腕坐标（真实出手点）
  let releasePoint = null
  let lastRelease = null

  function toIdle(now) {
    phase = PHASE_IDLE
    phaseEnteredAt = now
    peakHeightScore = 0
    peakExtensionScore = 0
    peakPosition = null
    releasePoint = null
  }

  /**
   * 每帧调用，输入 shootingSignal
   *
   * @param {Object} signal - resolveShootingSignal() 的返回值
   * @param {number} now - performance.now()
   * @returns {{ released: boolean, event: Object|null }}
   */
  function update(signal, now) {
    if (!signal) {
      return { released: false, event: null }
    }

    const height = Number(signal.releaseHeightScore || 0)
    const extension = Number(signal.armExtensionScore || 0)
    const quality = Number(signal.shotQualityScore || 0)
    const isFollow = Boolean(signal.isFollowPose)
    const point = signal.point
    const side = signal.shootingSide || ''

    // ── COOLDOWN: 等待冷却结束 ──
    if (phase === PHASE_COOLDOWN) {
      if (now - phaseEnteredAt >= COOLDOWN_MS && height < COCKING_HEIGHT_THRESHOLD) {
        toIdle(now)
      }
      return { released: false, event: null }
    }

    // ── IDLE: 等待起手 ──
    if (phase === PHASE_IDLE) {
      if (height >= COCKING_HEIGHT_THRESHOLD && point) {
        phase = PHASE_COCKING
        phaseEnteredAt = now
        peakHeightScore = height
        releasePoint = point
      }
      return { released: false, event: null }
    }

    // ── COCKING: 手臂正在抬升 ──
    if (phase === PHASE_COCKING) {
      if (now - phaseEnteredAt > COCKING_TIMEOUT_MS) {
        toIdle(now)
        return { released: false, event: null }
      }

      peakHeightScore = Math.max(peakHeightScore, height)
      if (height >= peakHeightScore && point) {
        peakPosition = { x: point.x, y: point.y }
      }

      if (height >= RELEASING_HEIGHT_THRESHOLD && extension >= RELEASING_EXTENSION_THRESHOLD) {
        phase = PHASE_RELEASING
        phaseEnteredAt = now
        peakExtensionScore = extension
        if (point) releasePoint = point
      } else if (height < COCKING_HEIGHT_THRESHOLD * 0.6) {
        // 放弃——手臂回落
        toIdle(now)
      }
      return { released: false, event: null }
    }

    // ── RELEASING: 准备释放 ──
    if (phase === PHASE_RELEASING) {
      if (now - phaseEnteredAt > RELEASING_TIMEOUT_MS) {
        toIdle(now)
        return { released: false, event: null }
      }

      peakHeightScore = Math.max(peakHeightScore, height)
      peakExtensionScore = Math.max(peakExtensionScore, extension)
      // 只在达到新峰值时更新位置（真实出手的最高点）
      if (height >= peakHeightScore && point) {
        peakPosition = { x: point.x, y: point.y }
      }
      if (point) releasePoint = point

      // 出手确认条件：
      // 1. isFollowPose 为 true（手臂完全伸展后跟手）
      // 2. 高度达标后开始回落（releaseHeightScore 下降超过阈值）
      const heightDropped = peakHeightScore - height > HEIGHT_DROP_THRESHOLD
      const meetsMinimum = peakHeightScore >= RELEASE_CONFIRM_HEIGHT
        && peakExtensionScore >= RELEASE_CONFIRM_EXTENSION

      if (meetsMinimum && (isFollow || heightDropped)) {
        // 出手确认！
        const event = {
          releasePoint: peakPosition || (releasePoint ? { x: releasePoint.x, y: releasePoint.y } : null),
          shootingSide: side,
          peakHeightScore,
          peakExtensionScore,
          quality,
          timestamp: now,
        }
        lastRelease = event
        phase = PHASE_COOLDOWN
        phaseEnteredAt = now
        return { released: true, event }
      }

      if (height < COCKING_HEIGHT_THRESHOLD) {
        // 手臂大幅回落但未达到出手标准——放弃
        toIdle(now)
      }

      return { released: false, event: null }
    }

    return { released: false, event: null }
  }

  function reset() {
    toIdle(0)
    lastRelease = null
  }

  return {
    update,
    reset,
    get phase() { return phase },
    get lastRelease() { return lastRelease },
  }
}
