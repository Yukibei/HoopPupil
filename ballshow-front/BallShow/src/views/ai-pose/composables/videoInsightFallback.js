import { computeScores, extractRawDimensions } from '@/views/ai-pose/components/analyze/shared/radarUtils'

const COCO_NAMES = [
  'nose', 'left_eye', 'right_eye', 'left_ear', 'right_ear',
  'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
  'left_wrist', 'right_wrist', 'left_hip', 'right_hip',
  'left_knee', 'right_knee', 'left_ankle', 'right_ankle'
]

const ACTION_NAMES = {
  shoot: '投篮',
  dribble: '运球',
  pass: '传球',
  defend: '防守',
  layup: '上篮',
  dunk: '扣篮'
}

const METRIC_CONFIG = [
  {
    key: 'elbowAngle',
    name: 'elbow_angle',
    label: '肘部角度',
    reference: '建议 80° - 110°',
    joint: '肘部',
    category: 'form',
    title: '出手肘部折叠仍需更稳定',
    correction: '让肘部更贴近身体中轴，减少向外翻带来的偏移。',
    drill: '镜前单手托球定型 3 组，每组 12 次。',
    format: (value) => `${Number(value || 0).toFixed(1)}°`
  },
  {
    key: 'kneeAngle',
    name: 'knee_angle',
    label: '膝部角度',
    reference: '建议 120° - 155°',
    joint: '膝部',
    category: 'power',
    title: '下肢蓄力深度还不够稳定',
    correction: '屈膝与起身节奏要连续，避免只依赖上肢发力。',
    drill: '原地蓄力起跳模拟 3 组，每组 10 次。',
    format: (value) => `${Number(value || 0).toFixed(1)}°`
  },
  {
    key: 'armSpread',
    name: 'arm_spread',
    label: '手臂伸展',
    reference: '建议 0.20 - 0.38',
    joint: '手臂',
    category: 'form',
    title: '手臂展开宽度偏大',
    correction: '持球侧更集中，非持球侧只负责稳定，避免过度外张。',
    drill: '定点持球抬臂停顿 2 秒，重复 15 次。',
    format: (value) => Number(value || 0).toFixed(2)
  },
  {
    key: 'centerHeight',
    name: 'center_height',
    label: '重心高度',
    reference: '建议 0.40 - 0.58',
    joint: '重心',
    category: 'balance',
    title: '重心控制仍不够稳定',
    correction: '下沉和起身保持在同一条发力链路中，避免忽高忽低。',
    drill: '投篮前静态持球下沉停顿 3 组，每组 8 次。',
    format: (value) => Number(value || 0).toFixed(2)
  },
  {
    key: 'trunkTilt',
    name: 'trunk_tilt',
    label: '躯干稳定',
    reference: '建议 < 0.06',
    joint: '躯干',
    category: 'balance',
    title: '躯干中线存在偏移',
    correction: '保持肩髋中线更垂直，减少出手瞬间左右晃动。',
    drill: '靠墙定点起手训练 2 组，每组 10 次。',
    format: (value) => Number(value || 0).toFixed(3)
  },
  {
    key: 'symmetry',
    name: 'symmetry',
    label: '身体对称',
    reference: '建议 < 0.18',
    joint: '身体',
    category: 'safety',
    title: '身体两侧发力不够对称',
    correction: '支撑侧与发力侧配合要更均衡，减少单侧代偿。',
    drill: '双侧无球起手对称练习 3 组，每组 12 次。',
    format: (value) => Number(value || 0).toFixed(3)
  }
]

function toNumber(value, fallback = 0) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : fallback
}

function average(values = []) {
  const valid = values.filter((value) => Number.isFinite(value))
  if (!valid.length) return 0
  return valid.reduce((sum, value) => sum + value, 0) / valid.length
}

