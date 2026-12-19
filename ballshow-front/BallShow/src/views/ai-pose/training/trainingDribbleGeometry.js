import { MODE_SEQUENCES } from './trainingModeConfig.js'

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function midpoint(left, right) {
  if (!left || !right) {
    return null
  }
  return {
    x: (left.x + right.x) / 2,
    y: (left.y + right.y) / 2,
  }
}

function getPointBounds(points = []) {
  const validPoints = points.filter(Boolean)
  if (!validPoints.length) {
    return null
  }
  const xs = validPoints.map((point) => point.x)
  const ys = validPoints.map((point) => point.y)
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  }
}

function getBoxCenter(box) {
  return {
    x: Number(box.x || 0) + Number(box.w || 0) / 2,
    y: Number(box.y || 0) + Number(box.h || 0) / 2,
  }
}

function normalizePoint(point) {
  if (!point) {
    return null
  }
  return {
    x: clamp(Number(point.x || 0), 0, 1),
    y: clamp(Number(point.y || 0), 0, 1),
  }
}

function moveBoxToCenter(box, center) {
  if (!box || !center) {
    return box || null
  }
  const width = clamp(Number(box.w || 0), 0, 1)
  const height = clamp(Number(box.h || 0), 0, 1)
  return {
    ...box,
    x: clamp(center.x - width / 2, 0, 1 - width),
    y: clamp(center.y - height / 2, 0, 1 - height),
    w: width,
    h: height,
  }
}

function getBoxArea(box) {
  return Math.max(0, Number(box.w || 0)) * Math.max(0, Number(box.h || 0))
}

const DRIBBLE_TARGET_SLOTS = MODE_SEQUENCES.dribble_touch || []
const CONTROL_OVERLAP_RATIO = 0.03
const CONTROL_HAND_COVERAGE = 0.02
const CONTROL_PROXIMITY_MIN = 0.065
const CONTROL_PROXIMITY_MAX = 0.19
const CONTROL_PROXIMITY_SCALE = 1.2

function getIntersectionArea(a, b) {
  const x1 = Math.max(Number(a.x || 0), Number(b.x || 0))
  const y1 = Math.max(Number(a.y || 0), Number(b.y || 0))
  const x2 = Math.min(Number(a.x || 0) + Number(a.w || 0), Number(b.x || 0) + Number(b.w || 0))
  const y2 = Math.min(Number(a.y || 0) + Number(a.h || 0), Number(b.y || 0) + Number(b.h || 0))
  return Math.max(0, x2 - x1) * Math.max(0, y2 - y1)
}

function getDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function getBoxHalfDiagonal(box) {
  return Math.hypot(Number(box.w || 0), Number(box.h || 0)) / 2
}

function getControlProximityLimit(ballBox, handBox) {
  return clamp(
    (getBoxHalfDiagonal(ballBox) + getBoxHalfDiagonal(handBox)) * CONTROL_PROXIMITY_SCALE,
    CONTROL_PROXIMITY_MIN,
    CONTROL_PROXIMITY_MAX,
  )
}

function createHandBox(side, metrics) {
  const wrist = side === 'left' ? metrics.leftWrist : metrics.rightWrist
  const elbow = side === 'left' ? metrics.leftElbow : metrics.rightElbow
  const thumb = side === 'left' ? metrics.leftThumb : metrics.rightThumb
  const index = side === 'left' ? metrics.leftIndex : metrics.rightIndex
  const pinky = side === 'left' ? metrics.leftPinky : metrics.rightPinky
  if (!wrist) {
    return null
  }

  const bounds = getPointBounds([wrist, thumb, index, pinky])
  const center = bounds
    ? { x: (bounds.minX + bounds.maxX) / 2, y: (bounds.minY + bounds.maxY) / 2 }
    : wrist
  const fingerSpan = bounds
    ? Math.max(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY)
    : 0
  const armSpan = elbow ? getDistance(wrist, elbow) : 0
  const handSize = Math.max(
    metrics.shoulderWidth * 0.24,
    metrics.torsoHeight * 0.18,
    fingerSpan * 2.3,
    armSpan * 0.36,
    0.062,
  )

  return {
    side,
    x: clamp(center.x - handSize * 0.54, 0.02, 0.92),
    y: clamp(center.y - handSize * 0.58, 0.04, 0.92),
    w: clamp(handSize * 1.08, 0.06, 0.2),
    h: clamp(handSize * 1.14, 0.06, 0.2),
    center,
  }
}

