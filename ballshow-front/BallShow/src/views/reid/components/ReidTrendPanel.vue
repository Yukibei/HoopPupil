<template>
  <div class="trend-panel bs-card">
    <div class="panel-header">
      <div class="panel-copy">
        <span class="panel-title">{{ copy.title }}</span>
        <span class="panel-subtitle">{{ copy.subtitle }}</span>
      </div>
      <div class="panel-stats">
        <span class="panel-stat">
          <em>{{ copy.peakLabel }}</em>
          <strong>{{ peakText }}</strong>
        </span>
        <span class="panel-stat">
          <em>{{ copy.averageLabel }}</em>
          <strong>{{ averageText }}</strong>
        </span>
        <span class="panel-stat">
          <em>{{ copy.gapLabel }}</em>
          <strong>{{ gapText }}</strong>
        </span>
      </div>
    </div>
    <div ref="chartRef" class="chart-box"></div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  data: { type: Array, default: () => [] },
  isDark: { type: Boolean, default: true }
})

const copy = {
  title: '\u68C0\u7D22\u8D8B\u52BF',
  subtitle: '\u7528\u66F4\u5E73\u6ED1\u7684\u53CC\u66F2\u7EBF\u5C55\u793A\u603B\u68C0\u7D22\u4E0E\u6210\u529F\u547D\u4E2D',
  peakLabel: '\u5CF0\u503C',
  averageLabel: '\u5747\u503C',
  gapLabel: '\u5DEE\u503C',
  totalSeries: '\u603B\u68C0\u7D22',
  successSeries: '\u6210\u529F\u547D\u4E2D',
  averageUnit: '/ \u5929'
}

const chartRef = ref(null)
let chart = null

const normalizedData = computed(() => (props.data || []).map((item) => {
  const total = Number(item.count || 0)
  const success = Number(item.successCount || 0)
  return {
    date: item.date || item.day || '--',
    total,
    success
  }
}))

const peakItem = computed(() => normalizedData.value.reduce((best, item) => (
  item.total > (best?.total ?? -1) ? item : best
), null))

const peakText = computed(() => {
  if (!peakItem.value) return '--'
  return `${peakItem.value.date} / ${peakItem.value.total}`
})

const averageText = computed(() => {
  if (!normalizedData.value.length) return '--'
  const total = normalizedData.value.reduce((sum, item) => sum + item.total, 0)
  return `${Math.round(total / normalizedData.value.length)} ${copy.averageUnit}`
})

const gapText = computed(() => {
  if (!normalizedData.value.length) return '--'
  const total = normalizedData.value.reduce((sum, item) => sum + item.total, 0)
  const success = normalizedData.value.reduce((sum, item) => sum + item.success, 0)
  return `${Math.max(0, total - success)}`
})

const palette = computed(() => (
  props.isDark
    ? {
        total: '#f8fafc',
        totalGlow: 'rgba(248,250,252,0.12)',
        success: '#fb7185',
        successGlow: 'rgba(251,113,133,0.14)',
        grid: 'rgba(255,255,255,0.08)',
        axis: '#94a3b8',
        legend: '#e2e8f0'
      }
    : {
        total: '#1f2937',
        totalGlow: 'rgba(31,41,55,0.10)',
        success: '#a7c7df',
        successGlow: 'rgba(167,199,223,0.20)',
        grid: 'rgba(15,23,42,0.08)',
        axis: '#64748b',
        legend: '#334155'
      }
))

function renderChart() {
  if (!chart) return
  const data = normalizedData.value
  const colors = palette.value
  const totals = data.map((item) => item.total)
  const successes = data.map((item) => item.success)
  const merged = totals.concat(successes)
  const minValue = merged.length ? Math.min(...merged) : 0
  const maxValue = merged.length ? Math.max(...merged) : 0
  const pad = Math.max(2, Math.round((maxValue - minValue || maxValue || 10) * 0.2))
  const focusIndex = Math.max(0, data.length - 2)

  chart.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: props.isDark ? 'rgba(15,23,42,0.9)' : 'rgba(255,255,255,0.96)',
      borderColor: props.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)',
      textStyle: {
        color: props.isDark ? '#f8fafc' : '#0f172a'
      }
    },
    legend: {
      top: 0,
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      textStyle: { color: colors.legend }
    },
    grid: { left: 26, right: 18, top: 34, bottom: 18, containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: data.map((item) => item.date),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: colors.axis,
        margin: 14
      }
    },
    yAxis: {
      type: 'value',
      min: Math.max(0, minValue - pad),
      max: maxValue + pad,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: colors.axis },
      splitLine: {
        lineStyle: {
          color: colors.grid
        }
      }
    },
    series: [
      {
        name: copy.totalSeries,
        type: 'line',
        smooth: 0.58,
        symbol: 'circle',
        symbolSize: 7,
        data: totals,
        lineStyle: {
          width: 5,
          color: colors.total,
          cap: 'round'
        },
        itemStyle: {
          color: colors.total,
          borderColor: props.isDark ? '#0f172a' : '#ffffff',
          borderWidth: 2
        },
        areaStyle: {
          color: colors.totalGlow
        }
      },
      {
        name: copy.successSeries,
        type: 'line',
        smooth: 0.58,
        symbol: 'circle',
        symbolSize: 7,
        data: successes,
        lineStyle: {
          width: 5,
          color: colors.success,
          cap: 'round'
        },
        itemStyle: {
          color: colors.success,
          borderColor: props.isDark ? '#0f172a' : '#ffffff',
          borderWidth: 2
        },
        areaStyle: {
          color: colors.successGlow
        },
        markPoint: {
          symbol: 'circle',
          symbolSize: 18,
          data: data.length ? [{ coord: [data[focusIndex].date, successes[focusIndex]] }] : [],
          itemStyle: {
            color: colors.success,
            borderColor: props.isDark ? '#ffffff' : '#ffffff',
            borderWidth: 6,
            shadowBlur: 16,
            shadowColor: colors.successGlow
          },
          label: { show: false }
        }
      }
    ]
  }, true)
}

function initChart() {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)
  renderChart()
}

function handleResize() {
  chart?.resize()
}

watch(() => [props.data, props.isDark], () => nextTick(renderChart), { deep: true })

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
.trend-panel {
  padding: var(--bs-spacing-lg);
}

.panel-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.panel-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.panel-title {
  font-size: var(--bs-font-lg);
  font-weight: 700;
  color: var(--bs-text-primary);
}

.panel-subtitle {
  font-size: var(--bs-font-xs);
  color: var(--bs-text-tertiary);
}

.panel-stats {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.panel-stat {
  display: inline-flex;
  flex-direction: column;
  gap: 2px;
  min-width: 74px;
  padding: 8px 10px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--bs-primary) 7%, var(--bs-bg-dark-hover));
  border: 1px solid color-mix(in srgb, var(--bs-primary) 10%, var(--bs-border));
}

.panel-stat em {
  font-style: normal;
  font-size: 11px;
  color: var(--bs-text-tertiary);
}

.panel-stat strong {
  color: var(--bs-text-primary);
  font-size: 12px;
  font-weight: 700;
}

.chart-box {
  height: 260px;
}

@media (max-width: 768px) {
  .panel-header {
    flex-direction: column;
  }

  .panel-stats {
    width: 100%;
    justify-content: flex-start;
  }
}
</style>
