<template>
  <div class="price-trend-wrap">
    <div class="trend-header">
      <h4 class="trend-title">
        <el-icon><TrendCharts /></el-icon>
        价格走势
      </h4>
      <span v-if="isDemo" class="trend-source">演示数据 · 非真实成交</span>
      <div class="trend-range">
        <button
          v-for="r in ranges" :key="r.key"
          :class="['range-pill', { active: range === r.key }]"
          @click="range = r.key; refresh()"
        >{{ r.label }}</button>
      </div>
    </div>

    <!-- 统计玻璃卡片 -->
    <div v-if="tradeData.length" class="stat-cards">
      <div class="stat-card card-current">
        <span class="stat-label">当前均价</span>
        <span class="stat-value">¥{{ stats.current }}</span>
      </div>
      <div class="stat-card card-high">
        <span class="stat-label">最高价</span>
        <span class="stat-value val-high">¥{{ stats.high }}</span>
      </div>
      <div class="stat-card card-low">
        <span class="stat-label">最低价</span>
        <span class="stat-value val-low">¥{{ stats.low }}</span>
      </div>
      <div class="stat-card card-change">
        <span class="stat-label">涨跌幅</span>
        <span class="stat-value" :class="stats.change >= 0 ? 'val-up' : 'val-down'">
          {{ stats.change >= 0 ? '+' : '' }}{{ stats.change }}%
        </span>
      </div>
    </div>

    <!-- ECharts 图表 -->
    <div v-if="!tradeData.length" class="trend-empty">暂无成交记录，暂时无法生成价格走势</div>
    <div v-show="tradeData.length" ref="chartRef" class="trend-chart"></div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { TrendCharts } from '@element-plus/icons-vue'
import { listTrade } from '@/api/market/shoe'

const props = defineProps({
  shoeId: { type: [Number, String], default: null }
})

const chartRef = ref(null)
let chart = null
let resizeObserver = null
const range = ref('30d')
const tradeData = ref([])
const isDemo = ref(true)
const ranges = [
  { key: '7d', label: '7天' },
  { key: '30d', label: '30天' },
  { key: '90d', label: '90天' }
]

const stats = computed(() => {
  const points = tradeData.value
  if (!points.length) return { current: 0, high: 0, low: 0, change: 0 }
  const prices = points.map(p => p.price)
  const current = prices[prices.length - 1]
  const first = prices[0]
  const change = first > 0 ? (((current - first) / first) * 100).toFixed(1) : 0
  return {
    current: current.toFixed(0),
    high: Math.max(...prices).toFixed(0),
    low: Math.min(...prices).toFixed(0),
    change: Number(change)
  }
})

function refresh() {
  const dayMap = { '7d': 7, '30d': 30, '90d': 90 }
  const days = dayMap[range.value] || 30

  const showDemoData = () => {
    tradeData.value = createDemoTrades(days)
    isDemo.value = true
    nextTick(renderChart)
  }

  if (!props.shoeId) {
    showDemoData()
    return
  }

  listTrade({ shoeId: props.shoeId, pageSize: 200 }).then(res => {
    const rows = res.rows || []
    const trades = aggregateTrades(rows, days)
    if (!trades.length) {
      showDemoData()
      return
    }
    tradeData.value = trades
    isDemo.value = false
    nextTick(renderChart)
  }).catch(showDemoData)
}

function createDemoTrades(days) {
  const prices = [1280, 1240, 1260, 1190, 1220, 1160, 1180]
  const pointCount = days <= 7 ? 7 : 6
  const now = new Date()
  return prices.slice(0, pointCount).map((price, index) => {
    const elapsedDays = Math.round((days - 1) * (pointCount - 1 - index) / (pointCount - 1))
    const date = new Date(now)
    date.setDate(now.getDate() - elapsedDays)
    return {
      date: `${date.getMonth() + 1}/${date.getDate()}`,
      price
    }
  })
}

function aggregateTrades(rows, days) {
  const now = new Date()
  const cutoff = new Date(now)
  cutoff.setDate(cutoff.getDate() - days)
  const dayMap = new Map()
  rows.forEach(r => {
    if (!r.createTime || !r.price) return
    const d = new Date(r.createTime)
    if (d < cutoff) return
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    const entry = dayMap.get(key) || { timestamp: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), date: `${d.getMonth() + 1}/${d.getDate()}`, prices: [] }
    entry.prices.push(Number(r.price))
    dayMap.set(key, entry)
  })
  return [...dayMap.values()]
    .sort((a, b) => a.timestamp - b.timestamp)
    .map(({ date, prices }) => ({
      date,
      price: Math.round(prices.reduce((sum, value) => sum + value, 0) / prices.length)
    }))
}

