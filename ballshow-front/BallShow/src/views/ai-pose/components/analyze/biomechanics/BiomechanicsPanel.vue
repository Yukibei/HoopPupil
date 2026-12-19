<template>
  <section class="biomechanics-panel">
    <div class="panel-header">
      <div>
        <p class="panel-eyebrow">3D 姿态 / 生物力学增强区</p>
        <h4 class="panel-title">{{ title }}</h4>
      </div>
      <div class="panel-badges">
        <span class="mode-badge">{{ modeLabel }}</span>
        <span class="depth-badge" :class="{ 'depth-badge--soft': !biomechanics?.hasDepth }">
          {{ biomechanics?.hasDepth ? '真实深度' : '2D 补深度' }}
        </span>
      </div>
    </div>

    <div class="panel-content">
      <div class="canvas-column">
        <SkeletonCanvas
          render-mode="3d"
          :keypoints3d="biomechanics?.keypoints3d || []"
          :width="360"
          :height="250"
          fallback-title="3D Pose"
        />

        <div class="stat-strip">
          <article class="stat-card">
            <span class="stat-label">峰值速度</span>
            <strong class="stat-value">{{ formatMetric(biomechanics?.velocity?.peakVelocityValue) }}</strong>
          </article>
          <article class="stat-card">
            <span class="stat-label">峰值加速度</span>
            <strong class="stat-value">{{ formatMetric(biomechanics?.velocity?.peakAccelerationValue) }}</strong>
          </article>
          <article class="stat-card">
            <span class="stat-label">关键关节</span>
            <strong class="stat-value">{{ biomechanics?.jointAngles?.length || 0 }}</strong>
          </article>
        </div>
      </div>

      <div class="detail-column">
        <div class="curve-card">
          <div class="detail-heading">动力学曲线</div>
          <svg v-if="curveSeries.length" viewBox="0 0 320 150" class="curve-svg" role="img" aria-label="动力学曲线">
            <path
              v-for="series in curveSeries"
              :key="series.name"
              :d="series.path"
              :stroke="series.color"
              fill="none"
              stroke-width="3"
              stroke-linecap="round"
            />
          </svg>
          <div v-else class="curve-empty">当前模式暂未形成连续曲线</div>
          <div class="curve-legend">
            <span v-for="series in curveSeries" :key="series.name" class="legend-item">
              <i class="legend-dot" :style="{ backgroundColor: series.color }"></i>
              {{ series.label }}
            </span>
          </div>
        </div>

        <div class="angles-card">
          <div class="detail-heading">关节角摘要</div>
          <div class="angles-grid">
            <article v-for="joint in topAngles" :key="joint.jointName" class="angle-item">
              <span class="angle-label">{{ joint.label }}</span>
              <strong class="angle-value">{{ joint.value.toFixed(1) }}°</strong>
            </article>
          </div>
        </div>

        <div class="insight-card">
          <div class="detail-heading">动作提示</div>
          <article v-for="(insight, index) in insightList" :key="index" class="insight-item">
            <span class="insight-title">{{ insight.title }}</span>
            <p class="insight-detail">{{ insight.detail }}</p>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import SkeletonCanvas from '../../SkeletonCanvas.vue'

const props = defineProps({
  title: { type: String, default: '生物力学结果区' },
  biomechanics: { type: Object, default: null }
})

const CURVE_COLORS = ['#38bdf8', '#60a5fa', '#f97316']
const JOINT_LABELS = {
  right_elbow: '主肘',
  right_shoulder: '主肩',
  right_knee: '主膝'
}

const modeLabel = computed(() => (props.biomechanics?.mode === 'sequence' ? '序列模式' : '单帧模式'))
const topAngles = computed(() => (props.biomechanics?.jointAngles || []).slice(0, 6))
const insightList = computed(() => (props.biomechanics?.insights || []).slice(0, 3))

const curveSeries = computed(() => {
  const timestamps = props.biomechanics?.dynamics?.timestamps || []
  const jointAngles = props.biomechanics?.dynamics?.jointAngles || {}
  return Object.entries(jointAngles)
    .filter(([, values]) => Array.isArray(values) && values.length > 1)
    .slice(0, 3)
    .map(([name, values], index) => ({
      name,
      label: JOINT_LABELS[name] || name,
      color: CURVE_COLORS[index % CURVE_COLORS.length],
      path: buildCurvePath(values, timestamps.length)
    }))
})

function formatMetric(value) {
  const numeric = Number(value || 0)
  return numeric > 0 ? numeric.toFixed(2) : '--'
}

function buildCurvePath(values, sampleCount) {
  const chartWidth = 300
  const chartHeight = 120
  const maxValue = Math.max(...values, 1)
  const minValue = Math.min(...values, 0)
  const range = Math.max(1, maxValue - minValue)

  return values.map((value, index) => {
    const x = 10 + (chartWidth * index / Math.max(1, sampleCount - 1))
    const y = 130 - (((value - minValue) / range) * chartHeight + 10)
    return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
  }).join(' ')
}
</script>

<style scoped lang="scss">
.biomechanics-panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 22px;
  border-radius: 18px;
  border: 1px solid rgba(191, 219, 254, 0.88);
  background: linear-gradient(155deg, rgba(255, 255, 255, 0.97), rgba(239, 246, 255, 0.92));
  box-shadow: 0 16px 36px rgba(148, 163, 184, 0.2);
}

.panel-header,
.panel-content,
.stat-strip,
.angles-grid,
.panel-badges,
.curve-legend {
  display: flex;
}

.panel-header,
.panel-content {
  justify-content: space-between;
  gap: 18px;
}

