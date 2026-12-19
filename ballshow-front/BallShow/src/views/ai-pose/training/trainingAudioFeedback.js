/**
 * 训练音频反馈引擎
 *
 * 使用 Web Audio API oscillator 合成音效，零外部文件依赖。
 * 训练中根据事件触发对应音效，支持音量控制和静音持久化。
 */

const STORAGE_KEY = 'ballshow.training-audio'

// ─── 音效配置 ─────────────────────────────────────────

const SOUND_DEFS = {
  /** 靶区命中 — 短促高音 beep */
  target_hit: {
    notes: [{ freq: 880, dur: 80, type: 'sine' }],
    gain: 0.25,
  },
  /** 3连击 — 三音上升 */
  combo_3: {
    notes: [
      { freq: 440, dur: 60, type: 'sine' },
      { freq: 554, dur: 60, type: 'sine', delay: 90 },
      { freq: 659, dur: 60, type: 'sine', delay: 180 },
    ],
    gain: 0.3,
  },
  /** 5连击 — 五音快速上升 */
  combo_5: {
    notes: [
      { freq: 440, dur: 50, type: 'sine' },
      { freq: 554, dur: 50, type: 'sine', delay: 70 },
      { freq: 659, dur: 50, type: 'sine', delay: 140 },
      { freq: 880, dur: 50, type: 'sine', delay: 210 },
      { freq: 1047, dur: 50, type: 'sine', delay: 280 },
    ],
    gain: 0.3,
  },
  /** 10连击 — 和弦 + 持续 */
  combo_10: {
    notes: [
      { freq: 523, dur: 300, type: 'sine' },
      { freq: 659, dur: 300, type: 'sine' },
      { freq: 784, dur: 300, type: 'sine' },
    ],
    gain: 0.25,
  },
  /** 破纪录 — 胜利号角上升 */
  new_record: {
    notes: [
      { freq: 523, dur: 180, type: 'square' },
      { freq: 659, dur: 180, type: 'square', delay: 200 },
      { freq: 784, dur: 180, type: 'square', delay: 400 },
      { freq: 1047, dur: 280, type: 'square', delay: 600 },
    ],
    gain: 0.2,
  },
  /** 称号提升 — 魔法升级感 */
  title_upgrade: {
    notes: [
      { freq: 330, dur: 80, type: 'sine' },
      { freq: 440, dur: 80, type: 'sine', delay: 80 },
      { freq: 554, dur: 80, type: 'sine', delay: 160 },
      { freq: 659, dur: 80, type: 'sine', delay: 240 },
      { freq: 880, dur: 200, type: 'sine', delay: 320 },
    ],
    gain: 0.3,
  },
  /** 训练开始 — 三声短哨 */
  session_start: {
    notes: [
      { freq: 784, dur: 100, type: 'square' },
      { freq: 784, dur: 100, type: 'square', delay: 200 },
      { freq: 1047, dur: 200, type: 'square', delay: 400 },
    ],
    gain: 0.15,
  },
  /** 训练结束 — 长哨渐弱 */
  session_end: {
    notes: [
      { freq: 784, dur: 600, type: 'square', fadeOut: true },
    ],
    gain: 0.18,
  },
  /** 倒计时滴答 */
  countdown_tick: {
    notes: [{ freq: 523, dur: 50, type: 'sine' }],
    gain: 0.15,
  },
  /** 未中/中断 — 低沉短音 */
  miss: {
    notes: [{ freq: 220, dur: 120, type: 'triangle' }],
    gain: 0.18,
  },
  /** 球被控制 — 短促触觉反馈音 */
  ball_controlled: {
    notes: [{ freq: 660, dur: 40, type: 'sine' }],
    gain: 0.12,
  },
  /** 球追踪丢失 — 低频警告 */
  tracking_lost: {
    notes: [
      { freq: 180, dur: 200, type: 'triangle' },
      { freq: 150, dur: 200, type: 'triangle', delay: 250 },
    ],
    gain: 0.2,
  },
  /** 升级 — 上升音阶 */
  level_up: {
    notes: [
      { freq: 440, dur: 80, type: 'sine' },
      { freq: 554, dur: 80, type: 'sine', delay: 100 },
      { freq: 659, dur: 80, type: 'sine', delay: 200 },
      { freq: 880, dur: 160, type: 'sine', delay: 300 },
    ],
    gain: 0.28,
  },
}

// 防重叠最小间隔 (ms)
const DEBOUNCE_MS = 200

