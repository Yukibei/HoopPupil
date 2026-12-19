const JOINT_GROUPS = [
  { jointName: 'right_elbow', label: '肘部角度', side: 'right', points: ['right_shoulder', 'right_elbow', 'right_wrist'] },
  { jointName: 'left_elbow', label: '辅臂肘角', side: 'left', points: ['left_shoulder', 'left_elbow', 'left_wrist'] },
  { jointName: 'right_shoulder', label: '肩部打开', side: 'right', points: ['right_elbow', 'right_shoulder', 'right_hip'] },
  { jointName: 'right_knee', label: '膝部蓄力', side: 'right', points: ['right_hip', 'right_knee', 'right_ankle'] },
  { jointName: 'left_knee', label: '支撑膝角', side: 'left', points: ['left_hip', 'left_knee', 'left_ankle'] },
  { jointName: 'right_hip', label: '髋部链路', side: 'right', points: ['right_shoulder', 'right_hip', 'right_knee'] }
]

const DYNAMICS_JOINTS = ['right_elbow', 'right_shoulder', 'right_knee']
const TRACKED_MOTION_JOINTS = ['right_wrist', 'left_wrist', 'right_ankle', 'left_ankle', 'nose']

function toNumber(value, fallback = 0) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : fallback
}

function pickFirst(source, keys, fallback = undefined) {
  for (const key of keys) {
    const value = source?.[key]
    if (value !== undefined && value !== null) return value
  }
  return fallback
}

function normalizePoint(point = {}) {
  return {
    name: String(point?.name || point?.jointName || point?.joint || '').trim(),
    x: toNumber(point?.x),
    y: toNumber(point?.y),
    z: toNumber(point?.z),
    confidence: Math.max(0, Math.min(1, toNumber(point?.confidence ?? point?.score ?? 1, 1)))
  }
}

function normalizePointList(raw) {
  if (!Array.isArray(raw)) return []
  return raw.map((point) => normalizePoint(point)).filter((point) => point.name)
}

function average(values = []) {
  const valid = values.filter((value) => Number.isFinite(value))
  if (!valid.length) return 0
  return valid.reduce((sum, value) => sum + value, 0) / valid.length
}

function buildPointMap(points = []) {
  return Object.fromEntries(points.map((point) => [point.name, point]))
}

function computeAngle3d(pointA, pointB, pointC) {
  if (!pointA || !pointB || !pointC) return 0
  const vector1 = [pointA.x - pointB.x, pointA.y - pointB.y, pointA.z - pointB.z]
  const vector2 = [pointC.x - pointB.x, pointC.y - pointB.y, pointC.z - pointB.z]
  const dot = vector1[0] * vector2[0] + vector1[1] * vector2[1] + vector1[2] * vector2[2]
  const magnitude1 = Math.hypot(...vector1)
  const magnitude2 = Math.hypot(...vector2)
  if (!magnitude1 || !magnitude2) return 0
  const cosine = Math.max(-1, Math.min(1, dot / (magnitude1 * magnitude2)))
  return Math.round((Math.acos(cosine) * 180 / Math.PI) * 10) / 10
}

function normalizeJointAngles(raw, fallbackPoints = []) {
  const source = Array.isArray(raw) ? raw : []
  if (source.length) {
    return source.map((item) => ({
      jointName: String(pickFirst(item, ['jointName', 'joint_name', 'joint'], '')).trim(),
      label: String(pickFirst(item, ['label'], '关节角度')).trim(),
      value: Math.round(toNumber(pickFirst(item, ['value', 'angle'], 0)) * 10) / 10,
      side: String(pickFirst(item, ['side'], '') || '').trim()
    })).filter((item) => item.jointName)
  }

  const pointMap = buildPointMap(fallbackPoints)
  return JOINT_GROUPS.map((definition) => {
    const [pointA, pointB, pointC] = definition.points.map((name) => pointMap[name])
    return {
      jointName: definition.jointName,
      label: definition.label,
      value: computeAngle3d(pointA, pointB, pointC),
      side: definition.side
    }
  }).filter((item) => item.value > 0)
}

