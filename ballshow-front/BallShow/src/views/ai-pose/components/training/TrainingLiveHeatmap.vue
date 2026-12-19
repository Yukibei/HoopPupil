<template>
  <div class="live-heatmap" :class="{ 'live-heatmap--dark': isDark }">
    <div class="lhm-topbar">
      <span class="lhm-kicker">SHOT MAP</span>
      <span class="lhm-badge" :class="courtCalibrated ? 'lhm-badge--ok' : 'lhm-badge--wait'">
        {{ courtCalibrated ? 'READY' : 'LOCATING' }}
      </span>
    </div>

    <!-- 未校准提示 -->
    <div v-if="!courtCalibrated" class="lhm-calibrating">
      <div class="lhm-calibrating__spinner"></div>
      <span class="lhm-calibrating__text">正在定位篮筐与投篮区域，期间会先使用默认篮筐锚点继续训练</span>
    </div>

    <!-- 半场 SVG -->
    <div v-else class="lhm-court-wrap">
      <svg
        class="lhm-court-svg"
        viewBox="0 0 470 500"
        preserveAspectRatio="xMidYMid meet"
      >
        <!-- 球场线条 -->
        <path :d="courtPathD" class="lhm-court-lines" />

        <!-- 热力底色层: CSS radial-gradient 近似 -->
        <defs>
          <filter id="heatBlur">
            <feGaussianBlur stdDeviation="18" />
          </filter>
        </defs>
        <g filter="url(#heatBlur)" opacity="0.35">
          <circle
            v-for="(s, i) in normalizedShots"
            :key="'h' + i"
            :cx="s.px"
            :cy="s.py"
            r="32"
            :fill="s.make ? '#22c55e' : '#ef4444'"
            opacity="0.5"
          />
        </g>

        <!-- 投篮点 -->
        <g>
          <circle
            v-for="(s, i) in normalizedShots"
            :key="'s' + i"
            :cx="s.px"
            :cy="s.py"
            :r="shotRadius(s)"
            :fill="s.make ? '#22c55e' : 'transparent'"
            :stroke="s.make ? '#16a34a' : '#ef4444'"
            :stroke-width="s.make ? 1 : 1.5"
            class="lhm-shot-dot"
            :class="{ 'lhm-shot-dot--new': i === normalizedShots.length - 1 }"
          />
        </g>
      </svg>

      <!-- 区域命中率标签 -->
      <div class="lhm-zone-labels">
        <div
          v-for="z in zoneLabels"
          :key="z.zone"
          class="lhm-zone-label"
          :style="z.style"
        >
          <span class="lhm-zone-pct" :style="{ color: z.color }">{{ z.pct }}%</span>
          <span class="lhm-zone-ratio">{{ z.made }}/{{ z.total }}</span>
        </div>
      </div>
    </div>

    <!-- 底部统计 -->
    <div v-if="courtCalibrated" class="lhm-stats-row">
      <div class="lhm-stat">
        <span class="lhm-stat-label">总计</span>
        <strong class="lhm-stat-value">{{ shots.length }}</strong>
      </div>
      <div class="lhm-stat">
        <span class="lhm-stat-label">命中</span>
        <strong class="lhm-stat-value lhm-stat-value--made">{{ madeCount }}</strong>
      </div>
      <div class="lhm-stat">
        <span class="lhm-stat-label">命中率</span>
        <strong class="lhm-stat-value">{{ shotPct }}%</strong>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  /** 投篮记录 [{courtX, courtY, make, zone}] */
  shots: { type: Array, default: () => [] },
  /** 暗色主题 */
  isDark: { type: Boolean, default: false },
  /** 球场是否已校准 */
  courtCalibrated: { type: Boolean, default: false },
})

// 半场 SVG 路径 (与 CourtHeatmap.vue 一致)
const courtPathD = computed(() =>
  [
    'M 0 0 L 470 0 L 470 500 L 0 500 Z',
    'M 170 0 L 170 190 L 300 190 L 300 0',
    'M 170 190 A 65 65 0 0 0 300 190',
    'M 30 0 L 30 140 Q 235 490 440 140 L 440 0',
    'M 227 52 A 8 8 0 1 0 243 52 A 8 8 0 1 0 227 52',
    'M 205 40 L 265 40',
    'M 190 0 L 190 190 L 280 190 L 280 0',
  ].join(' ')
)

// 球场真实尺寸常量 (米) -- 与后端 court_template.py 对应
const HOOP_X = 1.575
const HOOP_Y = 7.62       // FULL_COURT_WIDTH / 2
const HALF_LENGTH = 14.326 // 半场长度
const COURT_WIDTH = 15.24

// 将球场米坐标映射到 SVG viewBox (470 x 500)
// 半场 SVG: x 方向 = 球场宽度 (边线到边线), y 方向 = 底线到中线
function courtToSvg(courtX, courtY) {
  // courtX: 底线方向 0~14.326m -> SVG y: 0~500 (底线在顶)
  // courtY: 边线方向 0~15.24m  -> SVG x: 0~470
  const svgX = (courtY / COURT_WIDTH) * 470
  const svgY = ((courtX - HOOP_X + 1) / HALF_LENGTH) * 500
  return { px: Math.round(svgX), py: Math.max(0, Math.min(500, Math.round(svgY))) }
}

