<template>
  <el-card shadow="hover" class="pk-card">
    <template #header>
      <div class="pk-header">
        <div class="header-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"></polygon>
          </svg>
        </div>
        <span class="header-title">六维能力对比</span>
      </div>
    </template>
    <div ref="chartRef" class="chart-box"></div>
  </el-card>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  playerA: { type: Object, default: () => ({}) },
  playerB: { type: Object, default: () => ({}) }
})

const chartRef = ref(null)
let chart = null

const dims = [
  { key: 'avgPoints', label: '得分', max: 40 },
  { key: 'avgRebounds', label: '篮板', max: 15 },
  { key: 'avgAssists', label: '助攻', max: 15 },
  { key: 'avgSteals', label: '抢断', max: 5 },
  { key: 'avgBlocks', label: '盖帽', max: 5 },
  { key: 'fgPct', label: '命中率', max: 1 }
]

function renderChart() {
  if (!chart) return
  chart.setOption({
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(20,20,30,0.95)',
      borderColor: 'rgba(79,70,229,0.3)',
      textStyle: { color: '#fff' }
    },
    legend: {
      data: [props.playerA.playerName || '球员A', props.playerB.playerName || '球员B'],
      bottom: 8,
      textStyle: { color: '#94a3b8', fontSize: 12 }
    },
    radar: {
      indicator: dims.map(d => ({ name: d.label, max: d.max })),
      shape: 'polygon',
      radius: '68%',
      center: ['50%', '48%'],
      axisName: { color: '#94a3b8', fontSize: 12 },
      splitArea: {
        areaStyle: {
          color: ['rgba(79,70,229,0.03)', 'rgba(79,70,229,0.06)', 'rgba(79,70,229,0.08)', 'rgba(79,70,229,0.1)']
        }
      },
      axisLine: { lineStyle: { color: 'rgba(148,163,184,0.12)' } },
      splitLine: { lineStyle: { color: 'rgba(148,163,184,0.12)' } }
    },
    series: [{
      type: 'radar',
      data: [
        {
          value: dims.map(d => props.playerA[d.key] || 0),
          name: props.playerA.playerName || '球员A',
          lineStyle: { width: 3, color: '#4f46e5' },
          itemStyle: { color: '#4f46e5', borderColor: '#fff', borderWidth: 2 },
          areaStyle: { color: 'rgba(79,70,229,0.24)' }
        },
        {
          value: dims.map(d => props.playerB[d.key] || 0),
          name: props.playerB.playerName || '球员B',
          lineStyle: { width: 3, color: '#ef4444' },
          itemStyle: { color: '#ef4444', borderColor: '#fff', borderWidth: 2 },
          areaStyle: { color: 'rgba(239,68,68,0.25)' }
        }
      ]
    }]
  })
}

function handleResize() { chart?.resize() }

watch([() => props.playerA, () => props.playerB], () => { nextTick(renderChart) }, { deep: true })

onMounted(() => {
  if (chartRef.value) { chart = echarts.init(chartRef.value); renderChart() }
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => { window.removeEventListener('resize', handleResize); chart?.dispose() })
</script>

<style scoped>
.pk-card {
  border-radius: 28px;
  border: 1px solid color-mix(in srgb, var(--bs-border) 82%, transparent);
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--bs-bg-dark) 86%, transparent), color-mix(in srgb, var(--bs-bg-darker) 94%, transparent)),
    linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 6%, transparent), transparent 55%);
  box-shadow: none;
}

.pk-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.header-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(79,70,229,0.18), rgba(129,140,248,0.12));
  display: flex;
  align-items: center;
  justify-content: center;
  color: #818cf8;
}

.header-icon svg { width: 18px; height: 18px; }

.header-title { font-size: 15px; font-weight: 700; color: var(--bs-text-primary); }

.chart-box { width: 100%; height: 350px; min-height: 350px; }
</style>
