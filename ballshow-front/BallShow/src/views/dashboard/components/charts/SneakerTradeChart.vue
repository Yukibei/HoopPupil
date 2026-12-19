<template>
  <div class="sneaker-trade-card" :class="{ 'light-card': !isDark }">
    <div class="panel-header">
      <div class="panel-icon">
        <el-icon><ShoppingCart /></el-icon>
      </div>
      <span class="panel-title">球鞋交易趋势</span>
      <span class="panel-subtitle">近 7 日成交额 / 成交笔数</span>
    </div>
    <div ref="chartRef" class="chart-box"></div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { ShoppingCart } from '@element-plus/icons-vue'

const props = defineProps({
  trades: { type: Array, default: () => [] },
  isDark: { type: Boolean, default: true }
})

const chartRef = ref(null)
let chart = null

const fallbackData = [
  { date: '周一', amount: 18, count: 2 },
  { date: '周二', amount: 24, count: 3 },
  { date: '周三', amount: 21, count: 3 },
  { date: '周四', amount: 30, count: 4 },
  { date: '周五', amount: 42, count: 5 },
  { date: '周六', amount: 55, count: 6 },
  { date: '周日', amount: 38, count: 4 }
]

function formatDateLabel(value) {
  if (!value) return ''
  const date = String(value)
  return date.length >= 10 ? date.slice(5, 10) : date
}

function getData() {
  if (props.trades && props.trades.length) {
    return props.trades.map((item) => ({
      date: formatDateLabel(item.trade_date || item.tradeDate || item.date || item.day || ''),
      amount: Number(item.trade_amount || item.tradeAmount || item.amount || item.value || item.total) || 0,
      count: Number(item.trade_count || item.tradeCount || item.count) || 0
    }))
  }
  return fallbackData
}

function buildColors() {
  if (props.isDark) {
    return {
      bg: 'rgba(15,15,25,0.95)',
      border: 'rgba(148,163,184,0.4)',
      text: '#e5e7eb',
      textSub: '#9ca3af',
      line: '#f97373',
      bar: 'rgba(253,186,116,0.78)',
      areaTop: 'rgba(248,113,113,0.35)',
      areaBottom: 'rgba(15,15,25,0.02)'
    }
  }
  return {
    bg: 'rgba(255,255,255,0.98)',
    border: 'rgba(148,163,184,0.4)',
    text: '#111827',
    textSub: '#6b7280',
    line: '#2563eb',
    bar: 'rgba(59,130,246,0.42)',
    areaTop: 'rgba(59,130,246,0.25)',
    areaBottom: 'rgba(255,255,255,0.02)'
  }
}

function renderChart() {
  if (!chart || !chartRef.value) return

  const data = getData()
  const colors = buildColors()

  chart.setOption(
    {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: colors.bg,
        borderColor: colors.border,
        textStyle: { color: colors.text, fontSize: 12 },
        axisPointer: {
          type: 'line',
          lineStyle: { color: colors.line, width: 1, type: 'dashed' }
        },
        formatter: (params) => {
          const amount = params.find((item) => item.seriesName === '成交额')
          const count = params.find((item) => item.seriesName === '成交笔数')
          return `<div style="font-weight:600;margin-bottom:4px;">${params[0]?.name || ''}</div>
                  <div>成交额：<span style="color:${colors.line};font-weight:700;">${amount?.value ?? 0}</span> 元</div>
                  <div>成交笔数：<span style="color:${colors.bar};font-weight:700;">${count?.value ?? 0}</span> 笔</div>`
        }
      },
      grid: { left: 40, right: 40, top: 24, bottom: 20 },
      xAxis: {
        type: 'category',
        data: data.map((item) => item.date),
        boundaryGap: true,
        axisLine: { lineStyle: { color: 'rgba(148,163,184,0.4)' } },
        axisTick: { show: false },
        axisLabel: { color: colors.textSub, fontSize: 11 }
      },
      yAxis: [
        {
          type: 'value',
          axisLine: { show: false },
          axisTick: { show: false },
          splitLine: { lineStyle: { color: 'rgba(148,163,184,0.22)', type: 'dashed' } },
          axisLabel: { color: colors.textSub, fontSize: 11 }
        },
        {
          type: 'value',
          axisLine: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { color: colors.textSub, fontSize: 11 }
        }
      ],
      series: [
        {
          name: '成交笔数',
          type: 'bar',
          yAxisIndex: 1,
          barWidth: 12,
          data: data.map((item) => item.count),
          itemStyle: {
            color: colors.bar,
            borderRadius: [6, 6, 0, 0]
          }
        },
        {
          name: '成交额',
          type: 'line',
          data: data.map((item) => item.amount),
          smooth: 0.4,
          symbol: 'circle',
          symbolSize: 6,
          showSymbol: true,
          lineStyle: {
            width: 3,
            color: colors.line
          },
          itemStyle: {
            color: colors.line,
            borderColor: '#0b1022',
            borderWidth: 1.5
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: colors.areaTop },
              { offset: 1, color: colors.areaBottom }
            ])
          }
        }
      ]
    },
    true
  )
}

function initChart() {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)
  renderChart()
}

function handleResize() {
  chart?.resize()
}

watch(
  () => [props.trades, props.isDark],
  () => {
    nextTick(renderChart)
  },
  { deep: true }
)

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
.sneaker-trade-card {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 18px 20px 24px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
  min-height: 280px;
}

.sneaker-trade-card:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255, 255, 255, 0.12);
}

.light-card.sneaker-trade-card {
  background: var(--bs-bg-dark);
  border-color: var(--bs-border);
}

.panel-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.panel-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.22), rgba(248, 113, 113, 0.1));
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fecaca;
}

.panel-icon :deep(svg) {
  width: 18px;
  height: 18px;
}

.light-card .panel-icon {
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.18), rgba(59, 130, 246, 0.08));
  color: var(--bs-primary);
}

.panel-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

.panel-subtitle {
  margin-left: auto;
  font-size: 11px;
  color: var(--bs-text-tertiary);
}

.chart-box {
  width: 100%;
  height: 220px;
  margin-top: 12px;
}
</style>
