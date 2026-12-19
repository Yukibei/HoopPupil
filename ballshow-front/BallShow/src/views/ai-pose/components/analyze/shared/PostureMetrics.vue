<template>
  <div class="posture-metrics">
    <h4 class="panel-title">
      <el-icon><DataAnalysis /></el-icon>
      体态评估指标
    </h4>

    <div class="overall-score-bar">
      <div class="score-main">
        <div class="score-label">综合评分</div>
        <div class="score-track">
          <div
            class="score-fill"
            :style="{ width: `${overallScore}%`, background: scoreGradient }"
          ></div>
        </div>
      </div>
      <div class="score-value" :style="{ color: scoreColor }">{{ overallScore }}</div>
    </div>

    <div class="metrics-grid">
      <div
        v-for="metric in normalizedMetrics"
        :key="metric.name"
        class="metric-card"
        :class="`level-${metric.levelKey}`"
      >
        <div class="metric-header">
          <span class="metric-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" class="metric-icon-svg">
              <component
                :is="shape.tag"
                v-for="(shape, index) in metric.iconShapes"
                :key="index"
                v-bind="shape.attrs"
              />
            </svg>
          </span>
          <span class="metric-label">{{ metric.label }}</span>
          <el-tag :type="metric.levelTagType" size="small" effect="dark" round>
            {{ metric.levelLabel }}
          </el-tag>
        </div>

        <div class="metric-body">
          <div class="metric-score-ring">
            <svg viewBox="0 0 36 36" class="ring-svg">
              <path
                class="ring-bg"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                class="ring-fill"
                :stroke="metric.ringColor"
                :stroke-dasharray="`${metric.score}, 100`"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <span class="ring-text">{{ metric.score }}</span>
          </div>

          <div class="metric-detail">
            <div class="metric-reference">{{ metric.reference }}</div>
            <div class="metric-suggestion">{{ metric.suggestion }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { DataAnalysis } from '@element-plus/icons-vue'
import useSettingsStore from '@/store/modules/settings'

const props = defineProps({
  postureMetrics: { type: Object, default: () => ({ overall_score: 0, metrics: [] }) }
})

const settingsStore = useSettingsStore()

const LEVEL_META = {
  great: { label: '优秀', tag: 'success' },
  good: { label: '良好', tag: 'primary' },
  fair: { label: '一般', tag: 'warning' },
  poor: { label: '需改进', tag: 'danger' }
}

const ICON_SHAPES = {
  head: [
    { tag: 'circle', attrs: { cx: '12', cy: '6.5', r: '2.6' } },
    { tag: 'path', attrs: { d: 'M8.5 18.5c.6-3 2-4.8 3.5-4.8s2.9 1.8 3.5 4.8' } }
  ],
  shoulder: [
    { tag: 'path', attrs: { d: 'M5 11.5h14' } },
    { tag: 'circle', attrs: { cx: '7', cy: '11.5', r: '1.3' } },
    { tag: 'circle', attrs: { cx: '17', cy: '11.5', r: '1.3' } }
  ],
  elbow: [
    { tag: 'polyline', attrs: { points: '6.5 8.5 11.5 13.5 17.5 9.5' } },
    { tag: 'circle', attrs: { cx: '11.5', cy: '13.5', r: '1.2' } }
  ],
  knee: [
    { tag: 'polyline', attrs: { points: '8.5 6.5 11.5 12 15.5 18' } },
    { tag: 'circle', attrs: { cx: '11.5', cy: '12', r: '1.2' } }
  ],
  spine: [
    { tag: 'path', attrs: { d: 'M12 5v14' } },
    { tag: 'circle', attrs: { cx: '12', cy: '8', r: '1.1' } },
    { tag: 'circle', attrs: { cx: '12', cy: '12', r: '1.1' } },
    { tag: 'circle', attrs: { cx: '12', cy: '16', r: '1.1' } }
  ],
  stance: [
    { tag: 'path', attrs: { d: 'M8 6v9M16 6v9M6 18h12' } }
  ],
  balance: [
    { tag: 'path', attrs: { d: 'M12 6v10M7 9h10M8.5 15.5h-3M18.5 15.5h-3' } },
    { tag: 'path', attrs: { d: 'M7 9l-1.5 3h3L7 9ZM17 9l-1.5 3h3L17 9Z' } }
  ],
  center: [
    { tag: 'circle', attrs: { cx: '12', cy: '12', r: '5.2' } },
    { tag: 'circle', attrs: { cx: '12', cy: '12', r: '1.8' } }
  ],
  arm: [
    { tag: 'path', attrs: { d: 'M5.5 12h5l2-3 2 3h4' } },
    { tag: 'circle', attrs: { cx: '12.5', cy: '9', r: '1.1' } }
  ],
  default: [
    { tag: 'circle', attrs: { cx: '12', cy: '12', r: '5.2' } },
    { tag: 'path', attrs: { d: 'M12 8v8M8 12h8' } }
  ]
}

const METRIC_ICON_KEYS = {
  head_alignment: 'head',
  shoulder_openness: 'shoulder',
  elbow_height: 'elbow',
  elbow_angle: 'elbow',
  knee_bend: 'knee',
  knee_angle: 'knee',
  spine_alignment: 'spine',
  trunk_tilt: 'spine',
  stance_width: 'stance',
  symmetry: 'balance',
  center_height: 'center',
  arm_spread: 'arm'
}

const overallScore = computed(() => Math.round(Number(props.postureMetrics?.overall_score || 0)))
const scoreColor = computed(() => scoreColorByValue(overallScore.value))
const scoreGradient = computed(() => {
  const color = scoreColor.value
  return `linear-gradient(90deg, ${color}ee, ${color}88)`
})

const normalizedMetrics = computed(() =>
  (props.postureMetrics?.metrics || []).map((metric) => {
    const score = Math.round(Number(metric?.score || 0))
    const levelKey = normalizeLevel(metric?.level, score)
    const levelMeta = LEVEL_META[levelKey]
    const iconKey = METRIC_ICON_KEYS[metric?.name] || 'default'

    return {
      ...metric,
      score,
      levelKey,
      levelLabel: levelMeta.label,
      levelTagType: levelMeta.tag,
      ringColor: scoreColorByValue(score),
      iconShapes: ICON_SHAPES[iconKey] || ICON_SHAPES.default
    }
  })
)

function scoreColorByValue(score) {
  if (score >= 85) return '#22c55e'
  if (score >= 70) return settingsStore.isDark ? '#f87171' : '#3b82f6'
  if (score >= 55) return '#f59e0b'
  return '#ef4444'
}

function normalizeLevel(level, score) {
  const text = String(level || '').trim().toLowerCase()
  if (text.includes('优') || text.includes('great') || text.includes('excellent')) return 'great'
  if (text.includes('良') || text.includes('good')) return 'good'
  if (text.includes('一') || text.includes('fair') || text.includes('medium')) return 'fair'
  if (text.includes('改') || text.includes('poor') || text.includes('warning')) return 'poor'

  if (score >= 85) return 'great'
  if (score >= 70) return 'good'
  if (score >= 55) return 'fair'
  return 'poor'
}
</script>

<style scoped lang="scss">
.posture-metrics {
  --pm-surface: rgba(255, 255, 255, 0.95);
  --pm-card: rgba(248, 250, 252, 0.72);
  --pm-bar: rgba(241, 245, 249, 0.88);
  --pm-border: rgba(191, 219, 254, 0.4);
  --pm-card-border: rgba(148, 163, 184, 0.2);
  --pm-title: #1e293b;
  --pm-text: #334155;
  --pm-muted: #64748b;
  --pm-soft: #94a3b8;
  --pm-ring: rgba(148, 163, 184, 0.2);
  --pm-icon-bg: rgba(59, 130, 246, 0.12);
  --pm-icon-fg: #2563eb;
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: 20px;
  border-radius: 12px;
  background: var(--pm-surface);
  backdrop-filter: blur(8px);
  border: 1px solid var(--pm-border);
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 16px;
  font-size: 16px;
  font-weight: 600;
  color: var(--pm-title);
}

.overall-score-bar {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 20px;
  padding: 14px 16px;
  border-radius: 12px;
  background: var(--pm-bar);
  border: 1px solid var(--pm-card-border);
}

.score-main {
  flex: 1;
}

.score-label {
  margin-bottom: 8px;
  font-size: 13px;
  color: var(--pm-muted);
}

.score-track {
  height: 8px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.18);
  overflow: hidden;
}

