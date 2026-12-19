<template>
  <div ref="chartRef" class="trend-chart"></div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  trendData: { type: Object, default: () => ({}) },
  playerAName: { type: String, default: '球员A' },
  playerBName: { type: String, default: '球员B' }
})

const chartRef = ref(null)
let chart = null

function renderChart() {
  if (!chart) return
  const aData = (props.trendData.playerA || []).filter(d => d && d.value != null)
  const bData = (props.trendData.playerB || []).filter(d => d && d.value != null)

  if (aData.length === 0 && bData.length === 0) {
    chart.setOption({
      title: { text: '暂无近期比赛数据', left: 'center', top: 'center', textStyle: { color: '#94a3b8' } }
    })
    return
  }

  const useMatchId = !aData[0]?.matchDate && !bData[0]?.matchDate

  let allDates, aMap, bMap

  if (useMatchId) {
    const sortedA = [...aData].sort((a, b) => a.matchId - b.matchId)
    const sortedB = [...bData].sort((a, b) => a.matchId - b.matchId)
    allDates = [...new Set([...sortedA.map(d => d.matchId), ...sortedB.map(d => d.matchId)])].sort((a, b) => a - b)
    aMap = Object.fromEntries(sortedA.map(d => [d.matchId, d.value]))
    bMap = Object.fromEntries(sortedB.map(d => [d.matchId, d.value]))
  } else {
    allDates = [...new Set([
      ...aData.map(d => d.matchDate),
      ...bData.map(d => d.matchDate)
    ])].filter(Boolean).sort()

    aMap = Object.fromEntries(aData.map(d => [String(d.matchDate), d.value]))
    bMap = Object.fromEntries(bData.map(d => [String(d.matchDate), d.value]))
  }

  chart.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(20,20,30,0.95)',
      borderColor: 'rgba(79,70,229,0.3)',
      textStyle: { color: '#fff' }
    },
    legend: { data: [props.playerAName, props.playerBName], bottom: 0, textStyle: { color: '#94a3b8' } },
    grid: { left: 50, right: 20, top: 20, bottom: 40 },
    xAxis: {
      type: 'category',
      data: useMatchId
        ? allDates.map(d => `第${d}场`)
        : allDates.map(d => String(d).slice(5)),
      axisLabel: { fontSize: 11, color: '#94a3b8' },
      axisLine: { lineStyle: { color: 'rgba(148,163,184,0.12)' } }
    },
    yAxis: {
      type: 'value',
      axisLabel: { fontSize: 11, color: '#94a3b8' },
      splitLine: { lineStyle: { color: 'rgba(148,163,184,0.08)' } }
    },
    series: [
      {
        name: props.playerAName, type: 'line', smooth: true,
        data: allDates.map(d => useMatchId ? aMap[d] : aMap[String(d)]),
        lineStyle: { color: '#4f46e5', width: 3 },
        itemStyle: { color: '#4f46e5' },
        areaStyle: { color: 'rgba(79,70,229,0.12)' },
        connectNulls: true
      },
      {
        name: props.playerBName, type: 'line', smooth: true,
        data: allDates.map(d => useMatchId ? bMap[d] : bMap[String(d)]),
        lineStyle: { color: '#ef4444', width: 3 },
        itemStyle: { color: '#ef4444' },
        areaStyle: { color: 'rgba(239,68,68,0.1)' },
        connectNulls: true
      }
    ]
  }, true)
}

function handleResize() { chart?.resize() }

watch(() => props.trendData, () => { nextTick(renderChart) }, { deep: true })

onMounted(() => {
  nextTick(() => {
    if (chartRef.value) {
      chart = echarts.init(chartRef.value)
      renderChart()
    }
  })
  window.addEventListener('resize', handleResize)
})
onUnmounted(() => { window.removeEventListener('resize', handleResize); chart?.dispose() })
</script>

<style scoped>
.trend-chart { width: 100%; height: 320px; }
</style>
