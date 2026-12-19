/**
 * 投篮训练篮筐校准状态管理
 *
 * 功能：
 *  1. 首次进入投篮训练时触发校准引导流
 *  2. 自动检测篮筐锁定 → 倒计时确认 → 校准成功
 *  3. 校准失败时支持手动微调（拖动/缩放）
 *  4. 校准结果 localStorage 持久化（按设备+方向缓存）
 *
 * 状态机：idle → detecting → confirming → calibrated / manual
 */

const STORAGE_KEY = 'ballshow.hoop-calibration'
const CONFIRM_HOLD_MS = 1500
const DETECT_TIMEOUT_MS = 8000

// ── 持久化 ──────────────────────────────────────────────────

function getDeviceKey() {
  const w = screen.width || 0
  const h = screen.height || 0
  const orientation = w > h ? 'landscape' : 'portrait'
  return `${w}x${h}_${orientation}`
}

function loadCalibration() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    const key = getDeviceKey()
    const entry = data[key]
    if (!entry) return null
    // 24 小时过期
    if (Date.now() - (entry.timestamp || 0) > 24 * 60 * 60 * 1000) return null
    return entry.hoopPosition || null
  } catch {
    return null
  }
}

function saveCalibration(hoopPosition) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const data = raw ? JSON.parse(raw) : {}
    const key = getDeviceKey()
    data[key] = {
      hoopPosition,
      timestamp: Date.now(),
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch { /* storage full */ }
}

export function clearCalibration() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch { /* noop */ }
}

// ── 校准状态机 ───────────────────────────────────────────────

/**
 * @typedef {'idle'|'detecting'|'confirming'|'calibrated'|'manual'|'failed'} CalibrationPhase
 */

/**
 * @typedef {Object} CalibrationState
 * @property {CalibrationPhase} phase
 * @property {Object|null} hoopPosition - 当前检测到或手动设置的篮筐位置
 * @property {number} detectStartedAt - 开始检测的时间戳
 * @property {number} confirmStartedAt - 开始确认的时间戳
 * @property {number} stableFrames - 连续稳定帧数
 * @property {string} message - 当前提示文案
 * @property {boolean} fromCache - 是否来自缓存
 */

export function createCalibrationState() {
  return {
    phase: 'idle',
    hoopPosition: null,
    detectStartedAt: 0,
    confirmStartedAt: 0,
    stableFrames: 0,
    message: '',
    fromCache: false,
  }
}

const PHASE_MESSAGES = {
  idle: '准备校准...',
  detecting: '正在寻找篮筐，请将篮筐完整放在画面中',
  confirming: '已检测到篮筐，保持画面稳定...',
  calibrated: '校准完成',
  manual: '手动调整篮筐位置，确认后开始训练',
  failed: '未检测到篮筐，可手动标记位置',
}

/**
 * 开始校准流程
 * 先检查缓存 → 有缓存直接跳过 → 没缓存进入检测阶段
 */
export function startCalibration(state) {
  const cached = loadCalibration()
  if (cached) {
    state.phase = 'calibrated'
    state.hoopPosition = cached
    state.message = '已恢复上次校准位置'
    state.fromCache = true
    return state
  }

  state.phase = 'detecting'
  state.hoopPosition = null
  state.detectStartedAt = performance.now()
  state.confirmStartedAt = 0
  state.stableFrames = 0
  state.message = PHASE_MESSAGES.detecting
  state.fromCache = false
  return state
}

/**
 * 每帧调用：传入当前检测到的篮筐位置
 * @param {CalibrationState} state
 * @param {Object|null} detectedHoop - 后端/YOLO 检测到的篮筐，需 source !== fallback
 * @param {number} now - performance.now()
 */