// 归一化所有投篮点到 SVG 坐标
const normalizedShots = computed(() =>
  props.shots.map((s) => {
    const { px, py } = courtToSvg(s.courtX ?? 0, s.courtY ?? 0)
    return { ...s, px, py }
  })
)

// 点的大小: 基础 5px，可按弧高微调
function shotRadius(s) {
  const base = 5
  const arc = s.arcHeight ?? 0
  return base + Math.min(3, arc * 20)
}

// 统计
const madeCount = computed(() => props.shots.filter((s) => s.make).length)
const shotPct = computed(() => {
  const total = props.shots.length
  return total > 0 ? Math.round((madeCount.value / total) * 100) : 0
})

// 按区域汇总 + 定位标签
const ZONE_ANCHORS = {
  restricted: { svgX: 235, svgY: 40 },
  paint: { svgX: 235, svgY: 130 },
  mid_range: { svgX: 370, svgY: 200 },
  three_point: { svgX: 235, svgY: 350 },
  corner_three: { svgX: 50, svgY: 80 },
}

const zoneLabels = computed(() => {
  const zones = {}
  for (const s of props.shots) {
    const z = s.zone || 'mid_range'
    if (!zones[z]) zones[z] = { made: 0, total: 0 }
    zones[z].total++
    if (s.make) zones[z].made++
  }
  return Object.entries(zones).map(([zone, data]) => {
    const pct = data.total > 0 ? Math.round((data.made / data.total) * 100) : 0
    const anchor = ZONE_ANCHORS[zone] || { svgX: 235, svgY: 250 }
    const color = pct >= 50 ? '#22c55e' : pct >= 35 ? '#eab308' : '#ef4444'
    return {
      zone,
      ...data,
      pct,
      color,
      style: {
        left: `${(anchor.svgX / 470) * 100}%`,
        top: `${(anchor.svgY / 500) * 100}%`,
      },
    }
  })
})
</script>

<style scoped>
.live-heatmap {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border-radius: 20px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: rgba(255, 255, 255, 0.88);
  box-shadow: 0 14px 28px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  font-variant-numeric: tabular-nums;
}
.live-heatmap--dark {
  border-color: rgba(239, 68, 68, 0.14);
  background: rgba(8, 10, 13, 0.92);
  box-shadow: 0 14px 28px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.04);
}

/* 顶栏 */
.lhm-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.lhm-kicker {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.2em;
  color: #64748b;
}
.live-heatmap--dark .lhm-kicker { color: #94a3b8; }

.lhm-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.1em;
}
.lhm-badge--ok {
  background: rgba(34, 197, 94, 0.12);
  color: #22c55e;
}
.lhm-badge--wait {
  background: rgba(234, 179, 8, 0.12);
  color: #eab308;
  animation: pulse-badge 1.5s ease-in-out infinite;
}
.live-heatmap--dark .lhm-badge--ok { background: rgba(34, 197, 94, 0.16); }
.live-heatmap--dark .lhm-badge--wait { background: rgba(234, 179, 8, 0.16); }

@keyframes pulse-badge {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

/* 校准中 */
.lhm-calibrating {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 32px 16px;
}
.lhm-calibrating__spinner {
  width: 28px;
  height: 28px;
  border: 3px solid rgba(148, 163, 184, 0.2);
  border-top-color: #eab308;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.lhm-calibrating__text {
  font-size: 12px;
  color: #94a3b8;
  text-align: center;
  line-height: 1.5;
}

/* 球场 */
.lhm-court-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 470 / 500;
}
.lhm-court-svg {
  width: 100%;
  height: 100%;
}
.lhm-court-lines {
  fill: rgba(30, 42, 58, 0.35);
  stroke: rgba(255, 255, 255, 0.22);
  stroke-width: 1px;
}
.live-heatmap--dark .lhm-court-lines {
  fill: rgba(15, 20, 30, 0.6);
  stroke: rgba(255, 255, 255, 0.12);
}

/* 投篮点动画 */
.lhm-shot-dot {
  transition: r 0.2s ease;
}
.lhm-shot-dot--new {
  animation: dot-pop 0.35s ease-out;
}
@keyframes dot-pop {
  0% { r: 0; opacity: 0; }
  60% { r: 8; opacity: 1; }
  100% { r: 5; opacity: 1; }
}

/* 区域标签 */
.lhm-zone-labels {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.lhm-zone-label {
  position: absolute;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  padding: 3px 6px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(4px);
}
.lhm-zone-pct {
  font-size: 13px;
  font-weight: 900;
  line-height: 1;
}
.lhm-zone-ratio {
  font-size: 10px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.7);
}

/* 底部统计 */
.lhm-stats-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.lhm-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 4px;
  border-radius: 12px;
  border: 1px solid rgba(148, 163, 184, 0.12);
  background: rgba(255, 255, 255, 0.64);
}
.live-heatmap--dark .lhm-stat {
  border-color: rgba(148, 163, 184, 0.08);
  background: rgba(15, 18, 24, 0.72);
}
.lhm-stat-label {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #94a3b8;
}
.lhm-stat-value {
  font-size: 20px;
  font-weight: 900;
  color: #0f172a;
  line-height: 1;
}
.live-heatmap--dark .lhm-stat-value { color: #f8fafc; }
.lhm-stat-value--made { color: #22c55e; }
</style>