function getThemeColors() {
  const style = getComputedStyle(document.documentElement)
  const get = (k, fb) => style.getPropertyValue(k).trim() || fb
  return {
    primary: get('--bs-primary', '#3b82f6'),
    primaryLight: get('--bs-primary-light', '#60a5fa'),
    textSecondary: get('--bs-text-secondary', '#909399'),
    border: get('--bs-border', 'rgba(255,255,255,0.08)')
  }
}

function renderChart() {
  if (!chart) return
  chart.resize()
  const points = tradeData.value
  const dates = points.map(p => p.date)
  const prices = points.map(p => p.price)
  const { primary, primaryLight, textSecondary, border } = getThemeColors()

  chart.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      formatter: params => `<b>${params[0].axisValue}</b><br/>均价: ¥${params[0].value}`
    },
    grid: { left: 50, right: 20, top: 20, bottom: 30 },
    xAxis: {
      type: 'category', data: dates,
      axisLine: { lineStyle: { color: border } },
      axisLabel: { color: textSecondary, fontSize: 11 },
      axisTick: { show: false }
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      splitLine: { lineStyle: { color: border } },
      axisLabel: { color: textSecondary, fontSize: 11, formatter: '¥{value}' }
    },
    series: [{
      type: 'line', data: prices, smooth: true,
      symbol: 'circle', symbolSize: 4,
      lineStyle: {
        width: 2.5,
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: primary },
          { offset: 1, color: primaryLight }
        ])
      },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: primary.replace(')', ', 0.25)').replace('rgb', 'rgba') },
          { offset: 1, color: 'rgba(59, 130, 246, 0.02)' }
        ])
      },
      itemStyle: { color: primaryLight }
    }]
  }, true)
}

function handleResize() { chart?.resize() }
watch(() => props.shoeId, () => refresh())

onMounted(() => {
  if (chartRef.value) {
    chart = echarts.init(chartRef.value)
    refresh()
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        handleResize()
      })
      resizeObserver.observe(chartRef.value)
    }
  }
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  resizeObserver?.disconnect()
  resizeObserver = null
  chart?.dispose()
})
</script>

<style scoped>
.price-trend-wrap {
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: var(--bs-radius-card, 12px);
  padding: 22px;
}

.trend-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.trend-title {
  display: flex; align-items: center; gap: 8px;
  font-size: 16px; font-weight: 700;
  color: var(--bs-text-primary); margin: 0;
}
.trend-title .el-icon { color: var(--bs-primary); }

/* 时间范围 Pill */
.trend-range { display: flex; gap: 4px; }
.range-pill {
  padding: 5px 14px; border: 1px solid var(--bs-border);
  border-radius: 8px; font-size: 12px; font-weight: 500;
  background: transparent; color: var(--bs-text-secondary);
  cursor: pointer; transition: all 0.2s ease;
}
.range-pill:hover { border-color: var(--bs-primary); color: var(--bs-primary); }
.range-pill.active {
  background: var(--bs-primary); border-color: var(--bs-primary);
  color: #fff;
}

/* 统计卡片 */
.stat-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px; margin-bottom: 18px;
}

.stat-card {
  display: flex; flex-direction: column; gap: 4px;
  padding: 14px; text-align: center;
  background: var(--bs-bg-dark-hover);
  border-radius: 12px;
  border: 1px solid var(--bs-border);
  transition: border-color var(--bs-transition-base, 200ms ease);
}

.card-current { border-top: 2px solid var(--bs-primary); }
.card-high { border-top: 2px solid var(--bs-error, #f87171); }
.card-low { border-top: 2px solid var(--bs-success, #34d399); }
.card-change { border-top: 2px solid var(--bs-warning, #f59e0b); }

.stat-label { font-size: 12px; color: var(--bs-text-tertiary); }
.stat-value { font-size: 18px; font-weight: 800; color: var(--bs-text-primary); }
.val-high { color: var(--bs-error, #f87171); }
.val-low { color: var(--bs-success, #34d399); }
.val-up { color: var(--bs-error, #f87171); }
.val-down { color: var(--bs-success, #34d399); }

/* 图表 */
.trend-chart { width: 100%; height: 260px; }
.trend-empty { display: grid; min-height: 140px; place-items: center; color: var(--bs-text-secondary); font-size: 13px; }
.trend-source { margin-left: auto; color: var(--bs-text-tertiary); font-size: 11px; white-space: nowrap; }
</style>