function resolveOrderedKeypoints(keypoints = []) {
  if (!Array.isArray(keypoints) || keypoints.length < 12) return null
  const keypointMap = keypoints.reduce((accumulator, point, index) => {
    const name = String(point?.name || point?.jointName || point?.joint || COCO_NAMES[index] || '').trim()
    if (name) accumulator[name] = point
    return accumulator
  }, {})
  const ordered = COCO_NAMES.map((name, index) => keypointMap[name] || keypoints[index] || null)
  return ordered.every(Boolean) ? ordered : null
}

function scoreToLevel(score) {
  if (score >= 85) return '优秀'
  if (score >= 70) return '良好'
  if (score >= 55) return '一般'
  return '需改进'
}

function scoreToSeverity(score) {
  if (score >= 85) return 'good'
  if (score >= 70) return 'info'
  if (score >= 55) return 'warning'
  return 'critical'
}

function scoreToGrade(score) {
  if (score >= 92) return 'S'
  if (score >= 82) return 'A'
  if (score >= 70) return 'B'
  if (score >= 58) return 'C'
  return 'D'
}

function buildMetricsFromScores(rawDimensions, scores) {
  return METRIC_CONFIG.map((config, index) => ({
    name: config.name,
    label: config.label,
    value: rawDimensions[config.key],
    score: scores[index],
    level: scoreToLevel(scores[index]),
    reference: config.reference,
    suggestion: config.correction
  }))
}

export function buildVideoPostureMetricsFallback(keypoints, actionType) {
  const ordered = resolveOrderedKeypoints(keypoints)
  if (!ordered) return null
  const rawDimensions = extractRawDimensions(ordered)
  const scores = computeScores(rawDimensions, actionType)
  return {
    overall_score: Math.round(average(scores)),
    metrics: buildMetricsFromScores(rawDimensions, scores)
  }
}

export function buildVideoCorrectionFallback(keypoints, actionType) {
  const ordered = resolveOrderedKeypoints(keypoints)
  if (!ordered) return null

  const rawDimensions = extractRawDimensions(ordered)
  const scores = computeScores(rawDimensions, actionType)
  const actionName = ACTION_NAMES[actionType] || '动作'
  const items = METRIC_CONFIG
    .map((config, index) => ({ config, score: scores[index], value: rawDimensions[config.key] }))
    .sort((left, right) => left.score - right.score)
    .slice(0, 3)
    .map(({ config, score, value }) => ({
      rule_id: `video-fallback-${config.name}`,
      joint: config.joint,
      category: config.category,
      severity: scoreToSeverity(score),
      title: config.title,
      current_value: config.format(value),
      ideal_range: config.reference,
      correction: config.correction,
      drill: config.drill
    }))

  const formScore = Math.round(average(scores))
  return {
    overall_grade: scoreToGrade(formScore),
    form_score: formScore,
    summary: `${actionName}视频暂未返回完整纠错链路，当前先根据代表关键帧给出姿态修正建议。`,
    items
  }
}