.score-fill {
  height: 100%;
  border-radius: inherit;
  transition: width 0.8s cubic-bezier(0.4, 0, 0.2, 1);
}

.score-value {
  min-width: 42px;
  font-size: 22px;
  font-weight: 800;
  text-align: right;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-right: 4px;
  align-content: start;
}

.metric-card {
  padding: 14px;
  border-radius: 14px;
  border: 1px solid var(--pm-card-border);
  background: var(--pm-card);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.metric-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 22px rgba(148, 163, 184, 0.12);
}

.metric-card.level-great { border-left: 3px solid #22c55e; }
.metric-card.level-good { border-left: 3px solid #3b82f6; }
.metric-card.level-fair { border-left: 3px solid #f59e0b; }
.metric-card.level-poor { border-left: 3px solid #ef4444; }

.metric-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.metric-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  border-radius: 999px;
  background: var(--pm-icon-bg);
  color: var(--pm-icon-fg);
}

.metric-icon-svg {
  width: 15px;
  height: 15px;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.metric-label {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--pm-text);
}

.metric-body {
  display: flex;
  gap: 12px;
}

.metric-score-ring {
  position: relative;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
}

.ring-svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.ring-bg {
  fill: none;
  stroke: var(--pm-ring);
  stroke-width: 3;
}

.ring-fill {
  fill: none;
  stroke-width: 3;
  stroke-linecap: round;
  transition: stroke-dasharray 0.8s ease;
}

.ring-text {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  color: var(--pm-text);
}

.metric-detail {
  flex: 1;
  min-width: 0;
}

.metric-reference {
  margin-bottom: 6px;
  font-size: 11px;
  line-height: 1.45;
  color: var(--pm-soft);
}

.metric-suggestion {
  font-size: 12px;
  line-height: 1.55;
  color: var(--pm-muted);
}

@media (max-width: 768px) {
  .metrics-grid {
    grid-template-columns: 1fr;
  }
}

:global(html.dark) .posture-metrics,
:global(html.theme-dark) .posture-metrics,
:global(body.dark) .posture-metrics,
:global(body.theme-dark) .posture-metrics,
:global(.dark) .posture-metrics,
:global(.theme-dark) .posture-metrics {
  --pm-surface: linear-gradient(160deg, rgba(8, 9, 11, 0.96), rgba(18, 18, 22, 0.92));
  --pm-card: rgba(17, 17, 21, 0.88);
  --pm-bar: rgba(17, 17, 21, 0.9);
  --pm-border: rgba(248, 113, 113, 0.14);
  --pm-card-border: rgba(248, 113, 113, 0.12);
  --pm-title: #ffffff;
  --pm-text: #ffffff;
  --pm-muted: rgba(255, 255, 255, 0.92);
  --pm-soft: rgba(255, 255, 255, 0.72);
  --pm-ring: rgba(255, 255, 255, 0.14);
  --pm-icon-bg: rgba(248, 113, 113, 0.16);
  --pm-icon-fg: #fca5a5;
}

:global(html.dark) .posture-metrics .metric-card.level-good,
:global(html.theme-dark) .posture-metrics .metric-card.level-good,
:global(body.dark) .posture-metrics .metric-card.level-good,
:global(body.theme-dark) .posture-metrics .metric-card.level-good,
:global(.dark) .posture-metrics .metric-card.level-good,
:global(.theme-dark) .posture-metrics .metric-card.level-good {
  border-left-color: #f87171;
}
</style>
