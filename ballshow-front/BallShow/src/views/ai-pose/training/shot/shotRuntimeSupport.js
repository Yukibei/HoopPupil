import { estimateBodyHeight, estimateShoulderWidth } from './shotHoopResolver.js'

const HOOP_X = 1.575
const HALF_LENGTH = 14.326
const COURT_WIDTH = 15.24
const RESTRICTED_RADIUS = 1.22
const FREE_THROW_DIST = 5.79
const PAINT_WIDTH = 4.88
const THREE_POINT_RADIUS = 7.24
const CORNER_SIDELINE = 0.91
const CORNER_X_MAX = HOOP_X + FREE_THROW_DIST
const DEFAULT_HOOP_BOX = Object.freeze({ x: 0.46, y: 0.2, w: 0.08, h: 0.05 })
const MAX_COURT_SHOTS = 50

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function round(value, digits = 3) {
  return Number(Number(value || 0).toFixed(digits))
}

function resolveBoxCenter(box) {
  if (!box) {
    return null
  }
  return {
    x: Number(box.x || 0) + Number(box.w || 0) / 2,
    y: Number(box.y || 0) + Number(box.h || 0) / 2,
  }
}

function midpoint(left, right) {
  if (!left || !right) {
    return null
  }
  return {
    x: (Number(left.x || 0) + Number(right.x || 0)) / 2,
    y: (Number(left.y || 0) + Number(right.y || 0)) / 2,
  }
}

function pickShooterAnchorPoint(keypointMap, fallbackPoint) {
  if (keypointMap?.left_ankle && keypointMap?.right_ankle) {
    return midpoint(keypointMap.left_ankle, keypointMap.right_ankle)
  }
  if (keypointMap?.left_hip && keypointMap?.right_hip) {
    return midpoint(keypointMap.left_hip, keypointMap.right_hip)
  }
  if (fallbackPoint) {
    return {
      x: Number(fallbackPoint.x || 0),
      y: Number(fallbackPoint.y || 0),
    }
  }
  return null
}

export function buildFallbackHoopPosition(targets = []) {
  const target = Array.isArray(targets) ? targets[0] : null
  if (!target) {
    return { ...DEFAULT_HOOP_BOX, source: 'fallback_target' }
  }
  const radius = Math.max(0.04, Number(target.radius || 0.06))
  const width = clamp(radius * 1.4, 0.06, 0.18)
  const height = clamp(radius * 0.82, 0.04, 0.12)
  return {
    x: clamp(Number(target.x || 0.5) - width / 2, 0, 1 - width),
    y: clamp(Number(target.y || 0.24) - height / 2, 0, 1 - height),
    w: width,
    h: height,
    source: 'fallback_target',
  }
}

export function resolveHoopPosition({ currentHoopPosition, targets }) {
  if (currentHoopPosition) {
    return currentHoopPosition
  }
  return buildFallbackHoopPosition(targets)
}

export function resolveHoopDisplayPoint(hoopPosition, targets = []) {
  const box = hoopPosition || buildFallbackHoopPosition(targets)
  return resolveBoxCenter(box)
}

export function resolveShotTrackingPoint({ ballPoint, shootingPoint, posePoint }) {
  if (ballPoint) {
    return { point: ballPoint, source: 'ball' }
  }
  if (shootingPoint) {
    return { point: shootingPoint, source: 'shooting_pose' }
  }
  if (posePoint) {
    return { point: posePoint, source: 'pose' }
  }
  return { point: null, source: '' }
}

