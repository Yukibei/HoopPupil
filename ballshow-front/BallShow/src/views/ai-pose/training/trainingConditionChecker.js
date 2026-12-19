/**
 * 训练拍摄条件实时检测
 *
 * 每帧接收 keypoints/frameData 状态，输出一组有优先级的条件警告。
 * 所有阈值均基于 MediaPipe Pose 0-1 归一化坐标。
 *
 * 设计原则：
 *  - 纯函数计算，无副作用
 *  - 不阻塞训练（只给警告文案，不阻止操作）
 *  - 自带防抖逻辑：同一条件连续 N 帧触发才报，避免闪烁
 */

// ── 常量 ────────────────────────────────────────────────────

const SKELETON_VISIBILITY_THRESHOLD = 0.5
const BODY_IN_FRAME_MARGIN = 0.04
const BODY_BOTTOM_MARGIN = 0.06
const CAMERA_SHAKE_THRESHOLD = 0.025
const CAMERA_SHAKE_WINDOW = 10
const HOOP_EXPECTED_TOP_MARGIN = 0.42

const CONDITION_DEBOUNCE_FRAMES = 12
const CONDITION_CLEAR_FRAMES = 6

// ── 骨架完整性检查 ─────────────────────────────────────────

const UPPER_BODY_KEYS = [
  'left_shoulder', 'right_shoulder',
  'left_elbow', 'right_elbow',
  'left_wrist', 'right_wrist',
]

const LOWER_BODY_KEYS = [
  'left_hip', 'right_hip',
  'left_knee', 'right_knee',
  'left_ankle', 'right_ankle',
]

function checkSkeletonCompleteness(keypointMap) {
  const upperVisible = UPPER_BODY_KEYS.filter(
    (key) => keypointMap[key] && Number(keypointMap[key].visibility || 0) >= SKELETON_VISIBILITY_THRESHOLD,
  ).length
  const lowerVisible = LOWER_BODY_KEYS.filter(
    (key) => keypointMap[key] && Number(keypointMap[key].visibility || 0) >= SKELETON_VISIBILITY_THRESHOLD,
  ).length

  if (upperVisible < 3) {
    return { key: 'skeleton_upper', level: 'error', message: '上半身关键点不完整，请确保肩部到手腕完整入镜' }
  }
  if (lowerVisible < 2) {
    return { key: 'skeleton_lower', level: 'warn', message: '下半身部分遮挡，建议露出双腿以提升识别准确度' }
  }
  return null
}

// ── 人体出画检查 ──────────────────────────────────────────

function checkBodyInFrame(keypointMap) {
  const points = [...UPPER_BODY_KEYS, ...LOWER_BODY_KEYS]
    .map((key) => keypointMap[key])
    .filter((p) => p && Number(p.visibility || 0) >= SKELETON_VISIBILITY_THRESHOLD)

  if (points.length < 4) {
    return null
  }

  const xs = points.map((p) => Number(p.x || 0))
  const ys = points.map((p) => Number(p.y || 0))
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)

  if (minX < BODY_IN_FRAME_MARGIN || maxX > 1 - BODY_IN_FRAME_MARGIN) {
    return { key: 'body_side', level: 'warn', message: '身体接近画面边缘，请稍微后退或调整摄像头位置' }
  }
  if (maxY > 1 - BODY_BOTTOM_MARGIN) {
    return { key: 'body_bottom', level: 'warn', message: '脚部被截断，建议让双脚完整入镜' }
  }
  if (minY < BODY_IN_FRAME_MARGIN) {
    return { key: 'body_top', level: 'info', message: '头部接近画面顶部，建议稍微降低摄像头' }
  }
  return null
}

// ── 画面晃动检查 ──────────────────────────────────────────

function checkCameraShake(shakeHistory) {
  if (shakeHistory.length < CAMERA_SHAKE_WINDOW) {
    return null
  }
  const recent = shakeHistory.slice(-CAMERA_SHAKE_WINDOW)
  const avg = recent.reduce((sum, v) => sum + v, 0) / recent.length
  if (avg > CAMERA_SHAKE_THRESHOLD) {
    return { key: 'camera_shake', level: 'warn', message: '画面晃动较大，建议固定摄像头以提高识别稳定性' }
  }
  return null
}

// ── 篮筐入镜检查（仅投篮模式） ─────────────────────────────

