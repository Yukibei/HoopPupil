<template>
  <div class="bio-panel" :class="{ 'bio-panel--dark': isDark }">
    <div class="bio-topbar">
      <span class="bio-kicker">BIOMECHANICS</span>
      <span class="bio-badge">LIVE</span>
    </div>

    <!-- 关节角度仪表盘 -->
    <div class="bio-section">
      <span class="bio-section-label">关节角度</span>
      <div class="bio-gauges">
        <div class="bio-gauge" v-for="g in jointGauges" :key="g.key">
          <svg class="gauge-ring" viewBox="0 0 60 60">
            <circle class="gauge-track" cx="30" cy="30" r="24" />
            <circle
              class="gauge-fill"
              cx="30" cy="30" r="24"
              :stroke="g.color"
              :stroke-dasharray="g.dashArray"
              :stroke-dashoffset="g.dashOffset"
            />
          </svg>
          <div class="gauge-center">
            <strong class="gauge-value">{{ g.display }}</strong>
            <span class="gauge-unit">°</span>
          </div>
          <span class="gauge-label">{{ g.label }}</span>
          <span class="gauge-status" :style="{ color: g.color }">{{ g.statusLabel }}</span>
        </div>
      </div>
    </div>

    <!-- 投篮力学条 -->
    <div class="bio-section">
      <span class="bio-section-label">投篮力学</span>
      <div class="bio-bars">
        <div class="bio-bar-row" v-for="b in mechanicBars" :key="b.key">
          <div class="bio-bar-head">
            <span class="bio-bar-label">{{ b.label }}</span>
            <span class="bio-bar-value">{{ b.display }}</span>
          </div>
          <div class="bio-bar-track">
            <div class="bio-bar-fill" :style="{ width: b.percent + '%', background: b.color }"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 躯干倾斜 -->
    <div class="bio-section bio-trunk-row">
      <span class="bio-section-label">躯干倾斜</span>
      <div class="bio-trunk-display">
        <strong class="bio-trunk-value" :style="{ color: trunkColor }">{{ trunkDisplay }}</strong>
        <span class="bio-trunk-unit">°</span>
      </div>
    </div>

    <!-- 出手侧 -->
    <div class="bio-section bio-side-row" v-if="shootingSide">
      <span class="bio-section-label">出手侧</span>
      <span class="bio-side-badge">{{ shootingSide === 'left' ? '左手' : '右手' }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const COLOR_GOOD = '#22c55e'
const COLOR_WARN = '#f59e0b'
const COLOR_BAD = '#ef4444'
const COLOR_NEUTRAL = '#94a3b8'

// 环形进度条周长（r=24 的圆）
const CIRCUMFERENCE = 2 * Math.PI * 24

const props = defineProps({
  /** 后端推送的力学数据 (RealtimeBiomechanics.to_dict()) */
  biomechanics: { type: Object, default: () => ({}) },
  /** 亮/暗主题 */
  isDark: { type: Boolean, default: false },
})

/** 安全取值，缺失时返回 null */
function val(key) {
  const v = props.biomechanics[key]
  return v != null ? v : null
}

/** 角度值转环形进度条参数 (0-180度映射到 0-100%) */
function angleToGauge(angle, min, max, status) {
  if (angle == null) return { percent: 0, dashArray: `${CIRCUMFERENCE}`, dashOffset: `${CIRCUMFERENCE}` }
  const pct = Math.min(100, Math.max(0, (angle / 180) * 100))
  const filled = (pct / 100) * CIRCUMFERENCE
  const color = status === 'good' ? COLOR_GOOD : status != null ? COLOR_WARN : COLOR_NEUTRAL
  return {
    percent: pct,
    dashArray: `${CIRCUMFERENCE}`,
    dashOffset: `${CIRCUMFERENCE - filled}`,
    color,
  }
}

/** 状态标签映射 */
function statusLabel(status) {
  const map = { good: '标准', too_wide: '偏大', too_narrow: '偏小', too_straight: '偏直', too_deep: '过深' }
  return map[status] || '--'
}

function statusColor(status) {
  if (status === 'good') return COLOR_GOOD
  if (status != null) return COLOR_WARN
  return COLOR_NEUTRAL
}

/** 关节角度仪表盘数据 */
const jointGauges = computed(() => {
  const bio = props.biomechanics
  const side = bio.shooting_side || 'right'
  const elbowKey = `${side}_elbow_angle`
  const kneeKey = `${side}_knee_angle`
  const shoulderKey = `${side}_shoulder_angle`

  const elbow = val(elbowKey)
  const knee = val(kneeKey)
  const shoulder = val(shoulderKey)
  const elbowSt = bio.elbow_status
  const kneeSt = bio.knee_status

  const gauges = [
    {
      key: 'elbow',
      label: '肘关节',
      angle: elbow,
      status: elbowSt,
      ...angleToGauge(elbow, 80, 110, elbowSt),
      display: elbow != null ? Math.round(elbow) : '--',
      statusLabel: statusLabel(elbowSt),
      color: statusColor(elbowSt),
    },
    {
      key: 'knee',
      label: '膝关节',
      angle: knee,
      status: kneeSt,
      ...angleToGauge(knee, 140, 170, kneeSt),
      display: knee != null ? Math.round(knee) : '--',
      statusLabel: statusLabel(kneeSt),
      color: statusColor(kneeSt),
    },
    {
      key: 'shoulder',
      label: '肩关节',
      angle: shoulder,
      status: null,
      ...angleToGauge(shoulder, 0, 180, null),
      display: shoulder != null ? Math.round(shoulder) : '--',
      statusLabel: '--',
      color: COLOR_NEUTRAL,
    },
  ]
  return gauges
})

/** 投篮力学水平条数据 */
const mechanicBars = computed(() => {
  const bio = props.biomechanics
  const rh = val('release_height')
  const ae = val('arm_extension')
  const kbd = val('knee_bend_depth')
  return [
    {
      key: 'release_height',
      label: '出手高度',
      raw: rh,
      percent: rh != null ? Math.round(rh * 100) : 0,
      display: rh != null ? `${Math.round(rh * 100)}%` : '--',
      color: rh != null ? (rh > 0.6 ? COLOR_GOOD : rh > 0.3 ? COLOR_WARN : COLOR_BAD) : COLOR_NEUTRAL,
    },
    {
      key: 'arm_extension',
      label: '手臂伸展',
      raw: ae,
      percent: ae != null ? Math.round(ae * 100) : 0,
      display: ae != null ? `${Math.round(ae * 100)}%` : '--',
      color: ae != null ? (ae > 0.85 ? COLOR_GOOD : ae > 0.6 ? COLOR_WARN : COLOR_BAD) : COLOR_NEUTRAL,
    },
    {
      key: 'knee_bend',
      label: '膝盖弯曲',
      raw: kbd,
      percent: kbd != null ? Math.round(kbd * 100) : 0,
      display: kbd != null ? `${Math.round(kbd * 100)}%` : '--',
      color: kbd != null ? (kbd > 0.06 && kbd < 0.35 ? COLOR_GOOD : kbd >= 0.35 ? COLOR_WARN : COLOR_BAD) : COLOR_NEUTRAL,
    },
  ]
})

/** 躯干倾斜显示 */
const trunkDisplay = computed(() => {
  const v = val('trunk_lean')
  return v != null ? v.toFixed(1) : '--'
})
const trunkColor = computed(() => {
  const v = val('trunk_lean')
  if (v == null) return COLOR_NEUTRAL
  if (v < 5) return COLOR_GOOD
  if (v < 12) return COLOR_WARN
  return COLOR_BAD
})

/** 出手侧 */
const shootingSide = computed(() => val('shooting_side'))
</script>

<style scoped>
.bio-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border-radius: 20px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: rgba(255, 255, 255, 0.88);
  box-shadow:
    0 14px 28px rgba(15, 23, 42, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  font-variant-numeric: tabular-nums;
}

.bio-panel--dark {
  border-color: rgba(239, 68, 68, 0.14);
  background: rgba(8, 10, 13, 0.92);
  box-shadow:
    0 14px 28px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.04);
}

