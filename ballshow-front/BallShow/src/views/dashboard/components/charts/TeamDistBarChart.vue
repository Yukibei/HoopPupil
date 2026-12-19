<template>
  <div class="team-dist-wrap" :class="{ 'light-card': !isDark }">
    <div class="panel-header">
      <span class="panel-title">各球队球员分布</span>
      <div class="panel-controls">
        <div class="top-n-picker">
          <button
            v-for="n in topOptions"
            :key="n"
            class="top-n-btn"
            :class="{ 'is-active': topN === n }"
            @click="topN = n"
          >{{ n === 0 ? '全部' : `Top ${n}` }}</button>
        </div>
        <el-icon class="expand-btn" @click="handleExpand" title="放大查看">
          <FullScreen />
        </el-icon>
      </div>
    </div>
    <div ref="chartRef" class="chart-box"></div>

    <el-dialog
      v-model="showExpand"
      :title="showExpand ? '各球队球员分布' : ''"
      width="80%"
      :class="isDark ? 'dark-dialog' : 'light-dialog'"
      :show-close="true"
      center
      @close="handleClose"
    >
      <div ref="expandChartRef" class="expand-chart-box"></div>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import { FullScreen } from '@element-plus/icons-vue'

const props = defineProps({
  teamStats: { type: Array, default: () => [] },
  isDark: { type: Boolean, default: true }
})

const FALLBACK_COLORS = ['#3b82f6', '#f97316', '#22c55e', '#ef4444', '#a855f7', '#06b6d4', '#ec4899', '#eab308']
const TEAM_COLOR_MAP = {
  篮网队: '#2D3748',
  勇士队: '#1D428A',
  凯尔特人队: '#007A33',
  快船队: '#C8102E',
  湖人队: '#552583',
  热火队: '#98002E',
  公牛队: '#CE1141'
}

const chartRef = ref(null)
const expandChartRef = ref(null)
const showExpand = ref(false)
const topN = ref(5)
const topOptions = [3, 5, 8, 0] // 0 = 全部

let chart = null
let expandChart = null

// 全量排序数据
const sortedData = computed(() =>
  [...(props.teamStats || [])]
    .map((item, index) => {
      const teamName = item.teamName ?? item.name ?? item.team ?? '未知球队'
      const playerCount = toNumber(item.playerCount ?? item.value)
      return {
        teamName,
        playerCount,
        teamColor: item.teamColor ?? item.color ?? TEAM_COLOR_MAP[teamName] ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length]
      }
    })
    .filter((item) => item.playerCount > 0)
    .sort((a, b) => b.playerCount - a.playerCount || a.teamName.localeCompare(b.teamName, 'zh-CN'))
)

// 按 topN 截取
const chartData = computed(() => {
  const all = sortedData.value
  if (topN.value === 0 || topN.value >= all.length) return all
  return all.slice(0, topN.value)
})

function toNumber(value) {
  const num = Number(value)
  return Number.isFinite(num) ? num : 0
}

function toRgba(hex, alpha = 1) {
  const match = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i)
  if (!match) return `rgba(100,116,139,${alpha})`
  const [, r, g, b] = match
  return `rgba(${parseInt(r, 16)},${parseInt(g, 16)},${parseInt(b, 16)},${alpha})`
}

