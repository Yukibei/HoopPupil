<template>
  <div class="trend-chart-wrap" :class="{ 'light-card': !isDark }">
    <div class="chart-header">
      <div class="title-section">
        <div class="chart-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="22,12 18,12 15,21 9,3 6,12 2,12"></polyline>
          </svg>
        </div>
        <span class="chart-title">ReID 检索趋势</span>
      </div>
      <div class="day-tabs">
        <span :class="['tab', { active: days === 7 }]" @click="$emit('changeDays', 7)">
          <span class="tab-num">7</span>
          <span class="tab-label">天</span>
        </span>
        <span :class="['tab', { active: days === 30 }]" @click="$emit('changeDays', 30)">
          <span class="tab-num">30</span>
          <span class="tab-label">天</span>
        </span>
      </div>
    </div>
    <div ref="chartRef" class="chart-box"></div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  trendData: { type: Array, default: () => [] },
  days: { type: Number, default: 7 },
  isDark: { type: Boolean, default: true }
})
defineEmits(['changeDays'])

const chartRef = ref(null)
let chart = null

function initChart() {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)
  renderChart()
}

function renderChart() {
  if (!chart) return
  
  const dates = props.trendData.map(d => d.date?.slice(5) || '')
  const counts = props.trendData.map(d => d.count || 0)
  const successCounts = props.trendData.map(d => d.successCount || 0)
  
  // 主题颜色
  const colors = props.isDark ? {
    bg: 'rgba(15,15,25,0.95)',
    border: 'rgba(255,77,77,0.3)',
    text: '#e2e8f0',
    textMuted: '#94a3b8',
    axis: 'rgba(255,255,255,0.08)',
    splitLine: 'rgba(255,255,255,0.04)',
    primary: '#ff4d4d',
    primaryLight: 'rgba(255,77,77,0.35)',
    success: '#10b981',
    successLight: 'rgba(16,185,129,0.25)'
  } : {
    bg: 'rgba(255,255,255,0.95)',
    border: 'rgba(37,99,235,0.3)',
    text: '#1e293b',
    textMuted: '#64748b',
    axis: 'rgba(0,0,0,0.08)',
    splitLine: 'rgba(0,0,0,0.04)',
    primary: '#2563eb',
    primaryLight: 'rgba(37,99,235,0.2)',
    success: '#10b981',
    successLight: 'rgba(16,185,129,0.15)'
  }
  
  chart.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: colors.bg,
      borderColor: colors.border,
      textStyle: { color: colors.text, fontSize: 12 },
      axisPointer: { type: 'cross', crossStyle: { color: colors.textMuted } }
    },
    legend: {
      data: ['总检索', '成功数'],
      textStyle: { color: colors.textMuted, fontSize: 12 },
      top: 0,
      right: 0,
      icon: 'circle'
    },
    grid: { left: 45, right: 20, top: 40, bottom: 30 },
    xAxis: {
      type: 'category',
      data: dates,
      axisLine: { lineStyle: { color: colors.axis } },
      axisLabel: { color: colors.textMuted, fontSize: 11 },
      axisTick: { show: false }
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: colors.splitLine, type: 'dashed' } },
      axisLabel: { color: colors.textMuted, fontSize: 11 }
    },
    series: [
      {
        name: '总检索',
        type: 'line',
        data: counts,
        smooth: 0.4,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 3, color: colors.primary },
        itemStyle: { color: colors.primary, borderColor: '#fff', borderWidth: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: colors.primaryLight },
            { offset: 1, color: 'rgba(0,0,0,0)' }
          ])
        }
      },
      {
        name: '成功数',
        type: 'line',
        data: successCounts,
        smooth: 0.4,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 3, color: colors.success },
        itemStyle: { color: colors.success, borderColor: '#fff', borderWidth: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: colors.successLight },
            { offset: 1, color: 'rgba(0,0,0,0)' }
          ])
        }
      }
    ]
  }, true)
}

function handleResize() {
  chart?.resize()
}

watch(() => props.trendData, () => {
  nextTick(renderChart)
}, { deep: true })

watch(() => props.isDark, () => {
  nextTick(renderChart)
})

onMounted(() => {
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
})
</script>

<style scoped>
.trend-chart-wrap {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  padding: 24px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.trend-chart-wrap:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255,255,255,0.12);
}

.light-card.trend-chart-wrap:hover {
  box-shadow: 0 4px 16px rgba(0,0,0,0.06), 0 0 10px -6px var(--bs-primary);
}

.light-card {
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
}

.chart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.title-section {
  display: flex;
  align-items: center;
  gap: 12px;
}

.chart-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(255,77,77,0.2), rgba(255,107,53,0.1));
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ff6b6b;
}

.light-card .chart-icon {
  background: linear-gradient(135deg, rgba(37,99,235,0.15), rgba(59,130,246,0.1));
  color: var(--bs-primary);
}

.chart-icon svg {
  width: 20px;
  height: 20px;
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

.day-tabs {
  display: flex;
  gap: 8px;
}

.tab {
  padding: 8px 16px;
  border-radius: 10px;
  font-size: 13px;
  color: #94a3b8;
  cursor: pointer;
  border: 1px solid rgba(255,255,255,0.08);
  transition: all 0.25s;
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.light-card .tab {
  color: var(--bs-text-secondary);
  border-color: var(--bs-border);
  background: var(--bs-bg-dark-hover);
}

.tab:hover {
  color: #e2e8f0;
  border-color: rgba(255,255,255,0.15);
  background: rgba(255,255,255,0.03);
}

.light-card .tab:hover {
  color: var(--bs-text-primary);
}

.tab.active {
  background: linear-gradient(135deg, #ff4d4d, #ff6b53);
  color: #fff;
  border-color: transparent;
  box-shadow: 0 4px 15px rgba(255,77,77,0.4);
}

.light-card .tab.active {
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-accent-gold));
  box-shadow: var(--bs-shadow-glow-primary);
}

.tab-num {
  font-size: 16px;
  font-weight: 700;
}

.tab-label {
  font-size: 11px;
  opacity: 0.8;
}

.chart-box {
  width: 100%;
  height: 300px;
}
</style>