/* 顶栏 */
.bio-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bio-kicker {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.2em;
  color: #64748b;
}
.bio-panel--dark .bio-kicker {
  color: #94a3b8;
}

.bio-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(34, 197, 94, 0.12);
  color: #22c55e;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.1em;
}
.bio-panel--dark .bio-badge {
  background: rgba(34, 197, 94, 0.16);
}

/* 段落标题 */
.bio-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bio-section-label {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.12em;
  color: #94a3b8;
}
.bio-panel--dark .bio-section-label {
  color: #64748b;
}

/* 环形仪表盘 */
.bio-gauges {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.bio-gauge {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 4px;
  border-radius: 14px;
  border: 1px solid rgba(148, 163, 184, 0.12);
  background: rgba(255, 255, 255, 0.64);
}
.bio-panel--dark .bio-gauge {
  border-color: rgba(148, 163, 184, 0.08);
  background: rgba(15, 18, 24, 0.72);
}

.gauge-ring {
  width: 52px;
  height: 52px;
  transform: rotate(-90deg);
}

.gauge-track {
  fill: none;
  stroke: rgba(148, 163, 184, 0.14);
  stroke-width: 5;
}
.bio-panel--dark .gauge-track {
  stroke: rgba(148, 163, 184, 0.08);
}

.gauge-fill {
  fill: none;
  stroke-width: 5;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.25s ease;
}

.gauge-center {
  margin-top: -42px;
  margin-bottom: 6px;
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 1px;
}

.gauge-value {
  font-size: 16px;
  font-weight: 900;
  color: #0f172a;
  line-height: 1;
}
.bio-panel--dark .gauge-value {
  color: #f8fafc;
}

.gauge-unit {
  font-size: 11px;
  font-weight: 700;
  color: #94a3b8;
}

.gauge-label {
  font-size: 11px;
  font-weight: 700;
  color: #475569;
}
.bio-panel--dark .gauge-label {
  color: #94a3b8;
}

.gauge-status {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.04em;
}

/* 水平条 */
.bio-bars {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bio-bar-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.bio-bar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bio-bar-label {
  font-size: 12px;
  font-weight: 700;
  color: #475569;
}
.bio-panel--dark .bio-bar-label {
  color: #94a3b8;
}

.bio-bar-value {
  font-size: 13px;
  font-weight: 900;
  color: #0f172a;
}
.bio-panel--dark .bio-bar-value {
  color: #f8fafc;
}

.bio-bar-track {
  height: 8px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.14);
  overflow: hidden;
}
.bio-panel--dark .bio-bar-track {
  background: rgba(148, 163, 184, 0.08);
}

.bio-bar-fill {
  height: 100%;
  border-radius: inherit;
  transition: width 0.25s ease;
}

/* 躯干倾斜 */
.bio-trunk-row {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-radius: 14px;
  border: 1px solid rgba(148, 163, 184, 0.12);
  background: rgba(255, 255, 255, 0.64);
}
.bio-panel--dark .bio-trunk-row {
  border-color: rgba(148, 163, 184, 0.08);
  background: rgba(15, 18, 24, 0.72);
}

.bio-trunk-display {
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.bio-trunk-value {
  font-size: 20px;
  font-weight: 900;
  line-height: 1;
}

.bio-trunk-unit {
  font-size: 12px;
  font-weight: 700;
  color: #94a3b8;
}

/* 出手侧 */
.bio-side-row {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

.bio-side-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(37, 99, 235, 0.08);
  color: #2563eb;
  font-size: 12px;
  font-weight: 800;
}
.bio-panel--dark .bio-side-badge {
  background: rgba(96, 165, 250, 0.12);
  color: #93c5fd;
}
</style>