function renderChart(chartInstance) {
  if (!chartInstance) return

  const data = chartData.value
  const dark = props.isDark
  const textColor = dark ? '#94a3b8' : '#64748b'
  const axisColor = dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'
  const hasData = data.length > 0
  const maxVal = hasData ? Math.max(...data.map(d => d.playerCount)) : 0

  const option = {
    animationDuration: 600,
    animationEasing: 'cubicOut',
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'none' },
      backgroundColor: dark ? 'rgba(15,15,25,0.96)' : 'rgba(255,255,255,0.97)',
      borderColor: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
      borderRadius: 10,
      padding: [10, 14],
      textStyle: { color: dark ? '#e2e8f0' : '#1e293b', fontSize: 13 },
      formatter: (params) => {
        const d = data[params[0].dataIndex]
        const rank = sortedData.value.findIndex(s => s.teamName === d.teamName) + 1
        return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
          <span style="width:10px;height:10px;border-radius:3px;background:${d.teamColor}"></span>
          <span style="font-weight:700;font-size:14px">${d.teamName}</span>
          <span style="color:${textColor};font-size:11px">#${rank}</span>
        </div>
        <div style="font-size:13px">球员数量 <b style="color:${d.teamColor};font-size:16px">${d.playerCount}</b> 人</div>`
      }
    },
    grid: { left: 14, right: 54, top: 8, bottom: 8, containLabel: true },
    xAxis: {
      type: 'value',
      show: false,
      max: maxVal * 1.2 // 留右侧空间放标签
    },
    yAxis: {
      type: 'category',
      data: data.map(d => d.teamName),
      inverse: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: textColor,
        fontSize: 12,
        fontWeight: 500,
        width: 80,
        overflow: 'truncate',
        formatter: (value) => {
          const rank = sortedData.value.findIndex(s => s.teamName === value) + 1
          return `{rank|${rank}}  ${value}`
        },
        rich: {
          rank: {
            color: dark ? '#64748b' : '#94a3b8',
            fontSize: 11,
            fontWeight: 700,
            width: 16,
            align: 'center'
          }
        }
      }
    },
    series: [
      // 背景轨道
      {
        type: 'bar',
        barWidth: 18,
        barGap: '-100%',
        silent: true,
        z: 0,
        data: data.map(() => ({
          value: maxVal * 1.12,
          itemStyle: {
            color: dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)',
            borderRadius: [0, 9, 9, 0]
          }
        })),
        animation: false
      },
      // 实际数据条
      {
        type: 'bar',
        barWidth: 18,
        z: 2,
        data: data.map((item) => ({
          value: item.playerCount,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: toRgba(item.teamColor, 0.2) },
              { offset: 0.4, color: toRgba(item.teamColor, 0.7) },
              { offset: 1, color: item.teamColor }
            ]),
            borderRadius: [0, 9, 9, 0],
            shadowBlur: 8,
            shadowColor: toRgba(item.teamColor, dark ? 0.25 : 0.15),
            shadowOffsetX: 2
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 16,
              shadowColor: toRgba(item.teamColor, 0.4)
            }
          },
          label: {
            show: true,
            position: 'right',
            distance: 8,
            color: item.teamColor,
            fontSize: 13,
            fontWeight: 700,
            formatter: '{c}'
          }
        }))
      }
    ],
    graphic: hasData
      ? undefined
      : [{
          type: 'text',
          left: 'center',
          top: 'middle',
          style: { text: '暂无球队数据', fontSize: 14, fill: textColor, textAlign: 'center' }
        }]
  }

  chartInstance.setOption(option, true)
}

function initChart() {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)
  renderChart(chart)
}

function handleResize() {
  chart?.resize()
  expandChart?.resize()
}

function handleExpand() {
  showExpand.value = true
  nextTick(() => {
    if (!expandChartRef.value) return
    if (!expandChart) expandChart = echarts.init(expandChartRef.value)
    renderChart(expandChart)
    expandChart.resize()
  })
}

function handleClose() {
  expandChart?.dispose()
  expandChart = null
}

watch(
  () => [chartData.value, props.isDark],
  () => nextTick(() => { renderChart(chart); renderChart(expandChart) }),
  { deep: true }
)

onMounted(() => {
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
  expandChart?.dispose()
})
</script>

<style scoped>
.team-dist-wrap {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 18px 22px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
  min-height: 320px;
  display: flex;
  flex-direction: column;
}

.team-dist-wrap:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255, 255, 255, 0.12);
}

.light-card.team-dist-wrap {
  background: var(--bs-bg-dark);
  border-color: var(--bs-border);
}

.panel-header {
  margin-bottom: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.panel-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--bs-text-primary);
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.panel-title::before {
  content: '';
  display: inline-block;
  width: 4px;
  height: 16px;
  background: linear-gradient(180deg, #ce1141 0%, #ff6b6b 100%);
  border-radius: 2px;
}

.panel-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* Top N 选择器 */
.top-n-picker {
  display: flex;
  gap: 0;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 2px;
  overflow: hidden;
}

.light-card .top-n-picker {
  background: rgba(0, 0, 0, 0.03);
  border-color: rgba(0, 0, 0, 0.08);
}

.top-n-btn {
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 600;
  color: var(--bs-text-tertiary);
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  line-height: 1.4;
}

.top-n-btn:hover {
  color: var(--bs-text-secondary);
  background: rgba(255, 255, 255, 0.06);
}

.light-card .top-n-btn:hover {
  background: rgba(0, 0, 0, 0.04);
}

.top-n-btn.is-active {
  color: #fff;
  background: var(--bs-primary, #ef4444);
  box-shadow: 0 2px 6px rgba(239, 68, 68, 0.25);
}

.light-card .top-n-btn.is-active {
  color: #fff;
  background: var(--bs-primary, #2563eb);
  box-shadow: 0 2px 6px rgba(37, 99, 235, 0.2);
}

.expand-btn {
  cursor: pointer;
  color: var(--bs-text-secondary);
  font-size: 18px;
  transition: all 0.3s;
  padding: 4px;
  border-radius: 6px;
}

.expand-btn:hover {
  color: var(--bs-primary);
  background: rgba(255, 77, 77, 0.1);
}

.chart-box {
  flex: 1;
  min-height: 240px;
  width: 100%;
}

.expand-chart-box {
  width: 100%;
  height: 520px;
}

:deep(.dark-dialog) {
  background: rgba(20, 20, 35, 0.98);
}

:deep(.dark-dialog .el-dialog__title) {
  color: #fff;
}

:deep(.light-dialog) {
  background: var(--bs-bg-dark);
}
</style>
