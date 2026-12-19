<template>
  <article class="metric-chart-card" :class="`metric-chart-card--${accent}`">
    <header class="chart-head">
      <div>
        <span class="chart-title">{{ title }}</span>
        <span class="chart-subtitle">{{ subtitle }}</span>
        <span class="chart-target-chip">{{ targetLabel }}</span>
      </div>
      <div class="chart-head-stat">
        <strong>{{ finalValueText }}</strong>
        <span>{{ deltaText }}</span>
      </div>
    </header>

    <div class="chart-frame">
      <svg class="chart-svg" viewBox="0 0 320 176" role="img" :aria-label="`${title}，最终值 ${finalValueText}`">
        <defs>
          <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0.18" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
          </linearGradient>
        </defs>

        <g class="chart-grid">
          <line
            v-for="tick in yTicks"
            :key="tick.label"
            :x1="chartBox.left"
            :x2="chartBox.right"
            :y1="tick.y"
            :y2="tick.y"
          />
          <text
            v-for="tick in yTicks"
            :key="`${tick.label}-label`"
            :x="chartBox.left - 8"
            :y="tick.y + 4"
            text-anchor="end"
          >
            {{ tick.label }}
          </text>
        </g>

        <line
          :x1="chartBox.left"
          :x2="chartBox.right"
          :y1="targetY"
          :y2="targetY"
          class="chart-target"
        />

        <path :d="areaPath" class="chart-area" :fill="`url(#${gradientId})`" />
        <polyline :points="linePoints" class="chart-line" fill="none" />

        <g v-for="point in chartPoints" :key="point.id" class="chart-point">
          <title>{{ point.method }}：{{ formatValue(point.value) }}{{ unit }}</title>
          <circle class="chart-point-halo" :cx="point.x" :cy="point.y" :r="point.isFinal ? 12 : 8" />
          <circle class="chart-point-dot" :class="{ 'is-final': point.isFinal }" :cx="point.x" :cy="point.y" :r="point.isFinal ? 6 : 4.5" />
        </g>

        <g class="chart-x-labels">
          <text
            v-for="point in chartPoints"
            :key="`${point.id}-axis`"
            :x="point.x"
            :y="chartBox.bottom + 24"
            text-anchor="middle"
          >
            {{ point.label }}
          </text>
        </g>
      </svg>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  series: { type: Array, required: true },
  targetValue: { type: Number, required: true },
  targetLabel: { type: String, required: true },
  accent: { type: String, default: 'map' },
  unit: { type: String, default: '%' }
})

const chartBox = {
  left: 38,
  right: 292,
  top: 26,
  bottom: 128
}

const gradientId = computed(() => `ablation-gradient-${props.accent}`)
const values = computed(() => props.series.map((item) => Number(item.value)))
const baselineValue = computed(() => values.value[0] ?? 0)
const finalValue = computed(() => values.value[values.value.length - 1] ?? baselineValue.value)
const finalValueText = computed(() => `${formatValue(finalValue.value)}${props.unit}`)
const deltaText = computed(() => `${formatDelta(finalValue.value - baselineValue.value)}${props.unit}`)

const domain = computed(() => {
  const merged = values.value.concat(props.targetValue)
  const min = Math.min(...merged)
  const max = Math.max(...merged)
  const gap = Math.max(max - min, 1)
  const pad = Math.max(gap * 0.2, 0.25)

  return {
    min: Math.floor((min - pad) * 10) / 10,
    max: Math.ceil((max + pad) * 10) / 10
  }
})

const yTicks = computed(() => {
  const { min, max } = domain.value
  return [max, (max + min) / 2, min].map((value) => ({
    value,
    y: scaleY(value),
    label: formatValue(value)
  }))
})

const chartPoints = computed(() => props.series.map((item, index) => ({
  id: item.id,
  label: item.label,
  method: item.method,
  value: Number(item.value),
  isFinal: Boolean(item.isFinal),
  x: scaleX(index),
  y: scaleY(Number(item.value))
})))

