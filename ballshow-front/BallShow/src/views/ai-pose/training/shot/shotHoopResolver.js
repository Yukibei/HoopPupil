const DEFAULT_HOOP_CENTER_X = 0.5
const DEFAULT_HOOP_CENTER_Y = 0.24
const DEFAULT_HOOP_WIDTH = 0.08
const DEFAULT_HOOP_HEIGHT = 0.05

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function round(value, digits = 4) {
  return Number(Number(value || 0).toFixed(digits))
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

function resolveShooterAnchorPoint(keypointMap, fallbackPoint) {
  const ankleMid = midpoint(keypointMap?.left_ankle, keypointMap?.right_ankle)
  if (ankleMid) {
    return ankleMid
  }

  const hipMid = midpoint(keypointMap?.left_hip, keypointMap?.right_hip)
  if (hipMid) {
    return hipMid
  }

  if (!fallbackPoint) {
    return null
  }

  return {
    x: Number(fallbackPoint.x || 0),
    y: Number(fallbackPoint.y || 0),
  }
}

export function estimateBodyHeight(keypointMap) {
  const topCandidates = [
    keypointMap?.nose,
    keypointMap?.left_eye,
    keypointMap?.right_eye,
    keypointMap?.left_shoulder,
    keypointMap?.right_shoulder,
  ].filter(Boolean)
  const bottomCandidates = [
    keypointMap?.left_ankle,
    keypointMap?.right_ankle,
    keypointMap?.left_foot_index,
    keypointMap?.right_foot_index,
    keypointMap?.left_hip,
    keypointMap?.right_hip,
  ].filter(Boolean)

  if (!topCandidates.length || !bottomCandidates.length) {
    return null
  }

  const topY = Math.min(...topCandidates.map((item) => Number(item.y || 0)))
  const bottomY = Math.max(...bottomCandidates.map((item) => Number(item.y || 0)))
  const height = bottomY - topY
  return height > 0.08 ? height : null
}

export function estimateShoulderWidth(keypointMap) {
  if (!keypointMap?.left_shoulder || !keypointMap?.right_shoulder) {
    return null
  }
  return Math.abs(Number(keypointMap.left_shoulder.x || 0) - Number(keypointMap.right_shoulder.x || 0))
}

export function normalizeHoopBox(box, source) {
  const width = clamp(Number(box?.w || DEFAULT_HOOP_WIDTH), 0.05, 0.16)
  const height = clamp(Number(box?.h || DEFAULT_HOOP_HEIGHT), 0.03, 0.12)
  const left = clamp(Number(box?.x || DEFAULT_HOOP_CENTER_X - width / 2), 0, 1 - width)
  const top = clamp(Number(box?.y || DEFAULT_HOOP_CENTER_Y - height / 2), 0, 1 - height)
  return {
    x: round(left),
    y: round(top),
    w: round(width),
    h: round(height),
    source: source || box?.source || 'fallback_target',
  }
}

export function buildAdaptiveFallbackHoopPosition({
  keypointMap,
  fallbackPoint,
  previousHoopPosition,
  mode = 'spot_shooting',
}) {
  if (previousHoopPosition) {
    return normalizeHoopBox(previousHoopPosition, previousHoopPosition.source || 'last_known')
  }

  const shooterAnchor = resolveShooterAnchorPoint(keypointMap, fallbackPoint)
  const bodyHeight = estimateBodyHeight(keypointMap)
  const shoulderWidth = estimateShoulderWidth(keypointMap)
  const poseScale = clamp(
    Number(bodyHeight || 0) || Number((shoulderWidth || 0) * 2.6) || 0.34,
    0.18,
    0.76,
  )
  const scaleRatio = (poseScale - 0.18) / 0.58
  const width = clamp(0.105 - scaleRatio * 0.03, 0.068, 0.105)
  const height = clamp(width * 0.58, 0.04, 0.075)
  const anchorX = shooterAnchor ? clamp(0.5 + (shooterAnchor.x - 0.5) * 0.45, 0.28, 0.72) : DEFAULT_HOOP_CENTER_X
  const upwardOffset = clamp((bodyHeight || poseScale) * (mode === 'free_throw' ? 1.32 : 1.42) + 0.06, 0.18, 0.38)
  const anchorY = shooterAnchor ? clamp(shooterAnchor.y - upwardOffset, 0.16, 0.31) : DEFAULT_HOOP_CENTER_Y

  return normalizeHoopBox({
    x: anchorX - width / 2,
    y: anchorY - height / 2,
    w: width,
    h: height,
  }, 'pose_scale_fallback')
}

export function resolveShotHoopPosition({
  currentHoopPosition,
  previousHoopPosition,
  keypointMap,
  fallbackPoint,
  mode,
}) {
  if (currentHoopPosition) {
    return normalizeHoopBox(currentHoopPosition, currentHoopPosition.source || 'rim_detection')
  }

  return buildAdaptiveFallbackHoopPosition({
    keypointMap,
    fallbackPoint,
    previousHoopPosition,
    mode,
  })
}

export function buildShotModeTargets(hoopPosition) {
  const box = normalizeHoopBox(hoopPosition, hoopPosition?.source)
  const centerX = box.x + box.w / 2
  const centerY = box.y + box.h / 2
  const radius = clamp(Math.max(box.w, box.h) * 0.42, 0.03, 0.06)
  return [{
    id: 1,
    x: round(centerX),
    y: round(centerY),
    radius: round(radius),
    label: '篮筐位置',
    active: true,
    shape: 'hoop',
    displayBox: box,
    source: box.source,
  }]
}