function buildTrackingWarning({
  ballEverSeen,
  ballTrackingStatus,
  droppedFrames,
  trackingConnectionLost,
  hoopPosition,
  courtCalibrated,
}) {
  if (trackingConnectionLost) {
    return '投篮识别连接中断，已暂停计分'
  }
  if (courtCalibrated) {
    return '已定位真实球场与篮筐，正在生成真实投篮热区'
  }
  if (!ballEverSeen) {
    return '等待篮球入镜，建议完整露出篮球与出手手臂'
  }
  if (ballTrackingStatus === 'stale') {
    return '球追踪延迟，正在等待新画面'
  }
  if (ballTrackingStatus === 'lost') {
    return '球追踪丢失，请让篮球飞行路径完整入镜'
  }
  if (Number(droppedFrames || 0) > 0) {
    return `当前网络存在抖动，累计丢帧 ${Number(droppedFrames || 0)}`
  }
  if (hoopPosition?.source === 'rim_detection') {
    return '已锁定真实篮筐位置，正在估算投篮落点'
  }
  if (hoopPosition?.source === 'training_ws') {
    return '后端正在同步真实篮筐与投篮落点'
  }
  return '建议核对画面里的篮筐标记是否对准篮圈'
}

export function buildShotModeStatePatch({
  state,
  now,
  hasBallThisFrame,
  ballTrackingStatus,
  hoopPosition,
  courtCalibrated = false,
  droppedFrames = 0,
  trackingConnectionLost = false,
}) {
  const ballEverSeen = Boolean(state.ball_ever_seen) || hasBallThisFrame
  const nextCourtCalibrated = Boolean(courtCalibrated)

  return {
    hoop_position: hoopPosition || null,
    hoop_set: Boolean(hoopPosition),
    court_aware_enabled: true,
    court_calibrated: nextCourtCalibrated,
    ball_ever_seen: ballEverSeen,
    ball_last_seen_at: hasBallThisFrame ? now : Number(state.ball_last_seen_at || 0),
    ball_tracking_status: ballEverSeen ? ballTrackingStatus : 'lost',
    tracking_dropped_frames: Number(droppedFrames || 0),
    tracking_connection_lost: Boolean(trackingConnectionLost),
    tracking_warning: buildTrackingWarning({
      ballEverSeen,
      ballTrackingStatus,
      droppedFrames,
      trackingConnectionLost,
      hoopPosition,
      courtCalibrated: nextCourtCalibrated,
    }),
    shot_display_point: resolveHoopDisplayPoint(hoopPosition) || state.shot_display_point || null,
    shot_makes: Number(state.shots_made || 0),
    shot_total: Number(state.shots_total || 0),
    current_round: Number(state.round_current || 0),
    total_rounds: Number(state.round_total || 0),
  }
}

function classifyShotZone(courtX, courtY) {
  const dist = Math.hypot(courtX - HOOP_X, courtY - COURT_WIDTH / 2)
  if (dist < RESTRICTED_RADIUS) {
    return 'restricted'
  }

  const inPaint = Math.abs(courtY - COURT_WIDTH / 2) < PAINT_WIDTH / 2
    && courtX - HOOP_X < FREE_THROW_DIST
  if (inPaint && dist < FREE_THROW_DIST) {
    return 'paint'
  }

  const sidelineDist = Math.min(courtY, COURT_WIDTH - courtY)
  if (dist >= THREE_POINT_RADIUS
      && sidelineDist < CORNER_SIDELINE
      && courtX < CORNER_X_MAX) {
    return 'corner_three'
  }

  if (dist < THREE_POINT_RADIUS) {
    return 'mid_range'
  }
  return 'three_point'
}

function resolveArcHeight(fitResult, hoopPosition) {
  if (!fitResult || !hoopPosition) {
    return 0
  }
  const hoopCenterY = Number(hoopPosition.y || 0) + Number(hoopPosition.h || 0) / 2
  return round(Math.max(0, hoopCenterY - Number(fitResult.peakY || 0)), 4)
}