function checkHoopVisibility(hoopPosition, mode) {
  if (mode !== 'spot_shooting' && mode !== 'free_throw') {
    return null
  }
  if (!hoopPosition || hoopPosition.source === 'pose_scale_fallback' || hoopPosition.source === 'fallback_target') {
    return { key: 'hoop_missing', level: 'error', message: '未检测到篮筐，请确保篮筐完整出现在画面中' }
  }
  const hoopTop = Number(hoopPosition.y || 0)
  if (hoopTop > HOOP_EXPECTED_TOP_MARGIN) {
    return { key: 'hoop_low', level: 'warn', message: '篮筐位置偏低，建议稍微抬高摄像头角度' }
  }
  return null
}

// ── 光线检查（通过关键点置信度间接判断） ─────────────────────

function checkLighting(keypointMap) {
  const allPoints = [...UPPER_BODY_KEYS, ...LOWER_BODY_KEYS, 'nose', 'left_eye', 'right_eye']
    .map((key) => keypointMap[key])
    .filter(Boolean)

  if (allPoints.length < 6) {
    return null
  }

  const avgVisibility = allPoints.reduce((sum, p) => sum + Number(p.visibility || 0), 0) / allPoints.length
  if (avgVisibility < 0.4) {
    return { key: 'low_light', level: 'warn', message: '识别置信度偏低，可能光线不足或有遮挡' }
  }
  return null
}

// ── 状态机：带防抖的条件警告管理 ──────────────────────────

export function createConditionChecker() {
  const counters = {}
  const activeWarnings = {}
  const shakeHistory = []
  let prevNosePos = null

  function computeShake(keypointMap) {
    const nose = keypointMap?.nose
    if (!nose || Number(nose.visibility || 0) < 0.5) {
      prevNosePos = null
      return
    }
    if (prevNosePos) {
      const dx = Number(nose.x || 0) - prevNosePos.x
      const dy = Number(nose.y || 0) - prevNosePos.y
      shakeHistory.push(Math.hypot(dx, dy))
      if (shakeHistory.length > 30) {
        shakeHistory.shift()
      }
    }
    prevNosePos = { x: Number(nose.x || 0), y: Number(nose.y || 0) }
  }

  function update(keypointMap, { mode, hoopPosition } = {}) {
    computeShake(keypointMap)

    const checks = [
      checkSkeletonCompleteness(keypointMap),
      checkBodyInFrame(keypointMap),
      checkCameraShake(shakeHistory),
      checkHoopVisibility(hoopPosition, mode),
      checkLighting(keypointMap),
    ].filter(Boolean)

    const currentKeys = new Set(checks.map((c) => c.key))

    for (const check of checks) {
      counters[check.key] = (counters[check.key] || 0) + 1
      if (counters[check.key] >= CONDITION_DEBOUNCE_FRAMES) {
        activeWarnings[check.key] = check
      }
    }

    for (const key of Object.keys(counters)) {
      if (!currentKeys.has(key)) {
        // 每帧按 CONDITION_DEBOUNCE_FRAMES / CONDITION_CLEAR_FRAMES 比率递减
        // 确保条件消失后在 CONDITION_CLEAR_FRAMES 帧内清除
        const decayStep = Math.max(1, Math.ceil(CONDITION_DEBOUNCE_FRAMES / CONDITION_CLEAR_FRAMES))
        counters[key] = Math.max(0, (counters[key] || 0) - decayStep)
        if (counters[key] <= 0) {
          delete activeWarnings[key]
          delete counters[key]
        }
      }
    }

    return getWarnings()
  }

  function getWarnings() {
    const warnings = Object.values(activeWarnings)
    warnings.sort((a, b) => {
      const levels = { error: 0, warn: 1, info: 2 }
      return (levels[a.level] ?? 9) - (levels[b.level] ?? 9)
    })
    return warnings
  }

  function reset() {
    Object.keys(counters).forEach((key) => delete counters[key])
    Object.keys(activeWarnings).forEach((key) => delete activeWarnings[key])
    shakeHistory.length = 0
    prevNosePos = null
  }

  return { update, getWarnings, reset }
}

// ── 投篮模式拍摄条件提示（静态，用于配置面板） ────────────────

export const SHOT_MODE_TIPS = [
  { icon: 'target', text: '篮筐必须完整出现在画面中' },
  { icon: 'person', text: '尽量让全身（头到脚）入镜' },
  { icon: 'stable', text: '固定摄像头，避免手持晃动' },
  { icon: 'light', text: '保持光线稳定，避免强逆光' },
]

export const GENERAL_MODE_TIPS = [
  { icon: 'person', text: '站在摄像头正前方，露出上半身和双臂' },
  { icon: 'stable', text: '固定摄像头，保持画面稳定' },
  { icon: 'light', text: '确保光线充足，避免背光' },
]