function normalizeVelocity(raw = {}) {
  return {
    peakVelocityJoint: String(pickFirst(raw, ['peakVelocityJoint', 'peak_velocity_joint'], '') || ''),
    peakVelocityValue: Math.round(toNumber(pickFirst(raw, ['peakVelocityValue', 'peak_velocity_value'], 0)) * 100) / 100,
    peakAccelerationJoint: String(pickFirst(raw, ['peakAccelerationJoint', 'peak_acceleration_joint'], '') || ''),
    peakAccelerationValue: Math.round(toNumber(pickFirst(raw, ['peakAccelerationValue', 'peak_acceleration_value'], 0)) * 100) / 100
  }
}

function normalizeDynamics(raw = {}) {
  const jointAngles = pickFirst(raw, ['jointAngles', 'joint_angles'], {}) || {}
  const normalizedJointAngles = Object.fromEntries(
    Object.entries(jointAngles).map(([jointName, values]) => [
      jointName,
      Array.isArray(values) ? values.map((value) => Math.round(toNumber(value) * 10) / 10) : []
    ])
  )

  return {
    timestamps: Array.isArray(raw?.timestamps) ? raw.timestamps.map((value) => Math.round(toNumber(value) * 100) / 100) : [],
    jointAngles: normalizedJointAngles
  }
}

function normalizeInsights(raw = [], fallback = {}) {
  if (Array.isArray(raw) && raw.length) {
    return raw.map((item) => ({
      tone: String(item?.tone || 'info'),
      title: String(item?.title || '动作提示'),
      detail: String(item?.detail || '')
    }))
  }

  const insights = []
  if (!fallback.hasDepth) {
    insights.push({ tone: 'warning', title: '深度信息缺失', detail: '当前 3D 骨架由 2D 结果投影补齐，建议上传更清晰的正侧视素材。' })
  }
  if (fallback.leadingAngle > 0) {
    const tone = fallback.leadingAngle >= 115 && fallback.leadingAngle <= 155 ? 'success' : 'info'
    insights.push({ tone, title: '出手肘链路', detail: `主肘角当前约 ${fallback.leadingAngle.toFixed(1)}°，可继续围绕肘肩对位做稳定训练。` })
  }
  if (fallback.peakVelocityValue > 0) {
    insights.push({ tone: 'info', title: '动力峰值', detail: `${fallback.peakVelocityJoint || '主发力点'} 的峰值速度 ${fallback.peakVelocityValue.toFixed(2)}。` })
  }
  return insights.slice(0, 3)
}

function estimateFps(timestamps = []) {
  if (!Array.isArray(timestamps) || timestamps.length < 2) return 12
  const gaps = []
  for (let index = 1; index < timestamps.length; index += 1) {
    const delta = toNumber(timestamps[index]) - toNumber(timestamps[index - 1])
    if (delta > 0) gaps.push(delta)
  }
  const avgGap = average(gaps)
  return avgGap > 0 ? 1 / avgGap : 12
}

function buildSequenceVelocity(frames = [], fps = 12) {
  const velocityMap = Object.fromEntries(TRACKED_MOTION_JOINTS.map((joint) => [joint, []]))
  const pointMaps = frames.map((frame) => buildPointMap(frame))

  for (let index = 1; index < pointMaps.length; index += 1) {
    TRACKED_MOTION_JOINTS.forEach((joint) => {
      const prev = pointMaps[index - 1][joint]
      const current = pointMaps[index][joint]
      if (!prev || !current) {
        velocityMap[joint].push(0)
        return
      }
      const distance = Math.hypot(current.x - prev.x, current.y - prev.y, current.z - prev.z)
      velocityMap[joint].push(distance * fps)
    })
  }

  let peakVelocityJoint = ''
  let peakVelocityValue = 0
  let peakAccelerationJoint = ''
  let peakAccelerationValue = 0

  Object.entries(velocityMap).forEach(([joint, values]) => {
    const maxVelocity = Math.max(0, ...values)
    if (maxVelocity > peakVelocityValue) {
      peakVelocityJoint = joint
      peakVelocityValue = maxVelocity
    }
    for (let index = 1; index < values.length; index += 1) {
      const acceleration = Math.abs(values[index] - values[index - 1]) * fps
      if (acceleration > peakAccelerationValue) {
        peakAccelerationJoint = joint
        peakAccelerationValue = acceleration
      }
    }
  })

  return normalizeVelocity({
    peak_velocity_joint: peakVelocityJoint,
    peak_velocity_value: peakVelocityValue,
    peak_acceleration_joint: peakAccelerationJoint,
    peak_acceleration_value: peakAccelerationValue
  })
}

