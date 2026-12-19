<template>
  <div class="gauge-wrap" :class="{ 'light-card': !isDark }">
    <div class="gauge-header">
      <div class="gauge-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <polyline points="12,6 12,12 16,14"></polyline>
        </svg>
      </div>
      <span class="gauge-title">系统准确率</span>
    </div>
    <div class="gauge-content">
      <div class="gauge-chart-block">
        <div ref="gaugeRef" class="gauge-box"></div>
        <div class="gauge-percent-below">{{ calcAccuracy() }}%</div>
      </div>
      <div class="gauge-table-block">
        <div class="table-title">近期检索统计</div>
        <div class="table-header">
          <span class="table-cell header-cell">日期</span>
          <span class="table-cell header-cell">总数</span>
          <span class="table-cell header-cell">成功</span>
          <span class="table-cell header-cell">准确率</span>
        </div>
        <div class="infinite-scroll-container">
          <div class="infinite-scroll-track" :style="{ animationDuration: `${(recentStats?.length || 1) * 3}s` }">
            <div
              v-for="(item, idx) in (recentStats?.length ? [...recentStats, ...recentStats] : [])"
              :key="idx"
              class="table-row"
            >
              <span class="table-cell date">{{ item.date }}</span>
              <span class="table-cell">{{ item.total }}</span>
              <span class="table-cell success">{{ item.success }}</span>
              <span class="table-cell rate" :class="{ success: item.rate >= 90 }">{{ item.rate }}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  trendData: { type: Array, default: () => [] },
  isDark: { type: Boolean, default: true }
})

const gaugeRef = ref(null)
let chart = null
let hasAnimatedIn = false

// 近期统计数据（从trendData转换）
const recentStats = computed(() => {
  const data = props.trendData && props.trendData.length > 0 ? props.trendData : []
  return data.slice(-7).map(d => ({
    date: d.date || d.time || '未知',
    total: d.count || 0,
    success: d.successCount || 0,
    rate: d.count > 0 ? Math.round((d.successCount || 0) / d.count * 100) : 0
  })).reverse()
})

const totalSearch = computed(() => {
  if (!props.trendData || !props.trendData.length) return 0
  return props.trendData.reduce((s, d) => s + (d.count || 0), 0)
})

const successSearch = computed(() => {
  if (!props.trendData || !props.trendData.length) return 0
  return props.trendData.reduce((s, d) => s + (d.successCount || 0), 0)
})

const avgResponse = computed(() => {
  if (!props.trendData || !props.trendData.length) return 0
  const total = props.trendData.reduce((s, d) => s + (d.responseTime || 0), 0)
  return Math.round(total / props.trendData.length) || 120
})

function calcAccuracy() {
  if (!props.trendData || !props.trendData.length) return 0
  const total = totalSearch.value
  return total > 0 ? Math.round((successSearch.value / total) * 100) : 0
}

// 指针点击摇摆动画
function triggerSwing() {
  if (!chart) return
  const targetPct = calcAccuracy()
  const swingValues = [
    targetPct + 15,
    targetPct - 10,
    targetPct + 5,
    targetPct - 3,
    targetPct
  ]
  let idx = 0
  function swing() {
    if (idx >= swingValues.length) {
      chart.setOption({ series: [{ data: [{ value: targetPct }] }] })
      return
    }
    chart.setOption({ series: [{ data: [{ value: swingValues[idx] }] }] })
    idx++
    setTimeout(swing, 80)
  }
  swing()
}

function renderChart(animateFromZero = false) {
  if (!chart) return
  const targetPct = calcAccuracy()
  const valueToShow = animateFromZero ? 0 : targetPct

  const colors = props.isDark ? {
    primary: '#ff4d4d',
    success: '#10b981',
    axisBg: 'rgba(255,255,255,0.08)',
    text: '#fff',
    shadow: 'rgba(255,77,77,0.5)'
  } : {
    primary: '#2563eb',
    success: '#10b981',
    axisBg: 'rgba(0,0,0,0.08)',
    text: '#1e293b',
    shadow: 'rgba(37,99,235,0.5)'
  }

  chart.setOption({
    animation: true,
    animationDuration: 1200,
    animationEasing: 'cubicOut',
    animationDurationUpdate: 800,
    animationEasingUpdate: 'cubicInOut',
    tooltip: {
      show: true,
      formatter: () => `系统准确率：<b>${targetPct}%</b><br/>总检索：${totalSearch.value} | 成功：${successSearch.value}`,
      backgroundColor: props.isDark ? 'rgba(30,30,45,0.95)' : 'rgba(255,255,255,0.98)',
      borderColor: 'transparent',
      textStyle: { color: props.isDark ? '#e2e8f0' : '#1e293b', fontSize: 12 }
    },
    series: [{
      type: 'gauge',
      startAngle: 200,
      endAngle: -20,
      min: 0,
      max: 100,
      radius: '90%',
      center: ['50%', '55%'],
      progress: {
        show: true,
        width: 18,
        roundCap: true,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: colors.primary },
            { offset: 1, color: colors.success }
          ])
        }
      },
      pointer: {
        show: true,
        length: '55%',
        width: 6,
        itemStyle: { color: colors.text }
      },
      axisLine: {
        lineStyle: {
          width: 18,
          color: [[1, colors.axisBg]]
        }
      },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      anchor: {
        show: true,
        showAbove: true,
        size: 20,
        itemStyle: {
          color: colors.text,
          shadowBlur: 10,
          shadowColor: colors.shadow
        }
      },
      title: { show: false },
      detail: { show: false },
      data: [{ value: valueToShow }]
    }]
  }, true)

  // 首次加载：从 0 动画到目标值
  if (animateFromZero && targetPct > 0) {
    hasAnimatedIn = true
    setTimeout(() => {
      chart.setOption({ series: [{ data: [{ value: targetPct }] }] }, { replaceMerge: ['series'] })
    }, 80)
  }
}

