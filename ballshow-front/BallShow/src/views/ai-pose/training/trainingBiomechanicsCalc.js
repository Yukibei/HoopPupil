/**
 * 训练实时生物力学前端计算。
 *
 * 从 MediaPipe 2D 关键点中快速计算篮球相关的关节角度和投篮力学指标。
 * 与后端 biomechanics_realtime.py 对应的前端版本，确保本地训练路径也能
 * 实时展示生物力学指标。
 *
 * 时间复杂度: O(J)，J 为关键点数量
 * 空间复杂度: O(1)
 */

const MIN_CONFIDENCE = 0.3
const ELBOW_GOOD_MIN = 80
const ELBOW_GOOD_MAX = 110
const KNEE_GOOD_MIN = 140
const KNEE_GOOD_MAX = 170

/**
 * 计算三点角度（b 为顶点），返回度数 [0, 180]。
 * 点重合时返回 0。
 */
function computeAngle(a, b, c) {
  const v1x = a.x - b.x
  const v1y = a.y - b.y
  const v2x = c.x - b.x
  const v2y = c.y - b.y
  const dot = v1x * v2x + v1y * v2y
  const mag1 = Math.sqrt(v1x * v1x + v1y * v1y)
  const mag2 = Math.sqrt(v2x * v2x + v2y * v2y)
  if (mag1 < 1e-8 || mag2 < 1e-8) return 0
  const cosVal = Math.max(-1, Math.min(1, dot / (mag1 * mag2)))
  return Math.acos(cosVal) * (180 / Math.PI)
}

/** 两点距离 */
function dist2d(p1, p2) {
  const dx = p1.x - p2.x
  const dy = p1.y - p2.y
  return Math.sqrt(dx * dx + dy * dy)
}

/** 安全角度计算，缺失时返回 null */
function safeAngle(kpMap, aName, bName, cName) {
  const a = kpMap[aName]
  const b = kpMap[bName]
  const c = kpMap[cName]
  if (!a || !b || !c) return null
  return Math.round(computeAngle(a, b, c) * 10) / 10
}

/**
 * 从 keypoints 数组提取实时生物力学指标。
 *
 * @param {Array<{name: string, x: number, y: number, confidence?: number}>} keypoints
 * @param {string} [shootingSide=''] - 已锁定的出手侧
 * @returns {Object|null} 生物力学指标对象（与后端 to_dict 格式一致），无有效数据时返回 null
 */