const linePoints = computed(() => chartPoints.value.map((point) => `${point.x},${point.y}`).join(' '))
const targetY = computed(() => scaleY(props.targetValue))

const areaPath = computed(() => {
  if (!chartPoints.value.length) return ''
  const line = chartPoints.value.map((point) => `L ${point.x} ${point.y}`).join(' ')
  const first = chartPoints.value[0]
  const last = chartPoints.value[chartPoints.value.length - 1]
  return `M ${first.x} ${chartBox.bottom} ${line} L ${last.x} ${chartBox.bottom} Z`
})

function scaleX(index) {
  const count = Math.max(1, props.series.length - 1)
  return chartBox.left + (index * (chartBox.right - chartBox.left)) / count
}

function scaleY(value) {
  const { min, max } = domain.value
  const ratio = (value - min) / (max - min || 1)
  return chartBox.bottom - ratio * (chartBox.bottom - chartBox.top)
}

function formatValue(value) {
  return Number(value).toFixed(2)
}

function formatDelta(value) {
  if (value === 0) return '—'
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}`
}
</script>

<style scoped>
.metric-chart-card {
  --chart-accent: #2563eb;
  --chart-accent-soft: rgba(37, 99, 235, 0.12);
  --chart-accent-halo: rgba(37, 99, 235, 0.18);
  min-width: 0;
  padding: 14px;
  border-radius: 14px;
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--chart-accent) 7%, transparent), transparent 58%),
    color-mix(in srgb, var(--bs-bg-dark-hover) 82%, white);
  border: 1px solid color-mix(in srgb, var(--chart-accent) 16%, var(--bs-border));
  color: var(--chart-accent);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55);
}

.metric-chart-card--rank {
  --chart-accent: #16a34a;
  --chart-accent-soft: rgba(22, 163, 74, 0.12);
  --chart-accent-halo: rgba(22, 163, 74, 0.18);
}

.chart-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.chart-title,
.chart-subtitle {
  display: block;
}

.chart-title {
  color: var(--bs-text-primary);
  font-size: 13px;
  font-weight: 800;
}

.chart-subtitle {
  margin-top: 3px;
  color: var(--bs-text-tertiary);
  font-size: 11px;
  font-weight: 600;
}

.chart-target-chip {
  display: inline-flex;
  margin-top: 8px;
  padding: 3px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--bs-text-tertiary) 10%, transparent);
  color: var(--bs-text-secondary);
  font-size: 10px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.chart-head-stat {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
  font-variant-numeric: tabular-nums;
}

.chart-head-stat strong {
  color: var(--bs-text-primary);
  font-size: 14px;
}

.chart-head-stat span {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--chart-accent-soft);
  color: var(--chart-accent);
  font-size: 11px;
  font-weight: 800;
}

.chart-frame {
  width: 100%;
  aspect-ratio: 16 / 8.8;
  min-height: 180px;
  overflow: hidden;
}

.chart-svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.chart-grid line {
  stroke: color-mix(in srgb, var(--bs-border) 58%, transparent);
  stroke-width: 1;
}

.chart-grid text,
.chart-x-labels text {
  fill: var(--bs-text-tertiary);
  font-size: 9px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.chart-target {
  stroke: color-mix(in srgb, var(--bs-text-tertiary) 68%, transparent);
  stroke-width: 1.2;
  stroke-dasharray: 5 5;
}

.chart-area {
  color: var(--chart-accent);
}

.chart-line {
  stroke: var(--chart-accent);
  stroke-width: 4;
  stroke-linecap: round;
  stroke-linejoin: round;
  filter: drop-shadow(0 6px 10px var(--chart-accent-halo));
}

.chart-point-halo {
  fill: var(--chart-accent-halo);
}

.chart-point-dot {
  fill: var(--bs-bg-dark);
  stroke: var(--chart-accent);
  stroke-width: 3;
}

.chart-point-dot.is-final {
  fill: #22c55e;
  stroke: #ffffff;
}

@media (max-width: 768px) {
  .chart-head { flex-direction: column; }
  .chart-head-stat { align-items: flex-start; }
}
</style>
