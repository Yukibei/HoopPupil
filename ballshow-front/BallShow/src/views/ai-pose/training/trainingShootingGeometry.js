import { buildPoseMetrics } from './trainingDribbleGeometry.js'

const SHOOTING_LANES = {
  right: [
    { x: 0.34, y: 0.64 },
    { x: 0.4, y: 0.42 },
    { x: 0.46, y: 0.22 },
  ],
  left: [
    { x: 0.66, y: 0.64 },
    { x: 0.6, y: 0.42 },
    { x: 0.54, y: 0.22 },
  ],
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function distance(a, b) {
  if (!a || !b) {
    return 0
  }
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function resolveShootingSide(metrics, lockedSide = '') {
  if (lockedSide && metrics[`${lockedSide}Wrist`]) {
    return lockedSide
  }

  const leftLift = metrics.leftWrist && metrics.leftShoulder
    ? metrics.leftShoulder.y - metrics.leftWrist.y
    : Number.NEGATIVE_INFINITY
  const rightLift = metrics.rightWrist && metrics.rightShoulder
    ? metrics.rightShoulder.y - metrics.rightWrist.y
    : Number.NEGATIVE_INFINITY

  if (Number.isFinite(leftLift) && Number.isFinite(rightLift)) {
    if (Math.abs(leftLift - rightLift) > metrics.torsoHeight * 0.06) {
      return rightLift > leftLift ? 'right' : 'left'
    }

    const leftReach = Math.abs((metrics.leftWrist?.x ?? 0) - (metrics.leftShoulder?.x ?? 0))
    const rightReach = Math.abs((metrics.rightWrist?.x ?? 0) - (metrics.rightShoulder?.x ?? 0))
    return rightReach >= leftReach ? 'right' : 'left'
  }

  if (metrics.rightWrist) {
    return 'right'
  }
  if (metrics.leftWrist) {
    return 'left'
  }
  return lockedSide || 'right'
}

function getSideKeypoints(metrics, side) {
  return side === 'left'
    ? {
      shoulder: metrics.leftShoulder,
      elbow: metrics.leftElbow,
      wrist: metrics.leftWrist,
      supportWrist: metrics.rightWrist,
    }
    : {
      shoulder: metrics.rightShoulder,
      elbow: metrics.rightElbow,
      wrist: metrics.rightWrist,
      supportWrist: metrics.leftWrist,
    }
}

function buildShootingFeedback({ isFollowPose, shotQualityScore, releaseHeightScore }) {
  if (isFollowPose) {
    return shotQualityScore >= 0.82 ? '跟手保持很好，准备衔接下一次出手' : '跟手已到位，再把手型锁稳一点'
  }
  if (releaseHeightScore >= 0.5) {
    return '出手路径已经抬起来，继续把手腕送到最高点'
  }
  if (releaseHeightScore >= 0.2) {
    return '起手姿态已进入窗口，直接抬肘穿过出手窗'
  }
  return '先把投篮手收回起手框，再顺着轨迹完成一次完整出手'
}

export function resolveShootingTargets(metrics, baseRadius, shootingSide = '') {
  const side = resolveShootingSide(metrics, shootingSide)
  const sideKeypoints = getSideKeypoints(metrics, side)
  const { shoulder, wrist } = sideKeypoints
  const sizeScale = clamp((metrics.shoulderWidth / 0.16 + metrics.torsoHeight / 0.3) / 2, 0.9, 1.30)
  const base = Number(clamp(baseRadius * sizeScale, 0.072, 0.112).toFixed(4))
  const fallback = SHOOTING_LANES[side]

  const setupY = shoulder && metrics.hipCenter
    ? clamp((shoulder.y + metrics.hipCenter.y) / 2, 0.35, 0.78)
    : fallback[0].y
  const setupX = wrist && shoulder
    ? clamp(wrist.x, 0.15, 0.85)
    : fallback[0].x
  const releaseY = shoulder
    ? clamp(shoulder.y - metrics.torsoHeight * 0.12, 0.18, 0.55)
    : fallback[1].y
  const releaseX = shoulder
    ? clamp(shoulder.x + (side === 'right' ? metrics.shoulderWidth * 0.15 : -metrics.shoulderWidth * 0.15), 0.15, 0.85)
    : fallback[1].x
  const followY = shoulder
    ? clamp(shoulder.y - metrics.torsoHeight * 0.42, 0.08, 0.38)
    : fallback[2].y
  const followX = shoulder
    ? clamp(shoulder.x + (side === 'right' ? metrics.shoulderWidth * 0.28 : -metrics.shoulderWidth * 0.28), 0.15, 0.85)
    : fallback[2].x

  return [
    { x: setupX, y: setupY, radius: Number((base * 1.1).toFixed(4)) },
    { x: releaseX, y: releaseY, radius: Number((base * 1.05).toFixed(4)) },
    { x: followX, y: followY, radius: base },
  ]
}

export function resolveShootingSignal(keypointMap, lockedSide = '') {
  const metrics = buildPoseMetrics(keypointMap)
  const shootingSide = resolveShootingSide(metrics, lockedSide)
  const sideKeypoints = getSideKeypoints(metrics, shootingSide)
  const { shoulder, elbow, wrist, supportWrist } = sideKeypoints

  if (!shoulder || !wrist) {
    return {
      point: null,
      shootingSide,
      isSetupPose: false,
      isReleasePose: false,
      isFollowPose: false,
      releaseHeightScore: 0,
      armExtensionScore: 0,
      shotQualityScore: 0,
      feedback: '等待投篮手进入识别范围',
    }
  }

  const armChain = Math.max(
    elbow ? distance(shoulder, elbow) + distance(elbow, wrist) : distance(shoulder, wrist),
    1e-6,
  )
  const armExtensionScore = clamp(distance(shoulder, wrist) / armChain, 0, 1)
  const releaseHeightScore = clamp(
    ((shoulder.y + metrics.torsoHeight * 0.18) - wrist.y) / Math.max(metrics.torsoHeight * 0.86, 1e-6),
    0,
    1,
  )
  const supportBalance = supportWrist
    ? clamp(1 - Math.abs(supportWrist.y - wrist.y) / Math.max(metrics.torsoHeight * 0.9, 1e-6), 0, 1)
    : 0.46
  const shotQualityScore = clamp(
    releaseHeightScore * 0.42 + armExtensionScore * 0.38 + supportBalance * 0.2,
    0,
    1,
  )

  const setupFloor = metrics.hipCenter?.y ?? (shoulder.y + metrics.torsoHeight * 0.9)
  const isFollowPose = wrist.y <= shoulder.y - metrics.torsoHeight * 0.04
    && armExtensionScore >= 0.56

  return {
    point: {
      x: wrist.x,
      y: clamp(wrist.y - metrics.torsoHeight * 0.03, 0.08, 0.96),
    },
    shootingSide,
    isFollowPose,
    releaseHeightScore: Number(releaseHeightScore.toFixed(3)),
    armExtensionScore: Number(armExtensionScore.toFixed(3)),
    shotQualityScore: Number(shotQualityScore.toFixed(3)),
    feedback: buildShootingFeedback({ isFollowPose, shotQualityScore, releaseHeightScore }),
  }
}