export function extractRealtimeBiomechanics(keypoints, shootingSide = '') {
  if (!keypoints || keypoints.length === 0) return null

  // 构建 name -> {x, y} 映射，过滤低置信度
  const kpMap = {}
  for (const kp of keypoints) {
    if (!kp.name) continue
    const conf = kp.confidence != null ? kp.confidence : (kp.visibility != null ? kp.visibility : 1)
    if (conf < MIN_CONFIDENCE) continue
    kpMap[kp.name] = { x: kp.x, y: kp.y }
  }

  const result = {}

  // 关节角度
  const le = safeAngle(kpMap, 'left_shoulder', 'left_elbow', 'left_wrist')
  const re = safeAngle(kpMap, 'right_shoulder', 'right_elbow', 'right_wrist')
  const lk = safeAngle(kpMap, 'left_hip', 'left_knee', 'left_ankle')
  const rk = safeAngle(kpMap, 'right_hip', 'right_knee', 'right_ankle')
  const ls = safeAngle(kpMap, 'left_elbow', 'left_shoulder', 'left_hip')
  const rs = safeAngle(kpMap, 'right_elbow', 'right_shoulder', 'right_hip')

  if (le != null) result.left_elbow_angle = le
  if (re != null) result.right_elbow_angle = re
  if (lk != null) result.left_knee_angle = lk
  if (rk != null) result.right_knee_angle = rk
  if (ls != null) result.left_shoulder_angle = ls
  if (rs != null) result.right_shoulder_angle = rs

  // 出手侧检测
  let side = null
  if (shootingSide === 'left' || shootingSide === 'right') {
    side = shootingSide
  } else {
    const lw = kpMap.left_wrist
    const rw = kpMap.right_wrist
    if (lw && rw) {
      side = lw.y < rw.y ? 'left' : 'right'
    } else if (lw) {
      side = 'left'
    } else if (rw) {
      side = 'right'
    }
  }
  if (side) result.shooting_side = side

  // 出手高度
  if (side) {
    const wrist = kpMap[`${side}_wrist`]
    const nose = kpMap.nose
    const lHip = kpMap.left_hip
    const rHip = kpMap.right_hip
    if (wrist && nose && lHip && rHip) {
      const hipY = (lHip.y + rHip.y) / 2
      const bodyHeight = hipY - nose.y
      if (Math.abs(bodyHeight) > 1e-6) {
        const raw = 1 - (wrist.y - nose.y) / bodyHeight
        result.release_height = Math.round(Math.max(0, Math.min(1, raw)) * 1000) / 1000
      }
    }
  }

  // 手臂伸展度
  if (side) {
    const shoulder = kpMap[`${side}_shoulder`]
    const elbow = kpMap[`${side}_elbow`]
    const wrist = kpMap[`${side}_wrist`]
    if (shoulder && elbow && wrist) {
      const direct = dist2d(shoulder, wrist)
      const segmentSum = dist2d(shoulder, elbow) + dist2d(elbow, wrist)
      if (segmentSum > 1e-6) {
        result.arm_extension = Math.round(Math.max(0, Math.min(1, direct / segmentSum)) * 1000) / 1000
      }
    }
  }

  // 膝盖弯曲深度
  const kneeSide = side || 'right'
  const hip = kpMap[`${kneeSide}_hip`]
  const knee = kpMap[`${kneeSide}_knee`]
  const ankle = kpMap[`${kneeSide}_ankle`]
  if (hip && knee && ankle) {
    const angle = computeAngle(hip, knee, ankle)
    result.knee_bend_depth = Math.round(Math.max(0, Math.min(1, 1 - angle / 180)) * 1000) / 1000
  }

  // 躯干前倾角
  const lSh = kpMap.left_shoulder
  const rSh = kpMap.right_shoulder
  const lHip = kpMap.left_hip
  const rHip = kpMap.right_hip
  if (lSh && rSh && lHip && rHip) {
    const shX = (lSh.x + rSh.x) / 2
    const shY = (lSh.y + rSh.y) / 2
    const hipX = (lHip.x + rHip.x) / 2
    const hipY = (lHip.y + rHip.y) / 2
    const dx = shX - hipX
    const dy = shY - hipY
    const trunkLen = Math.sqrt(dx * dx + dy * dy)
    if (trunkLen > 1e-6) {
      const cosVal = Math.max(-1, Math.min(1, Math.abs(dy) / trunkLen))
      result.trunk_lean = Math.round(Math.acos(cosVal) * (180 / Math.PI) * 10) / 10
    }
  }

  // 标准对比
  if (side) {
    const elbowAngle = side === 'right' ? re : le
    if (elbowAngle != null) {
      if (elbowAngle < ELBOW_GOOD_MIN) result.elbow_status = 'too_narrow'
      else if (elbowAngle > ELBOW_GOOD_MAX) result.elbow_status = 'too_wide'
      else result.elbow_status = 'good'
    }
  }

  const kneeAngle = kneeSide === 'right' ? rk : lk
  if (kneeAngle != null) {
    if (kneeAngle < KNEE_GOOD_MIN) result.knee_status = 'too_deep'
    else if (kneeAngle > KNEE_GOOD_MAX) result.knee_status = 'too_straight'
    else result.knee_status = 'good'
  }

  // 至少有一个角度值才返回
  return Object.keys(result).length > 0 ? result : null
}
