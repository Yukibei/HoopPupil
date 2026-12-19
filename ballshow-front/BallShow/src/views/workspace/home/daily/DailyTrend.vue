<script setup lang="ts">
import { nextTick, onActivated, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { usePreferredReducedMotion } from '@vueuse/core'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'
import type { TrainingDay } from './daily.types'

echarts.use([LineChart, GridComponent, TooltipComponent, SVGRenderer])
const props = defineProps<{ days: TrainingDay[] }>()
const container = ref<HTMLElement | null>(null)
const reduced = usePreferredReducedMotion()
let chart: echarts.ECharts | undefined
let observer: ResizeObserver | undefined
function draw() {
  chart?.setOption({
    animation: reduced.value !== 'reduce',
    grid: { left: 8, right: 10, top: 16, bottom: 22 },
    tooltip: { trigger: 'axis', confine: true, valueFormatter: (value: number) => `${value} 分钟` },
    xAxis: { type: 'category', boundaryGap: false, data: props.days.map(day => day.date.slice(5)), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#8c8c91', fontSize: 10, interval: Math.max(0, Math.ceil(props.days.length / 4) - 1) } },
    yAxis: { type: 'value', min: 0, minInterval: 1, show: false },
    series: [{ type: 'line', data: props.days.map(day => Math.round(day.totalDurationSec / 6) / 10), smooth: .42, symbol: 'circle', symbolSize: 7, showSymbol: props.days.length === 1, lineStyle: { color: '#7ec3dd', width: 7, cap: 'round' }, itemStyle: { color: '#83c5dd' }, areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#dcecf3' }, { offset: 1, color: 'rgba(220,236,243,0)' }]) } }]
  }, { notMerge: true })
}
onMounted(() => {
  if (!container.value) return
  observer = new ResizeObserver(() => {
    if (!container.value?.clientWidth || !container.value.clientHeight) return
    if (!chart) { chart = echarts.init(container.value, undefined, { renderer: 'svg' }); draw() }
    chart.resize()
  })
  observer.observe(container.value)
})
watch([() => props.days, reduced], draw, { deep: true })
onActivated(async () => { await nextTick(); chart?.resize() })
onBeforeUnmount(() => { observer?.disconnect(); chart?.dispose() })
</script>

<template><div ref="container" class="daily-trend-chart" role="img" :aria-label="`训练时长趋势：${days.map(day => `${day.date}，${Math.round(day.totalDurationSec / 60)} 分钟`).join('；')}`" /></template>
