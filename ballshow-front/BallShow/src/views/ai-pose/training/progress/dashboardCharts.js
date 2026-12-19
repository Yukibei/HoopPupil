import { watchEffect } from 'vue'
import * as echarts from 'echarts'

export function useDashboardChart(element, getOptions) {
  watchEffect((onCleanup) => {
    if (!element.value) return

    const chart = echarts.init(element.value)
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(element.value)
    const stopOptions = watchEffect(() => {
      chart.setOption({
        ...getOptions(),
        animation: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      }, true)
    })

    onCleanup(() => {
      stopOptions()
      observer.disconnect()
      chart.dispose()
    })
  }, { flush: 'post' })
}

export function trendOptions(rows, metric) {
  return {
    tooltip: { trigger: 'axis', valueFormatter: value => `${value}${metric.unit}` },
    grid: { left: 8, right: 12, top: 16, bottom: 4, containLabel: true },
    xAxis: {
      type: 'category',
      data: rows.map(row => row.label),
      axisLine: { lineStyle: { color: '#e6eef4' } },
      axisLabel: { color: '#566575', hideOverlap: true, margin: 12 },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      splitNumber: 4,
      splitLine: { lineStyle: { color: '#e6eef4', type: 'dashed' } },
      axisLabel: { color: '#566575', formatter: `{value}${metric.unit}` },
    },
    series: [{
      name: metric.label,
      type: 'line',
      data: rows.map(row => metric.key === 'score' && !row.sessions ? null : row[metric.key]),
      symbol: 'circle',
      symbolSize: 6,
      connectNulls: false,
      lineStyle: { color: '#0179da', width: 2.5 },
      itemStyle: { color: '#0179da', borderColor: '#fff', borderWidth: 2 },
      areaStyle: { color: '#e3f3ff', opacity: 1 },
    }],
  }
}

export function radarOptions(series) {
  return {
    tooltip: { trigger: 'item' },
    radar: {
      indicator: series.indicators,
      radius: '61%',
      splitNumber: 4,
      axisName: { color: '#566575', fontSize: 11 },
      axisNameGap: 8,
      splitLine: { lineStyle: { color: '#dbe8f2' } },
      splitArea: { show: false },
      axisLine: { lineStyle: { color: '#dbe8f2' } },
    },
    series: [{
      type: 'radar',
      symbolSize: 4,
      data: [
        { name: '上月', value: series.prev, itemStyle: { color: '#8095a6' }, areaStyle: { color: '#eef2f5' } },
        { name: '本月', value: series.current, itemStyle: { color: '#0179da' }, areaStyle: { color: '#8cccf6', opacity: .32 } },
      ],
    }],
  }
}
