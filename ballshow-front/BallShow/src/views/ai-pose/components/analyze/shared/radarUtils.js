/**
 * 雷达图对比组件 - 评分计算工具
 * 从 keypoints 计算 6 个维度评分，并提供每种动作的标准参考值
 */

// 关键点索引映射（COCO 17-keypoint 格式）
const KP = {
  NOSE: 0,
  L_EYE: 1, R_EYE: 2,
  L_EAR: 3, R_EAR: 4,
  L_SHOULDER: 5, R_SHOULDER: 6,
  L_ELBOW: 7, R_ELBOW: 8,
  L_WRIST: 9, R_WRIST: 10,
  L_HIP: 11, R_HIP: 12,
  L_KNEE: 13, R_KNEE: 14,
  L_ANKLE: 15, R_ANKLE: 16
}

/** a-b-c 三点角度(度)，b 是顶点 */
function angleBetween(a, b, c) {
  const v1 = { x: a.x - b.x, y: a.y - b.y }
  const v2 = { x: c.x - b.x, y: c.y - b.y }
  const dot = v1.x * v2.x + v1.y * v2.y
  const mag1 = Math.sqrt(v1.x ** 2 + v1.y ** 2)
  const mag2 = Math.sqrt(v2.x ** 2 + v2.y ** 2)
  if (mag1 < 1e-8 || mag2 < 1e-8) return 0
  const cos = Math.max(-1, Math.min(1, dot / (mag1 * mag2)))
  return Math.acos(cos) * (180 / Math.PI)
}

/** 两点中点 */
function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

/** 将值映射到 0-100 分：越接近 ideal 得分越高，tolerance 控制容差 */
function scoreFromIdeal(value, ideal, tolerance) {
  const diff = Math.abs(value - ideal)
  return Math.max(0, Math.round(100 * Math.max(0, 1 - diff / tolerance)))
}

/**
 * 从 keypoints 数组中提取 6 个维度的原始值
 * @param {Array} keypoints - [{name, x, y, confidence}, ...]
 * @returns {Object} 6 个维度的原始计算值
 */
export function extractRawDimensions(keypoints) {
  if (!keypoints || keypoints.length < 17) {
    return { elbowAngle: 90, kneeAngle: 150, armSpread: 0.3, centerHeight: 0.5, trunkTilt: 0, symmetry: 0 }
  }

  const kp = keypoints

  // 1. 肘部角度：取左右肘角平均
  const leftElbow = angleBetween(kp[KP.L_SHOULDER], kp[KP.L_ELBOW], kp[KP.L_WRIST])
  const rightElbow = angleBetween(kp[KP.R_SHOULDER], kp[KP.R_ELBOW], kp[KP.R_WRIST])
  const elbowAngle = (leftElbow + rightElbow) / 2

  // 2. 膝部角度：取左右膝角平均
  const leftKnee = angleBetween(kp[KP.L_HIP], kp[KP.L_KNEE], kp[KP.L_ANKLE])
  const rightKnee = angleBetween(kp[KP.R_HIP], kp[KP.R_KNEE], kp[KP.R_ANKLE])
  const kneeAngle = (leftKnee + rightKnee) / 2

  // 3. 手臂伸展度：左右手腕 x 差（归一化到 0-1）
  const armSpread = Math.abs(kp[KP.L_WRIST].x - kp[KP.R_WRIST].x)

  // 4. 重心高度：hip 中点 y（归一化，y 小 = 重心高）
  const hipMid = midpoint(kp[KP.L_HIP], kp[KP.R_HIP])
  const centerHeight = hipMid.y

  // 5. 躯干倾斜：shoulder 中点和 hip 中点的 x 偏移
  const shoulderMid = midpoint(kp[KP.L_SHOULDER], kp[KP.R_SHOULDER])
  const trunkTilt = Math.abs(shoulderMid.x - hipMid.x)

  // 6. 身体对称性：左右对称关键点对的 y 差异之和
  const pairs = [
    [KP.L_SHOULDER, KP.R_SHOULDER],
    [KP.L_ELBOW, KP.R_ELBOW],
    [KP.L_WRIST, KP.R_WRIST],
    [KP.L_HIP, KP.R_HIP],
    [KP.L_KNEE, KP.R_KNEE],
    [KP.L_ANKLE, KP.R_ANKLE]
  ]
  const symmetry = pairs.reduce((sum, [l, r]) => sum + Math.abs(kp[l].y - kp[r].y), 0)

  return { elbowAngle, kneeAngle, armSpread, centerHeight, trunkTilt, symmetry }
}

// 各维度标签（中文）
export const DIMENSION_LABELS = ['肘部角度', '膝部角度', '手臂伸展', '重心高度', '躯干稳定', '身体对称']

/**
 * 每种动作类型对应的理想原始值和容差
 * { ideal: 理想原始值, tolerance: 容差范围 }
 */