export function buildVideoSpeedHeatmapFallback(frames = []) {
  const validFrames = frames.filter((frame) => Array.isArray(frame?.keypoints) && frame.keypoints.length)
  if (validFrames.length < 2) return null

  const rows = 16
  const cols = 10
  const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0))
  const trackedJoints = new Set([
    'nose', 'left_shoulder', 'right_shoulder', 'left_hip', 'right_hip',
    'left_wrist', 'right_wrist', 'left_ankle', 'right_ankle'
  ])
  const speeds = []

  for (let index = 1; index < validFrames.length; index += 1) {
    const prevFrame = validFrames[index - 1]
    const currFrame = validFrames[index]
    const prevMap = Object.fromEntries(prevFrame.keypoints.map((point) => [point.name, point]))
    const currMap = Object.fromEntries(currFrame.keypoints.map((point) => [point.name, point]))
    const timeDelta = toNumber(currFrame.timestampSec, index * 0.12) - toNumber(prevFrame.timestampSec, (index - 1) * 0.12)
    const duration = timeDelta > 0 ? timeDelta : 0.12

    trackedJoints.forEach((name) => {
      const prevPoint = prevMap[name]
      const currPoint = currMap[name]
      if (!prevPoint || !currPoint) return

      const dx = toNumber(currPoint.x) - toNumber(prevPoint.x)
      const dy = toNumber(currPoint.y) - toNumber(prevPoint.y)
      const speed = Math.sqrt(dx * dx + dy * dy) / duration
      const col = Math.min(cols - 1, Math.max(0, Math.floor(toNumber(currPoint.x) * cols)))
      const row = Math.min(rows - 1, Math.max(0, Math.floor(toNumber(currPoint.y) * rows)))
      grid[row][col] += speed
      speeds.push(speed)
    })
  }

  const flatGrid = grid.flat()
  const maxValue = Math.max(...flatGrid, 0)
  const normalizedGrid = maxValue > 0
    ? grid.map((row) => row.map((value) => Number((value / maxValue).toFixed(3))))
    : grid.map((row) => row.map(() => 0))

  const midRow = Math.floor(rows / 2)
  const midCol = Math.floor(cols / 2)
  const quadrantTotals = {
    upperLeft: grid.slice(0, midRow).flatMap((row) => row.slice(0, midCol)).reduce((sum, value) => sum + value, 0),
    upperRight: grid.slice(0, midRow).flatMap((row) => row.slice(midCol)).reduce((sum, value) => sum + value, 0),
    lowerLeft: grid.slice(midRow).flatMap((row) => row.slice(0, midCol)).reduce((sum, value) => sum + value, 0),
    lowerRight: grid.slice(midRow).flatMap((row) => row.slice(midCol)).reduce((sum, value) => sum + value, 0)
  }
  const totalQuadrant = Object.values(quadrantTotals).reduce((sum, value) => sum + value, 0)
  const dominant = Object.entries(quadrantTotals).sort((left, right) => right[1] - left[1])[0]?.[0] || 'upperRight'

  let peakRegion = [0, 0]
  let peakValue = -1
  normalizedGrid.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      if (value > peakValue) {
        peakValue = value
        peakRegion = [rowIndex, colIndex]
      }
    })
  })

  const timeline = validFrames.slice(0, 18).map((frame, index) => ({
    frameIndex: toNumber(frame?.frameIndex, index),
    timestampSec: toNumber(frame?.timestampSec, index * 0.12),
    poseEnergy: Number((speeds[index] || average(speeds)).toFixed(4)),
    releaseScore: 0,
    rimScore: 0,
    controlScore: 0,
    dominantQuadrant: peakRegion[0] < midRow
      ? (peakRegion[1] < midCol ? 'upper_left' : 'upper_right')
      : (peakRegion[1] < midCol ? 'lower_left' : 'lower_right'),
    phase: index < 6 ? '蓄力' : index < 12 ? '出手' : '调整',
    ballVisible: false,
    rimVisible: false
  }))

  return {
    layout: 'joint-overview',
    bodyHeatmap: {
      rows,
      cols,
      grid: normalizedGrid,
      peakRegion: peakRegion,
      peakLabel: peakRegion[0] < midRow ? '上肢主导' : '下肢主导'
    },
    quadrantIntensity: {
      upperLeft: totalQuadrant > 0 ? Number((quadrantTotals.upperLeft / totalQuadrant * 100).toFixed(1)) : 25,
      upperRight: totalQuadrant > 0 ? Number((quadrantTotals.upperRight / totalQuadrant * 100).toFixed(1)) : 25,
      lowerLeft: totalQuadrant > 0 ? Number((quadrantTotals.lowerLeft / totalQuadrant * 100).toFixed(1)) : 25,
      lowerRight: totalQuadrant > 0 ? Number((quadrantTotals.lowerRight / totalQuadrant * 100).toFixed(1)) : 25,
      dominant: dominant.replace(/[A-Z]/g, (char) => `_${char.toLowerCase()}`)
    },
    timeline,
    avgSpeed: Number(average(speeds).toFixed(4)),
    maxSpeed: Number(Math.max(...speeds, 0).toFixed(4)),
    totalFrames: validFrames.length,
    note: '当前为姿态轨迹兜底热区，建议结合真实人球筐联判结果复核。'
  }
}