function buildDynamicsFromFrames(frames = [], timestamps = []) {
  return normalizeDynamics({
    timestamps,
    joint_angles: Object.fromEntries(
      DYNAMICS_JOINTS.map((jointName) => [
        jointName,
        frames.map((frame) => {
          const jointAngles = normalizeJointAngles([], frame)
          return jointAngles.find((item) => item.jointName === jointName)?.value || 0
        })
      ])
    )
  })
}

export function normalizeBiomechanicsPayload(raw = null) {
  if (!raw || typeof raw !== 'object') return null
  const keypoints3d = normalizePointList(pickFirst(raw, ['keypoints3d', 'keypoints_3d'], []))
  const jointAngles = normalizeJointAngles(pickFirst(raw, ['jointAngles', 'joint_angles'], []), keypoints3d)
  const velocity = normalizeVelocity(pickFirst(raw, ['velocity'], {}))
  const dynamics = normalizeDynamics(pickFirst(raw, ['dynamics'], {}))
  const hasDepth = Boolean(pickFirst(raw, ['hasDepth', 'has_depth'], keypoints3d.some((point) => Math.abs(point.z) > 0.0001)))

  return {
    mode: String(pickFirst(raw, ['mode'], 'single_frame')),
    hasDepth,
    keypoints3d,
    jointAngles,
    velocity,
    dynamics,
    insights: normalizeInsights(pickFirst(raw, ['insights'], []), {
      hasDepth,
      leadingAngle: jointAngles[0]?.value || 0,
      peakVelocityJoint: velocity.peakVelocityJoint,
      peakVelocityValue: velocity.peakVelocityValue
    })
  }
}

export function buildSingleFrameBiomechanicsPayload(rawKeypoints3d = []) {
  const keypoints3d = normalizePointList(rawKeypoints3d)
  if (!keypoints3d.length) return null
  const jointAngles = normalizeJointAngles([], keypoints3d)
  const hasDepth = keypoints3d.some((point) => Math.abs(point.z) > 0.0001)

  return {
    mode: 'single_frame',
    hasDepth,
    keypoints3d,
    jointAngles,
    velocity: normalizeVelocity({}),
    dynamics: normalizeDynamics({ timestamps: [0], joint_angles: {} }),
    insights: normalizeInsights([], {
      hasDepth,
      leadingAngle: jointAngles[0]?.value || 0,
      peakVelocityJoint: '',
      peakVelocityValue: 0
    })
  }
}

export function buildSequenceBiomechanicsPayload(frames = [], selectedIndex = 0) {
  const normalizedFrames = (Array.isArray(frames) ? frames : [])
    .map((frame, index) => ({
      keypoints3d: normalizePointList(pickFirst(frame, ['keypoints3d', 'keypoints_3d'], [])),
      timestampSec: toNumber(pickFirst(frame, ['timestampSec', 'timestamp_sec'], index * 0.08), index * 0.08)
    }))
    .filter((frame) => frame.keypoints3d.length)

  if (!normalizedFrames.length) return null

  const boundedIndex = Math.max(0, Math.min(normalizedFrames.length - 1, toNumber(selectedIndex, 0)))
  const selectedFrame = normalizedFrames[boundedIndex]
  const timestamps = normalizedFrames.map((frame) => frame.timestampSec)
  const fps = estimateFps(timestamps)
  const velocity = buildSequenceVelocity(normalizedFrames.map((frame) => frame.keypoints3d), fps)
  const dynamics = buildDynamicsFromFrames(normalizedFrames.map((frame) => frame.keypoints3d), timestamps)
  const jointAngles = normalizeJointAngles([], selectedFrame.keypoints3d)
  const hasDepth = normalizedFrames.some((frame) => frame.keypoints3d.some((point) => Math.abs(point.z) > 0.0001))

  return {
    mode: 'sequence',
    hasDepth,
    keypoints3d: selectedFrame.keypoints3d,
    jointAngles,
    velocity,
    dynamics,
    insights: normalizeInsights([], {
      hasDepth,
      leadingAngle: jointAngles[0]?.value || 0,
      peakVelocityJoint: velocity.peakVelocityJoint,
      peakVelocityValue: velocity.peakVelocityValue
    })
  }
}