// ─── 持久化 ──────────────────────────────────────────

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function persistSettings(patch) {
  try {
    const current = loadSettings()
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, ...patch }))
  } catch { /* noop */ }
}

// ─── 核心引擎 ────────────────────────────────────────

/**
 * 创建训练音频引擎实例
 *
 * @returns {{ init, play, setVolume, getVolume, setMuted, isMuted, destroy }}
 */
export function createTrainingAudio() {
  let ctx = null
  let masterGain = null
  let _muted = false
  let _volume = 0.3
  const _lastPlayedAt = {}  // eventType → timestamp，防重叠

  // 从 localStorage 恢复设置
  const saved = loadSettings()
  if (typeof saved.volume === 'number') _volume = saved.volume
  if (typeof saved.muted === 'boolean') _muted = saved.muted

  /**
   * 初始化 AudioContext（必须在用户交互后调用，如点击事件中）
   */
  function init() {
    if (ctx) return
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext
      if (!Ctor) {
        console.warn('[trainingAudio] 浏览器不支持 Web Audio API，音效不可用')
        return
      }
      ctx = new Ctor()
      masterGain = ctx.createGain()
      masterGain.gain.value = _muted ? 0 : _volume
      masterGain.connect(ctx.destination)
    } catch (e) {
      console.warn('[trainingAudio] AudioContext 创建失败:', e.message)
      ctx = null
    }
  }

  /**
   * 播放一个音符
   * @param {Object} note - 音符定义
   * @param {number} baseTime - 基准时间
   * @param {GainNode} [destNode] - 目标增益节点（默认 masterGain）
   */
  function _playNote(note, baseTime, destNode) {
    if (!ctx || !masterGain) return
    const osc = ctx.createOscillator()
    const noteGain = ctx.createGain()

    osc.type = note.type || 'sine'
    osc.frequency.value = note.freq
    noteGain.gain.value = 1.0

    osc.connect(noteGain)
    noteGain.connect(destNode || masterGain)

    const startAt = baseTime + (note.delay || 0) / 1000
    const durSec = (note.dur || 100) / 1000

    osc.start(startAt)

    if (note.fadeOut) {
      noteGain.gain.setValueAtTime(1.0, startAt)
      noteGain.gain.exponentialRampToValueAtTime(0.01, startAt + durSec)
    }

    osc.stop(startAt + durSec)
  }

  /**
   * 播放指定事件的音效
   *
   * @param {string} eventType - 事件类型，见 SOUND_DEFS 的 key
   */
  function play(eventType) {
    if (!ctx || !masterGain || _muted) return

    const def = SOUND_DEFS[eventType]
    if (!def) return

    // 防重叠
    const now = performance.now()
    if (_lastPlayedAt[eventType] && now - _lastPlayedAt[eventType] < DEBOUNCE_MS) return
    _lastPlayedAt[eventType] = now

    // 确保 AudioContext 处于运行状态（某些浏览器会 suspend）
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }

    const baseTime = ctx.currentTime
    const gainValue = def.gain ?? 0.25
    // 每个音效通过独立 GainNode 控制音量，避免修改 masterGain 影响并行音效
    const eventGain = ctx.createGain()
    eventGain.gain.value = gainValue
    eventGain.connect(masterGain)

    for (const note of def.notes) {
      _playNote(note, baseTime, eventGain)
    }

    // 播完后断开事件增益节点释放资源
    const totalDur = Math.max(...def.notes.map(n => (n.delay || 0) + (n.dur || 100))) / 1000
    setTimeout(() => { try { eventGain.disconnect() } catch { /* noop */ } }, (totalDur + 0.2) * 1000)
  }

  /**
   * 设置音量 (0 ~ 1)
   */
  function setVolume(v) {
    _volume = Math.max(0, Math.min(1, v))
    if (masterGain && !_muted) {
      masterGain.gain.setValueAtTime(_volume, ctx.currentTime)
    }
    persistSettings({ volume: _volume })
  }

  function getVolume() {
    return _volume
  }

  /**
   * 设置静音
   */
  function setMuted(val) {
    _muted = Boolean(val)
    if (masterGain) {
      masterGain.gain.setValueAtTime(_muted ? 0 : _volume, ctx.currentTime)
    }
    persistSettings({ muted: _muted })
  }

  function isMuted() {
    return _muted
  }

  /**
   * 销毁引擎，释放资源
   */
  function destroy() {
    if (ctx) {
      ctx.close().catch(() => {})
      ctx = null
      masterGain = null
    }
  }

  return { init, play, setVolume, getVolume, setMuted, isMuted, destroy }
}