export function tickCalibration(state, detectedHoop, now) {
  if (state.phase === 'calibrated' || state.phase === 'manual' || state.phase === 'idle') {
    return state
  }

  const isReal = detectedHoop
    && detectedHoop.source !== 'fallback_target'
    && detectedHoop.source !== 'pose_scale_fallback'

  if (state.phase === 'detecting') {
    if (isReal) {
      state.phase = 'confirming'
      state.hoopPosition = detectedHoop
      state.confirmStartedAt = now
      state.stableFrames = 1
      state.message = PHASE_MESSAGES.confirming
    } else if (now - state.detectStartedAt > DETECT_TIMEOUT_MS) {
      state.phase = 'failed'
      state.message = PHASE_MESSAGES.failed
    }
    return state
  }

  if (state.phase === 'confirming') {
    if (!isReal) {
      // 篮筐丢失，回到检测
      state.stableFrames = Math.max(0, state.stableFrames - 2)
      if (state.stableFrames <= 0) {
        state.phase = 'detecting'
        state.hoopPosition = null
        state.confirmStartedAt = 0
        state.message = PHASE_MESSAGES.detecting
      }
      return state
    }

    // 检查位置稳定性（框心偏移小于阈值）
    const prevCenter = boxCenter(state.hoopPosition)
    const currCenter = boxCenter(detectedHoop)
    const drift = Math.hypot(
      (currCenter?.x || 0) - (prevCenter?.x || 0),
      (currCenter?.y || 0) - (prevCenter?.y || 0),
    )

    if (drift < 0.03) {
      state.stableFrames++
      state.hoopPosition = detectedHoop
    } else {
      // 位置跳变，重新确认
      state.hoopPosition = detectedHoop
      state.confirmStartedAt = now
      state.stableFrames = 1
    }

    // 持续稳定 CONFIRM_HOLD_MS → 校准成功
    if (now - state.confirmStartedAt >= CONFIRM_HOLD_MS && state.stableFrames >= 8) {
      state.phase = 'calibrated'
      state.message = PHASE_MESSAGES.calibrated
      saveCalibration(state.hoopPosition)
    } else {
      const progress = Math.min(1, (now - state.confirmStartedAt) / CONFIRM_HOLD_MS)
      state.message = `已锁定篮筐，确认中 ${Math.round(progress * 100)}%`
    }
    return state
  }

  if (state.phase === 'failed') {
    // 失败后如果又检测到，可重新开始
    if (isReal) {
      state.phase = 'confirming'
      state.hoopPosition = detectedHoop
      state.confirmStartedAt = now
      state.stableFrames = 1
      state.message = PHASE_MESSAGES.confirming
    }
  }

  return state
}

/**
 * 用户手动设置篮筐位置
 */
export function manualSetHoop(state, hoopPosition) {
  state.phase = 'calibrated'
  state.hoopPosition = hoopPosition
  state.message = '已手动设置篮筐位置'
  state.fromCache = false
  saveCalibration(hoopPosition)
  return state
}

/**
 * 进入手动调整模式
 */
export function enterManualMode(state) {
  state.phase = 'manual'
  state.message = PHASE_MESSAGES.manual
  if (!state.hoopPosition) {
    // 默认中上方
    state.hoopPosition = { x: 0.42, y: 0.16, w: 0.16, h: 0.1, source: 'manual' }
  }
  return state
}

/**
 * 校准是否完成（可以开始训练）
 */
export function isCalibrated(state) {
  return state.phase === 'calibrated'
}

/**
 * 校准进度百分比（用于 UI 进度条）
 */
export function getCalibrationProgress(state, now) {
  if (state.phase === 'calibrated') return 100
  if (state.phase === 'confirming' && state.confirmStartedAt > 0) {
    return Math.min(99, Math.round(((now - state.confirmStartedAt) / CONFIRM_HOLD_MS) * 100))
  }
  if (state.phase === 'detecting' && state.detectStartedAt > 0) {
    return Math.min(40, Math.round(((now - state.detectStartedAt) / DETECT_TIMEOUT_MS) * 40))
  }
  return 0
}

function boxCenter(box) {
  if (!box) return null
  return {
    x: Number(box.x || 0) + Number(box.w || 0) / 2,
    y: Number(box.y || 0) + Number(box.h || 0) / 2,
  }
}