function handleResize() {
  chart?.resize()
}

watch(() => props.trendData, () => {
  nextTick(() => renderChart(false))
}, { deep: true })

watch(() => props.isDark, () => {
  nextTick(() => renderChart(false))
})

onMounted(() => {
  if (gaugeRef.value) {
    chart = echarts.init(gaugeRef.value)
    renderChart(!hasAnimatedIn)
    // 使用 ECharts 的点击事件
    chart.on('click', () => {
      triggerSwing()
    })
  }
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
})
</script>

<style scoped>
.gauge-wrap {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 16px;
  padding: 18px 20px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
  max-width: 700px;
  margin: 0 auto;
}

.gauge-wrap:hover {
  box-shadow: 0 0 16px -4px var(--bs-primary);
  border-color: rgba(255,255,255,0.12);
}

.light-card.gauge-wrap:hover {
  box-shadow: 0 4px 20px rgba(0,0,0,0.08), 0 0 12px -4px var(--bs-primary);
}

.light-card {
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
}

.gauge-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.gauge-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(16,185,129,0.2), rgba(52,211,153,0.1));
  display: flex;
  align-items: center;
  justify-content: center;
  color: #34d399;
}

.light-card .gauge-icon {
  background: linear-gradient(135deg, rgba(37,99,235,0.15), rgba(59,130,246,0.1));
  color: var(--bs-primary);
}

.gauge-icon svg {
  width: 20px;
  height: 20px;
}

.gauge-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

.gauge-content {
  display: flex;
  align-items: stretch;
  gap: 20px;
}

.gauge-chart-block {
  flex: 0 0 42%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.gauge-box {
  width: 100%;
  height: 160px;
  cursor: default;
}

.gauge-percent-below {
  font-size: 24px;
  font-weight: 800;
  color: var(--bs-text-primary);
  margin-top: 2px;
  line-height: 1;
  letter-spacing: -0.5px;
}

.gauge-stats {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-item .stat-value {
  font-size: 32px;
  font-weight: 800;
  color: var(--bs-text-primary);
  line-height: 1;
}

.stat-item .stat-label {
  font-size: 13px;
  color: var(--bs-text-secondary);
}

.stat-item.success .stat-value {
  color: #10b981;
}

/* 表格区域：占满剩余宽度，列用 minmax 保证最小宽度避免数字被截断 */
.gauge-table-block {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.table-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--bs-text-secondary);
  margin-bottom: 6px;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(255,255,255,0.08);
}

/* 表格列标题行 */
.table-header {
  display: grid;
  grid-template-columns: minmax(72px, 1fr) minmax(32px, 0.8fr) minmax(32px, 0.8fr) minmax(40px, 0.9fr);
  gap: 8px;
  padding: 4px 12px 6px;
  margin-bottom: 4px;
}

.header-cell {
  font-size: 11px;
  font-weight: 600;
  color: var(--bs-text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.light-card .table-title {
  border-bottom-color: rgba(0,0,0,0.08);
}

.carousel-container {
  overflow: hidden;
  flex: 1;
}

.gauge-table {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* 无限滚动容器：限制高度只显示约 4 行，多余的在内部滚动 */
.infinite-scroll-container {
  flex: 1;
  max-height: 180px;
  overflow: hidden;
  mask-image: linear-gradient(to bottom, transparent, black 10%, black 90%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, transparent, black 10%, black 90%, transparent);
}

.infinite-scroll-track {
  display: flex;
  flex-direction: column;
  gap: 6px;
  animation: infinite-scroll linear infinite;
}

@keyframes infinite-scroll {
  0% {
    transform: translateY(0);
  }
  100% {
    transform: translateY(-50%);
  }
}

.gauge-table {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

.table-row {
  display: grid;
  grid-template-columns: minmax(72px, 1fr) minmax(32px, 0.8fr) minmax(32px, 0.8fr) minmax(40px, 0.9fr);
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 10px;
  transition: background 0.2s, transform 0.15s;
}

.table-row:hover {
  background: rgba(255,255,255,0.08);
}

.light-card .table-row {
  background: rgba(0,0,0,0.03);
}

.light-card .table-row:hover {
  background: rgba(0,0,0,0.06);
}

.table-row.header {
  background: transparent;
  padding: 4px 12px 8px;
  font-size: 11px;
  color: var(--bs-text-secondary);
  font-weight: 600;
  letter-spacing: 0.3px;
}

.table-row.header .table-cell {
  color: var(--bs-text-secondary);
}

.table-cell {
  font-size: 13px;
  color: var(--bs-text-primary);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.table-cell.label {
  color: var(--bs-text-secondary);
}

.table-cell.value {
  font-weight: 600;
}

.table-cell.value.success {
  color: #10b981;
}

.table-cell.value.highlight {
  color: #ff4d4d;
  font-size: 15px;
}

.table-cell.date {
  font-size: 12px;
  color: var(--bs-text-secondary);
}

.table-cell.rate {
  color: #10b981;
  font-weight: 600;
}

.table-cell.rate:not(.success) {
  color: var(--bs-text-secondary);
}
</style>