export function buildPoseMetrics(keypointMap) {
  const leftShoulder = keypointMap.left_shoulder
  const rightShoulder = keypointMap.right_shoulder
  const leftHip = keypointMap.left_hip
  const rightHip = keypointMap.right_hip
  const shoulderCenter = midpoint(leftShoulder, rightShoulder)
  const hipCenter = midpoint(leftHip, rightHip)
  const shoulderWidth = leftShoulder && rightShoulder
    ? Math.max(Math.abs(rightShoulder.x - leftShoulder.x), 0.1)
    : 0.16
  const torsoHeight = shoulderCenter && hipCenter
    ? Math.max(Math.abs(hipCenter.y - shoulderCenter.y), shoulderWidth * 1.3)
    : shoulderWidth * 1.8

  return {
    leftShoulder,
    rightShoulder,
    leftHip,
    rightHip,
    leftElbow: keypointMap.left_elbow,
    rightElbow: keypointMap.right_elbow,
    leftWrist: keypointMap.left_wrist,
    rightWrist: keypointMap.right_wrist,
    leftThumb: keypointMap.left_thumb,
    rightThumb: keypointMap.right_thumb,
    leftIndex: keypointMap.left_index,
    rightIndex: keypointMap.right_index,
    leftPinky: keypointMap.left_pinky,
    rightPinky: keypointMap.right_pinky,
    shoulderCenter,
    hipCenter,
    shoulderWidth,
    torsoHeight,
  }
}

export function buildDribbleHandBoxes(metrics) {
  return ['left', 'right']
    .map((side) => createHandBox(side, metrics))
    .filter(Boolean)
}

export function resolveDribbleTargets(metrics, baseRadius) {
  if (!DRIBBLE_TARGET_SLOTS.length) {
    return null
  }

  const sizeScale = clamp((metrics.shoulderWidth / 0.16 + metrics.torsoHeight / 0.3) / 2, 0.88, 1.18)
  const radius = Number(clamp(baseRadius * sizeScale, 0.074, 0.114).toFixed(4))

  return DRIBBLE_TARGET_SLOTS.map((slot) => ({
    x: slot.x,
    y: slot.y,
    radius: Number((slot.height === 'high' ? radius * 0.92 : radius).toFixed(4)),
  }))
}

export function resolveBallControlSignal(ballBox, handBoxes, predictedPoint = null) {
  const ballCenter = normalizePoint(predictedPoint) || (ballBox ? getBoxCenter(ballBox) : null)
  const activeBallBox = moveBoxToCenter(ballBox, ballCenter)

  if (!activeBallBox || !handBoxes.length) {
    return {
      isControlled: false,
      handSide: '',
      overlapRatio: 0,
      proximityRatio: 0,
      point: ballCenter,
      box: activeBallBox,
    }
  }

  const ballArea = Math.max(getBoxArea(activeBallBox), 1e-6)

  const matches = handBoxes.map((handBox) => {
    const overlapArea = getIntersectionArea(activeBallBox, handBox)
    const overlapRatio = overlapArea / ballArea
    const handArea = Math.max(getBoxArea(handBox), 1e-6)
    const handCoverage = overlapArea / handArea
    const handCenter = getBoxCenter(handBox)
    const proximityLimit = getControlProximityLimit(activeBallBox, handBox)
    const proximityRatio = clamp(1 - getDistance(ballCenter, handCenter) / proximityLimit, 0, 1)
    return {
      handSide: handBox.side,
      overlapRatio,
      proximityRatio,
      matched: overlapRatio >= CONTROL_OVERLAP_RATIO
        || handCoverage >= CONTROL_HAND_COVERAGE
        || proximityRatio > 0,
    }
  })

  const activeMatch = matches
    .filter((item) => item.matched)
    .sort((left, right) => {
      if (right.overlapRatio !== left.overlapRatio) {
        return right.overlapRatio - left.overlapRatio
      }
      return right.proximityRatio - left.proximityRatio
    })[0]

  return {
    isControlled: Boolean(activeMatch),
    handSide: activeMatch?.handSide || '',
    overlapRatio: Number(activeMatch?.overlapRatio || 0),
    proximityRatio: Number(activeMatch?.proximityRatio || 0),
    point: ballCenter,
    box: activeBallBox,
  }
}