const ACTION_PROFILES = {
  shoot: {
    elbowAngle:   { ideal: 90,   tolerance: 40 },
    kneeAngle:    { ideal: 155,  tolerance: 35 },
    armSpread:    { ideal: 0.25, tolerance: 0.3 },
    centerHeight: { ideal: 0.45, tolerance: 0.25 },
    trunkTilt:    { ideal: 0.02, tolerance: 0.15 },
    symmetry:     { ideal: 0,    tolerance: 0.5 }
  },
  dribble: {
    elbowAngle:   { ideal: 110,  tolerance: 45 },
    kneeAngle:    { ideal: 130,  tolerance: 35 },
    armSpread:    { ideal: 0.2,  tolerance: 0.3 },
    centerHeight: { ideal: 0.55, tolerance: 0.2 },
    trunkTilt:    { ideal: 0.05, tolerance: 0.15 },
    symmetry:     { ideal: 0,    tolerance: 0.6 }
  },
  pass: {
    elbowAngle:   { ideal: 100,  tolerance: 40 },
    kneeAngle:    { ideal: 150,  tolerance: 30 },
    armSpread:    { ideal: 0.35, tolerance: 0.3 },
    centerHeight: { ideal: 0.45, tolerance: 0.25 },
    trunkTilt:    { ideal: 0.03, tolerance: 0.15 },
    symmetry:     { ideal: 0,    tolerance: 0.5 }
  },
  defend: {
    elbowAngle:   { ideal: 120,  tolerance: 50 },
    kneeAngle:    { ideal: 125,  tolerance: 30 },
    armSpread:    { ideal: 0.5,  tolerance: 0.3 },
    centerHeight: { ideal: 0.55, tolerance: 0.2 },
    trunkTilt:    { ideal: 0.02, tolerance: 0.12 },
    symmetry:     { ideal: 0,    tolerance: 0.4 }
  },
  layup: {
    elbowAngle:   { ideal: 95,   tolerance: 40 },
    kneeAngle:    { ideal: 140,  tolerance: 35 },
    armSpread:    { ideal: 0.3,  tolerance: 0.3 },
    centerHeight: { ideal: 0.4,  tolerance: 0.25 },
    trunkTilt:    { ideal: 0.06, tolerance: 0.15 },
    symmetry:     { ideal: 0,    tolerance: 0.6 }
  },
  dunk: {
    elbowAngle:   { ideal: 160,  tolerance: 40 },
    kneeAngle:    { ideal: 155,  tolerance: 35 },
    armSpread:    { ideal: 0.4,  tolerance: 0.3 },
    centerHeight: { ideal: 0.35, tolerance: 0.25 },
    trunkTilt:    { ideal: 0.04, tolerance: 0.15 },
    symmetry:     { ideal: 0,    tolerance: 0.6 }
  }
}

// 每种动作类型对应的"标准球星"名字和标准雷达评分
const STANDARD_REFS = {
  shoot:  { name: '库里',     scores: [95, 85, 75, 82, 90, 88] },
  dribble:{ name: '欧文',     scores: [78, 92, 70, 90, 85, 82] },
  pass:   { name: '保罗',     scores: [80, 80, 88, 78, 88, 90] },
  defend: { name: '伦纳德',   scores: [75, 90, 92, 88, 85, 95] },
  layup:  { name: '罗斯',     scores: [82, 88, 78, 85, 80, 80] },
  dunk:   { name: '詹姆斯',   scores: [88, 90, 85, 92, 82, 78] }
}

/**
 * 将 6 个原始维度值转为 0-100 的评分数组
 */
export function computeScores(rawDims, actionType) {
  const profile = ACTION_PROFILES[actionType] || ACTION_PROFILES.shoot
  const keys = ['elbowAngle', 'kneeAngle', 'armSpread', 'centerHeight', 'trunkTilt', 'symmetry']
  return keys.map(k => scoreFromIdeal(rawDims[k], profile[k].ideal, profile[k].tolerance))
}

/**
 * 获取标准参考数据
 * @returns {{ name: string, scores: number[] }}
 */
export function getStandardRef(actionType) {
  return STANDARD_REFS[actionType] || STANDARD_REFS.shoot
}

/**
 * 生成综合评语
 * @param {number[]} userScores - 用户 6 维评分
 * @param {string} actionType - 动作类型
 * @param {number} overallScore - 总评分
 * @returns {string} 综合评语
 */
export function generateComment(userScores, actionType, overallScore) {
  const ref = getStandardRef(actionType)
  // 计算相似度：100 - 平均差值
  const avgDiff = userScores.reduce((s, v, i) => s + Math.abs(v - ref.scores[i]), 0) / 6
  const similarity = Math.max(0, Math.min(100, Math.round(100 - avgDiff)))

  // 找到最弱的维度
  const minIdx = userScores.indexOf(Math.min(...userScores))
  const weakDim = DIMENSION_LABELS[minIdx]

  const actionNames = {
    shoot: '投篮', dribble: '运球', pass: '传球',
    defend: '防守', layup: '上篮', dunk: '扣篮'
  }
  const actionName = actionNames[actionType] || '动作'

  if (overallScore >= 85) {
    return `您的${actionName}姿势与${ref.name}相似度 ${similarity}%，整体表现出色！`
  } else if (overallScore >= 60) {
    return `您的${actionName}姿势与${ref.name}相似度 ${similarity}%，${weakDim}维度仍有提升空间。`
  }
  return `您的${actionName}姿势与${ref.name}相似度 ${similarity}%，建议重点改善「${weakDim}」。`
}
