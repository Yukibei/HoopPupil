const BALL_TRACKING_HOLD_MS = 1400
const BALL_TRACKING_STALE_MS = 500

function resolveBoxCenter(box) {
  if (!box) {
    return null
  }
  return {
    x: Number(box.x || 0) + Number(box.w || 0) / 2,
    y: Number(box.y || 0) + Number(box.h || 0) / 2,
  }
}

export function applyBallTrackingResult(frameData, message, receivedAt = performance.now()) {
  const box = message?.ball_bbox || null
  const point = message?.ball_center || resolveBoxCenter(box)
  if (!box || !point) {
    return false
  }

  frameData.ball_point = point
  frameData.ball_box = box
  frameData.ball_point_ts = Number(receivedAt || performance.now())
  return true
}

export function clearBallTrackingState(frameData) {
  frameData.ball_point = null
  frameData.ball_box = null
  frameData.ball_point_ts = 0
}

export function resolveFreshBallTracking(frameData, now, holdMs = BALL_TRACKING_HOLD_MS) {
  const lastSeenAt = Number(frameData.ball_point_ts || 0)
  if (!frameData.ball_box || !lastSeenAt || now < lastSeenAt || now - lastSeenAt > holdMs) {
    return { point: null, box: null }
  }

  return {
    point: frameData.ball_point || resolveBoxCenter(frameData.ball_box),
    box: frameData.ball_box,
    seenAt: lastSeenAt,
  }
}

export { BALL_TRACKING_HOLD_MS, BALL_TRACKING_STALE_MS }

/**
 * 获取球追踪状态
 * @param {Object} frameData - 帧数据（含 ball_point_ts）
 * @param {number} now - 当前时间 performance.now()
 * @returns {'tracking' | 'stale' | 'lost'} 追踪状态
 */
export function getBallTrackingStatus(frameData, now) {
  const lastSeenAt = Number(frameData.ball_point_ts || 0)
  if (!lastSeenAt || !frameData.ball_box) return 'lost'
  const age = now - lastSeenAt
  if (age <= BALL_TRACKING_STALE_MS) return 'tracking'
  if (age <= BALL_TRACKING_HOLD_MS) return 'stale'
  return 'lost'
}
