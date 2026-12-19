<template>
  <div class="scout-dashboard">
    <!-- 顶部：综合评分 -->
    <div class="overall-section">
      <div class="overall-score-ring">
        <svg viewBox="0 0 120 120" class="ring-svg">
          <circle cx="60" cy="60" r="52" class="ring-track" />
          <circle cx="60" cy="60" r="52" class="ring-fill" :stroke-dasharray="ringDash" :style="{ stroke: gradeColor }" />
        </svg>
        <div class="ring-center">
          <span class="big-score">{{ overallScore.toFixed(0) }}</span>
          <span class="grade-label" :style="{ color: gradeColor }">{{ gradeLetter }}</span>
        </div>
      </div>
      <div class="overall-text">
        <h3 class="overall-title">综合评估</h3>
        <p class="overall-desc">基于身体素质、技术水平、球风特征和球场表现四个维度的综合评分</p>
      </div>
    </div>

    <!-- 中部：四维度评分 + 雷达图 -->
    <el-row :gutter="20" class="mid-section">
      <el-col :span="12">
        <div class="dim-bars">
          <div v-for="dim in dimensionList" :key="dim.key" class="dim-bar-item">
            <div class="dim-bar-header">
              <span class="dim-name">{{ dim.label }}</span>
              <span class="dim-weight">权重 {{ dim.weight }}%</span>
            </div>
            <el-progress :percentage="Math.round(dim.score)" :stroke-width="12"
              :color="barColor(dim.score)" :show-text="false" />
            <span class="dim-val">{{ dim.score.toFixed(1) }}</span>
          </div>
        </div>
      </el-col>
      <el-col :span="12">
        <div v-if="hasRadarData" ref="radarRef" class="radar-chart"></div>
        <div v-else class="radar-chart radar-chart--empty">
          <el-empty description="暂无可绘制的维度数据" :image-size="52" />
        </div>
      </el-col>
    </el-row>

    <!-- 底部：身体特征 -->
    <el-row v-if="report.bodyEstimation" :gutter="20" class="bottom-section">
      <el-col :span="24">
        <BodyFeaturePanel :estimation="report.bodyEstimation" />
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import BodyFeaturePanel from './BodyFeaturePanel.vue'

const props = defineProps({
  report: { type: Object, default: () => ({}) }
})

const radarRef = ref(null)
let chart = null

const overallScore = computed(() => props.report.overallScore ?? 0)
const gradeLetter = computed(() => {
  const s = overallScore.value
  if (s >= 90) return 'S'
  if (s >= 80) return 'A'
  if (s >= 70) return 'B'
  if (s >= 60) return 'C'
  return 'D'
})
const gradeColor = computed(() => {
  const g = gradeLetter.value
  if (g === 'S') return '#f59e0b'
  if (g === 'A') return '#10b981'
  if (g === 'B') return '#3b82f6'
  if (g === 'C') return '#f97316'
  return '#ef4444'
})
const ringDash = computed(() => {
  const pct = Math.min(100, overallScore.value)
  const circ = 2 * Math.PI * 52
  return `${(pct / 100) * circ} ${circ}`
})

const dimensionList = computed(() => {
  const d = props.report.dimensions || {}
  return [
    { key: 'body', label: '身体素质', score: d.body ?? 0, weight: d.bodyWeight ?? 25 },
    { key: 'tech', label: '技术水平', score: d.tech ?? 0, weight: d.techWeight ?? 30 },
    { key: 'style', label: '球风特征', score: d.style ?? 0, weight: d.styleWeight ?? 20 },
    { key: 'court', label: '球场表现', score: d.court ?? 0, weight: d.courtWeight ?? 25 }
  ]
})

const hasRadarData = computed(() => dimensionList.value.some((d) => Number(d.score) > 0))

function barColor(score) {
  if (score >= 80) return '#10b981'
  if (score >= 60) return '#3b82f6'
  return '#f59e0b'
}

function renderRadar() {
  if (!chart || !hasRadarData.value) return
  const dims = dimensionList.value
  chart.setOption({
    backgroundColor: 'transparent',
    radar: {
      indicator: dims.map(d => ({ name: d.label, max: 100 })),
      shape: 'polygon', radius: '70%',
      axisName: { color: 'var(--bs-text-secondary)', fontSize: 12 },
      splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.3)' } },
      splitArea: { show: false },
      axisLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.3)' } }
    },
    series: [{ type: 'radar', data: [{
      value: dims.map(d => d.score), name: '综合评分',
      areaStyle: { color: new echarts.graphic.RadialGradient(0.5, 0.5, 1, [
        { offset: 0, color: 'rgba(59,130,246,0.35)' }, { offset: 1, color: 'rgba(59,130,246,0.05)' }
      ]) },
      lineStyle: { color: '#3b82f6', width: 2 },
      itemStyle: { color: '#60a5fa' }
    }] }]
  }, true)
}

function handleResize() { chart?.resize() }

watch(() => props.report, async () => {
  await nextTick()
  if (hasRadarData.value && radarRef.value && !chart) {
    chart = echarts.init(radarRef.value)
  }
  if (!hasRadarData.value && chart) {
    chart.dispose()
    chart = null
    return
  }
  renderRadar()
}, { deep: true })
onMounted(() => {
  if (radarRef.value && hasRadarData.value) { chart = echarts.init(radarRef.value); renderRadar() }
  window.addEventListener('resize', handleResize)
})
onUnmounted(() => { window.removeEventListener('resize', handleResize); chart?.dispose() })
</script>

<style scoped>
.scout-dashboard {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* 顶部 - 综合评分区域 */
.overall-section {
  display: flex;
  align-items: center;
  gap: 28px;
  padding: 28px;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: 16px;
  transition: all 0.3s ease;
}

.overall-section:hover {
  border-color: var(--bs-primary);
  box-shadow: var(--bs-shadow-glow-primary);
}

.overall-score-ring {
  position: relative;
  width: 120px;
  height: 120px;
  flex-shrink: 0;
}

.ring-svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.ring-track {
  fill: none;
  stroke: var(--bs-border);
  stroke-width: 8;
}

.ring-fill {
  fill: none;
  stroke-width: 8;
  stroke-linecap: round;
  transition: stroke-dasharray 0.8s ease;
}

.ring-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.big-score {
  font-size: 36px;
  font-weight: 800;
  color: var(--bs-text-primary);
  line-height: 1;
}

.grade-label {
  font-size: 18px;
  font-weight: 800;
  margin-top: 4px;
}

.overall-title {
  margin: 0 0 8px;
  font-size: 20px;
  font-weight: 700;
  color: var(--bs-text-primary);
}

.overall-desc {
  margin: 0;
  font-size: 13px;
  color: var(--bs-text-secondary);
  line-height: 1.6;
}

/* 中部 */
.mid-section {
  margin-top: 0;
}

.dim-bars {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: 16px;
  height: 100%;
  transition: all 0.3s ease;
}

.dim-bars:hover {
  border-color: var(--bs-primary-light);
}

.dim-bar-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.dim-bar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.dim-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

.dim-weight {
  font-size: 12px;
  color: var(--bs-text-tertiary);
}

.dim-val {
  font-size: 13px;
  font-weight: 700;
  color: var(--bs-text-secondary);
  text-align: right;
}

.radar-chart {
  width: 100%;
  height: 350px;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: 16px;
}

.radar-chart--empty {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 底部 */
.bottom-section :deep(.body-feature-panel) {
  height: 100%;
}
</style>
