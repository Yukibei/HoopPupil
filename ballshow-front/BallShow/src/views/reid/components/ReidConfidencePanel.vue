<template>
  <div class="confidence-panel bs-card">
    <div class="panel-header">
      <div class="panel-copy">
        <span class="panel-title">{{ copy.title }}</span>
        <span class="panel-subtitle">{{ copy.subtitle }}</span>
      </div>
      <div class="panel-stats">
        <span class="panel-stat">
          <em>{{ copy.focusLabel }}</em>
          <strong>{{ focusText }}</strong>
        </span>
        <span class="panel-stat">
          <em>{{ copy.rangeLabel }}</em>
          <strong>{{ rangeText }}</strong>
        </span>
        <span class="panel-stat">
          <em>{{ copy.averageLabel }}</em>
          <strong>{{ averageText }}</strong>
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
  data: { type: Object, default: () => ({ buckets: [] }) },
  isDark: { type: Boolean, default: true }
})

const copy = {
  title: '\u7F6E\u4FE1\u5EA6\u5206\u5E03',
  subtitle: '\u7528\u67D4\u548C\u53E0\u5C42\u80F6\u56CA\u67F1\u663E\u793A\u4E3B\u5BC6\u96C6\u533A\u95F4',
  focusLabel: '\u4E3B\u5BC6\u96C6\u533A',
  rangeLabel: '\u5B9E\u9645\u8303\u56F4',
  averageLabel: '\u5E73\u5747\u503C'
}

const chartRef = ref(null)
let chart = null

const buckets = computed(() => props.data?.buckets || [])
const focusText = computed(() => props.data?.focusLabel || '--')
const rangeText = computed(() => props.data?.rangeLabel || '--')
const averageText = computed(() => props.data?.averageLabel || '--')

const palette = computed(() => (
  props.isDark
    ? {
        outer: 'rgba(248,250,252,0.14)',
        inner: '#fb7185',
        innerSoft: '#fecdd3',
        axis: '#94a3b8',
        grid: 'rgba(255,255,255,0.08)',
        text: '#f8fafc'
      }
    : {
        outer: 'rgba(167,199,223,0.34)',
        inner: '#9fc0dc',
        innerSoft: '#6f97bb',
        axis: '#64748b',
        grid: 'rgba(15,23,42,0.08)',
        text: '#0f172a'
      }
))

function renderChart() {
  if (!chart) return
  const colors = palette.value
  const activeIndex = buckets.value.findIndex((item) => item.label === focusText.value)
  const maxValue = Math.max(1, ...buckets.value.map((item) => item.value || 0))
  const backgroundData = buckets.value.map(() => maxValue)

  chart.setOption({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: props.isDark ? 'rgba(15,23,42,0.9)' : 'rgba(255,255,255,0.96)',
      borderColor: props.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)',
      textStyle: {
        color: props.isDark ? '#f8fafc' : '#0f172a'
      }
    },
    grid: { left: 22, right: 10, top: 18, bottom: 22, containLabel: true },
    xAxis: {
      type: 'category',
      data: buckets.value.map((item) => item.label),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: colors.axis,
        margin: 12,
        interval: 0,
        fontSize: 11
      }
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: colors.axis },
      splitLine: { lineStyle: { color: colors.grid } }
    },
    series: [
      {
        type: 'bar',
        silent: true,
        barWidth: 30,
        barGap: '-100%',
        data: backgroundData,
        itemStyle: {
          color: colors.outer,
          borderRadius: [18, 18, 6, 6]
        },
        z: 1
      },
      {
        type: 'bar',
        barWidth: 18,
        data: buckets.value.map((item, index) => ({
          value: item.value,
          itemStyle: {
            color: index === activeIndex
              ? colors.innerSoft
              : colors.inner,
            borderRadius: [18, 18, 8, 8]
          }
        })),
        label: {
          show: true,
          position: 'top',
          color: colors.text,
          formatter: '{c}'
        },
        z: 2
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
.confidence-panel {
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
  min-width: 82px;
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