export function buildShotMapEntry({
  keypointMap,
  hoopPosition,
  fallbackPoint,
  result,
  fitResult,
  courtPosition,
  arcHeight,
  releasePoint,
  timestamp = Date.now(),
}) {
  if (!result) {
    return null
  }

  const rpx = releasePoint?.x ?? null
  const rpy = releasePoint?.y ?? null

  if (courtPosition?.court_x != null && courtPosition?.court_y != null) {
    return {
      courtX: round(courtPosition.court_x),
      courtY: round(courtPosition.court_y),
      make: result === 'make',
      zone: courtPosition.zone || classifyShotZone(Number(courtPosition.court_x || 0), Number(courtPosition.court_y || 0)),
      arcHeight: round(arcHeight ?? resolveArcHeight(fitResult, hoopPosition), 4),
      releasePointX: rpx != null ? round(rpx, 4) : null,
      releasePointY: rpy != null ? round(rpy, 4) : null,
      timestamp,
      source: 'court_aware',
    }
  }

  if (!hoopPosition) {
    return null
  }

  const shooterPoint = pickShooterAnchorPoint(keypointMap, fallbackPoint)
  if (!shooterPoint) {
    return null
  }

  const hoopCenter = resolveBoxCenter(hoopPosition)
  if (!hoopCenter) {
    return null
  }

  const verticalBase = Math.max(0.25, 0.95 - hoopCenter.y)
  let depthRatio = clamp((shooterPoint.y - hoopCenter.y) / verticalBase, 0, 1)

  // 体态高度辅助修正: 人越小 → 离摄像头越远 → 离篮筐越近
  const bodyHeight = estimateBodyHeight(keypointMap)
  if (bodyHeight && bodyHeight > 0.1) {
    const bodyDepthHint = clamp(1 - (bodyHeight - 0.15) / 0.45, 0, 1)
    depthRatio = depthRatio * 0.7 + bodyDepthHint * 0.3
  }

  // 透视压缩：摄像头远端压缩严重，用幂函数修正
  const adjustedDepth = Math.pow(depthRatio, 1.4)
  // 最大映射深度限制在三分线 + 1.5m（不映射到半场）
  const MAX_SHOT_DEPTH = THREE_POINT_RADIUS + 1.5

  // lateralBase: 有肩宽时使用肩宽做基准更稳定
  const shoulderWidth = estimateShoulderWidth(keypointMap)
  const lateralBase = Math.max(0.18,
    shoulderWidth ? shoulderWidth * 8 : Number(hoopPosition.w || 0.08) * 6.5
  )
  const lateralRatio = clamp(0.5 + (shooterPoint.x - hoopCenter.x) / lateralBase, 0, 1)
  const courtX = HOOP_X + adjustedDepth * MAX_SHOT_DEPTH
  const courtY = lateralRatio * COURT_WIDTH

  return {
    courtX: round(courtX),
    courtY: round(courtY),
    make: result === 'make',
    zone: classifyShotZone(courtX, courtY),
    arcHeight: round(arcHeight ?? resolveArcHeight(fitResult, hoopPosition), 4),
    releasePointX: rpx != null ? round(rpx, 4) : null,
    releasePointY: rpy != null ? round(rpy, 4) : null,
    timestamp,
    source: hoopPosition.source || 'local_projection',
  }
}

export function appendCourtShot(shots, shot) {
  if (!shot) {
    return Array.isArray(shots) ? shots : []
  }
  const nextShots = Array.isArray(shots) ? [...shots, shot] : [shot]
  return nextShots.slice(-MAX_COURT_SHOTS)
}

export function summarizeCourtShots(shots) {
  const items = Array.isArray(shots) ? shots : []
  const madeCount = items.filter((item) => item.make).length
  const zoneStats = {}

  items.forEach((item) => {
    const zone = item.zone || 'mid_range'
    if (!zoneStats[zone]) {
      zoneStats[zone] = { total: 0, made: 0, pct: 0 }
    }
    zoneStats[zone].total += 1
    if (item.make) {
      zoneStats[zone].made += 1
    }
  })

  Object.values(zoneStats).forEach((entry) => {
    entry.pct = entry.total > 0 ? round((entry.made / entry.total) * 100, 1) : 0
  })

  return {
    shot_count: items.length,
    made_count: madeCount,
    shot_pct: items.length > 0 ? round((madeCount / items.length) * 100, 1) : 0,
    zone_stats: zoneStats,
    shots: items,
  }
}
