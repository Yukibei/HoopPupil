<template>
  <el-card shadow="hover" class="pk-card">
    <template #header>
      <div class="pk-header">
        <div class="header-icon bar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="20" x2="18" y2="10"></line>
            <line x1="12" y1="20" x2="12" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="14"></line>
          </svg>
        </div>
        <span class="header-title">场均数据对比</span>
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

const stats = [
  { key: 'avgPoints', label: '得分', scale: 1 },
  { key: 'avgRebounds', label: '篮板', scale: 1 },
  { key: 'avgAssists', label: '助攻', scale: 1 },
  { key: 'avgSteals', label: '抢断', scale: 1 },
  { key: 'avgBlocks', label: '盖帽', scale: 1 },
  { key: 'fgPct', label: '命中率(%)', scale: 100 }
]

function getVal(player, s) {
  const v = player[s.key]
  if (v == null || v === '') return 0
  const n = Number(v)
  return isNaN(n) ? 0 : n * (s.scale || 1)
}

function renderChart() {
  if (!chart) return
  chart.setOption({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: 'rgba(20,20,30,0.95)',
      borderColor: 'rgba(79,70,229,0.3)',
      textStyle: { color: '#fff' }
    },
    legend: {
      data: [props.playerA.playerName || '球员A', props.playerB.playerName || '球员B'],
      textStyle: { color: '#94a3b8', fontSize: 12 },
      top: 8,
      right: 8
    },
    grid: { left: '2%', right: '2%', bottom: '2%', top: '12%', containLabel: true },
    xAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: 'rgba(148,163,184,0.12)' } },
      splitLine: { lineStyle: { color: 'rgba(148,163,184,0.08)' } },
      axisLabel: { color: '#64748b' }
    },
    yAxis: {
      type: 'category',
      data: stats.map(s => s.label),
      axisLine: { lineStyle: { color: 'rgba(148,163,184,0.12)' } },
      axisLabel: { color: '#94a3b8', fontSize: 13 }
    },
    series: [
      {
        name: props.playerA.playerName || '球员A',
        type: 'bar',
        data: stats.map(s => getVal(props.playerA, s)),
        itemStyle: { color: '#4f46e5', borderRadius: [0, 4, 4, 0] },
        barWidth: 16,
        label: { show: true, position: 'right', color: '#94a3b8', fontSize: 11 }
      },
      {
        name: props.playerB.playerName || '球员B',
        type: 'bar',
        data: stats.map(s => getVal(props.playerB, s)),
        itemStyle: { color: '#ef4444', borderRadius: [0, 4, 4, 0] },
        barWidth: 16,
        label: { show: true, position: 'right', color: '#94a3b8', fontSize: 11 }
      }
    ]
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
    linear-gradient(135deg, color-mix(in srgb, #ef4444 6%, transparent), transparent 55%);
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

.header-icon.bar { background: linear-gradient(135deg, rgba(239,68,68,0.16), rgba(248,113,113,0.12)); color: #f87171; }

.header-icon svg { width: 18px; height: 18px; }

.header-title { font-size: 15px; font-weight: 700; color: var(--bs-text-primary); }

.chart-box { width: 100%; height: 350px; min-height: 350px; }
</style>
