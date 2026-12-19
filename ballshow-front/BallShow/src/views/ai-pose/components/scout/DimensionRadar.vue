<template>
  <div class="dim-radar-wrap">
    <div ref="chartRef" class="dim-radar-chart"></div>
    <div class="legend-bar">
      <span class="legend-item">
        <span class="legend-dot" style="background:#60a5fa"></span> 我
      </span>
      <span class="legend-item">
        <span class="legend-dot" style="background:#34d399"></span> {{ starName || '球星' }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  userScores: { type: Object, default: () => ({ body: 0, tech: 0, style: 0, court: 0 }) },
  starScores: { type: Object, default: () => ({ body: 0, tech: 0, style: 0, court: 0 }) },
  starName: { type: String, default: '' }
})

const chartRef = ref(null)
let chart = null

const DIM_LABELS = [
  { key: 'body', name: '身体素质' },
  { key: 'tech', name: '技术水平' },
  { key: 'style', name: '球风特征' },
  { key: 'court', name: '球场表现' }
]

function renderChart() {
  if (!chart) return
  chart.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(15,15,25,0.95)',
      borderColor: 'rgba(96,165,250,0.3)',
      textStyle: { color: '#94a3b8', fontSize: 12 }
    },
    radar: {
      indicator: DIM_LABELS.map(d => ({ name: d.name, max: 100 })),
      shape: 'polygon', radius: '68%',
      axisName: { color: 'rgba(255,255,255,0.65)', fontSize: 12, fontWeight: 500 },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.08)' } },
      splitArea: { show: false },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } }
    },
    series: [{
      type: 'radar',
      data: [
        {
          value: DIM_LABELS.map(d => props.userScores[d.key] ?? 0),
          name: '我',
          lineStyle: { color: '#3b82f6', width: 2 },
          areaStyle: { color: new echarts.graphic.RadialGradient(0.5, 0.5, 1, [
            { offset: 0, color: 'rgba(59,130,246,0.35)' },
            { offset: 1, color: 'rgba(59,130,246,0.05)' }
          ]) },
          itemStyle: { color: '#60a5fa' }
        },
        {
          value: DIM_LABELS.map(d => props.starScores[d.key] ?? 0),
          name: props.starName || '球星',
          lineStyle: { color: '#10b981', width: 2, type: 'dashed' },
          areaStyle: { color: new echarts.graphic.RadialGradient(0.5, 0.5, 1, [
            { offset: 0, color: 'rgba(16,185,129,0.2)' },
            { offset: 1, color: 'rgba(16,185,129,0.02)' }
          ]) },
          itemStyle: { color: '#34d399' }
        }
      ]
    }]
  }, true)
}

function handleResize() { chart?.resize() }

watch(() => [props.userScores, props.starScores], () => nextTick(renderChart), { deep: true })
onMounted(() => {
  if (chartRef.value) { chart = echarts.init(chartRef.value); renderChart() }
  window.addEventListener('resize', handleResize)
})
onUnmounted(() => { window.removeEventListener('resize', handleResize); chart?.dispose() })
</script>

<style scoped>
.dim-radar-wrap {
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: 16px;
  padding: 20px;
}

.dim-radar-chart {
  width: 100%;
  height: 220px;
}

.legend-bar {
  display: flex;
  justify-content: center;
  gap: 24px;
  margin-top: 8px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--bs-text-secondary);
}

.legend-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}
</style>