.panel-eyebrow { margin: 0 0 6px; font-size: 12px; color: #64748b; letter-spacing: 0.08em; text-transform: uppercase; }
.panel-title { margin: 0; font-size: 20px; color: #0f172a; }
.panel-badges { align-items: flex-start; gap: 10px; }
.mode-badge, .depth-badge { padding: 8px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; }
.mode-badge { background: rgba(59, 130, 246, 0.12); color: #1d4ed8; }
.depth-badge { background: rgba(14, 165, 233, 0.12); color: #0369a1; }
.depth-badge--soft { background: rgba(249, 115, 22, 0.12); color: #c2410c; }
.canvas-column { flex: 0 0 42%; display: flex; flex-direction: column; gap: 14px; }
.detail-column { flex: 1; display: grid; gap: 14px; min-width: 0; }
.stat-strip { gap: 12px; }
.stat-card, .curve-card, .angles-card, .insight-card {
  border-radius: 16px;
  border: 1px solid rgba(191, 219, 254, 0.72);
  background: rgba(255, 255, 255, 0.74);
}
.stat-card { flex: 1; padding: 12px 14px; }
.stat-label { display: block; font-size: 12px; color: #64748b; margin-bottom: 6px; }
.stat-value { font-size: 18px; color: #0f172a; }
.detail-heading { margin-bottom: 12px; font-size: 14px; font-weight: 700; color: #1e293b; }
.curve-card, .angles-card, .insight-card { padding: 16px; }
.curve-svg { width: 100%; height: 150px; }
.curve-empty { min-height: 120px; display: grid; place-items: center; color: #94a3b8; }
.curve-legend { flex-wrap: wrap; gap: 10px; margin-top: 10px; }
.legend-item { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: #475569; }
.legend-dot { width: 10px; height: 10px; border-radius: 999px; display: inline-block; }
.angles-grid { flex-wrap: wrap; gap: 10px; }
.angle-item { min-width: calc(50% - 5px); padding: 12px; border-radius: 14px; background: rgba(239, 246, 255, 0.9); }
.angle-label { display: block; margin-bottom: 4px; color: #475569; font-size: 12px; }
.angle-value { color: #0f172a; font-size: 18px; }
.insight-item + .insight-item { margin-top: 10px; }
.insight-title { display: block; margin-bottom: 4px; font-size: 13px; font-weight: 700; color: #0f172a; }
.insight-detail { margin: 0; font-size: 13px; line-height: 1.6; color: #475569; }

:global(html.dark) .biomechanics-panel,
:global(html.theme-dark) .biomechanics-panel,
:global(body.dark) .biomechanics-panel,
:global(body.theme-dark) .biomechanics-panel,
:global(.dark) .biomechanics-panel,
:global(.theme-dark) .biomechanics-panel {
  border-color: rgba(127, 29, 29, 0.42);
  background: linear-gradient(155deg, rgba(17, 24, 39, 0.94), rgba(30, 41, 59, 0.92));
}

:global(html.dark) .biomechanics-panel :is(.panel-title, .stat-value, .detail-heading, .angle-value, .insight-title),
:global(html.theme-dark) .biomechanics-panel :is(.panel-title, .stat-value, .detail-heading, .angle-value, .insight-title),
:global(body.dark) .biomechanics-panel :is(.panel-title, .stat-value, .detail-heading, .angle-value, .insight-title),
:global(body.theme-dark) .biomechanics-panel :is(.panel-title, .stat-value, .detail-heading, .angle-value, .insight-title),
:global(.dark) .biomechanics-panel :is(.panel-title, .stat-value, .detail-heading, .angle-value, .insight-title),
:global(.theme-dark) .biomechanics-panel :is(.panel-title, .stat-value, .detail-heading, .angle-value, .insight-title) {
  color: #f8fafc;
}

:global(html.dark) .biomechanics-panel :is(.panel-eyebrow, .stat-label, .legend-item, .angle-label, .insight-detail),
:global(html.theme-dark) .biomechanics-panel :is(.panel-eyebrow, .stat-label, .legend-item, .angle-label, .insight-detail),
:global(body.dark) .biomechanics-panel :is(.panel-eyebrow, .stat-label, .legend-item, .angle-label, .insight-detail),
:global(body.theme-dark) .biomechanics-panel :is(.panel-eyebrow, .stat-label, .legend-item, .angle-label, .insight-detail),
:global(.dark) .biomechanics-panel :is(.panel-eyebrow, .stat-label, .legend-item, .angle-label, .insight-detail),
:global(.theme-dark) .biomechanics-panel :is(.panel-eyebrow, .stat-label, .legend-item, .angle-label, .insight-detail) {
  color: rgba(226, 232, 240, 0.78);
}

:global(html.dark) .biomechanics-panel :is(.stat-card, .curve-card, .angles-card, .insight-card, .angle-item),
:global(html.theme-dark) .biomechanics-panel :is(.stat-card, .curve-card, .angles-card, .insight-card, .angle-item),
:global(body.dark) .biomechanics-panel :is(.stat-card, .curve-card, .angles-card, .insight-card, .angle-item),
:global(body.theme-dark) .biomechanics-panel :is(.stat-card, .curve-card, .angles-card, .insight-card, .angle-item),
:global(.dark) .biomechanics-panel :is(.stat-card, .curve-card, .angles-card, .insight-card, .angle-item),
:global(.theme-dark) .biomechanics-panel :is(.stat-card, .curve-card, .angles-card, .insight-card, .angle-item) {
  border-color: rgba(127, 29, 29, 0.36);
  background: rgba(15, 23, 42, 0.56);
}

@media (max-width: 1200px) {
  .panel-content { flex-direction: column; }
  .canvas-column { flex-basis: auto; }
}
</style>
