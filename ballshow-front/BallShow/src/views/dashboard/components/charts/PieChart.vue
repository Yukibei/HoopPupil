<template>
  <div class="pie-chart-wrap" :class="{ 'light-card': !isDark }">
    <div class="panel-header">
      <span class="panel-title">{{ title }}</span>
    </div>
    <div ref="pieRef" class="pie-box"></div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  data: { type: Array, default: () => [] },
  title: { type: String, default: '分布统计' },
  isDark: { type: Boolean, default: true },
  /** 大尺寸模式：增加图表与图例间距，避免悬停文字被遮挡 */
  large: { type: Boolean, default: false }
})

const pieRef = ref(null)
let chart = null

function initChart() {
  if (!pieRef.value) return
  chart = echarts.init(pieRef.value)
  renderChart()
}

function renderChart() {
  if (!chart) return

  const data = props.data.map((item, index) => ({
    name: item.name,
    value: item.value
  }))

  const colors = props.isDark
    ? ['#ff4d4d', '#fbbf24', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316']
    : ['#2563eb', '#f59e0b', '#10b981', '#6366f1', '#ec4899', '#14b8a6', '#f97316', '#84cc16']

  const legendBottom = props.large ? 0 : (props.data.length > 6 ? -5 : 0)
  const pieCenterY = props.large ? '40%' : '45%'
  const radius = props.large ? ['40%', '62%'] : ['45%', '70%']

  chart.setOption({
    tooltip: {
      trigger: 'item',
      confine: false,
      backgroundColor: props.isDark ? 'rgba(15,15,25,0.95)' : 'rgba(255,255,255,0.95)',
      borderColor: props.isDark ? 'rgba(255,77,77,0.3)' : 'rgba(37,99,235,0.3)',
      textStyle: {
        color: props.isDark ? '#e2e8f0' : '#1e293b',
        fontSize: 12
      },
      formatter: '{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'horizontal',
      bottom: legendBottom,
      textStyle: {
        color: props.isDark ? '#94a3b8' : '#64748b',
        fontSize: 11
      },
      itemWidth: 12,
      itemHeight: 12,
      itemGap: props.large ? 10 : 8
    },
    series: [{
      type: 'pie',
      radius,
      center: ['50%', pieCenterY],
      avoidLabelOverlap: true,
      itemStyle: {
        borderRadius: 6,
        borderColor: props.isDark ? '#0a0a0f' : '#fff',
        borderWidth: 2
      },
      label: {
        show: false
      },
      emphasis: {
        label: {
          show: true,
          fontSize: 14,
          fontWeight: 'bold',
          color: props.isDark ? '#fff' : '#1e293b'
        },
        itemStyle: {
          shadowBlur: 20,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.3)'
        }
      },
      labelLine: {
        show: false
      },
      data: data.map((item, index) => ({
        ...item,
        itemStyle: {
          color: colors[index % colors.length]
        }
      }))
    }]
  })
}

watch(() => [props.data, props.isDark], () => { nextTick(renderChart) }, { deep: true })

onMounted(() => { initChart() })
onUnmounted(() => { chart?.dispose() })
</script>

<style scoped>
.pie-chart-wrap {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  padding: 16px 20px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
  overflow: visible;
}

.pie-chart-wrap:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255,255,255,0.12);
}

.light-card.pie-chart-wrap {
  background: var(--bs-bg-dark);
  border-color: var(--bs-border);
}

.panel-header {
  margin-bottom: 12px;
}

.panel-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

.pie-box {
  height: 220px;
  width: 100%;
}
</style>
