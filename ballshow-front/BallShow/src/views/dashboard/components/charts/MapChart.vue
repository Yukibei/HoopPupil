<template>
  <div class="map-chart-wrap" :class="{ 'light-card': !isDark }">
    <div class="panel-header">
      <div class="panel-icon">
        <el-icon><Location /></el-icon>
      </div>
      <span class="panel-title">用户地域分布</span>
    </div>
    <div ref="chartRef" class="chart-box"></div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  data: { type: Array, default: () => [] },
  isDark: { type: Boolean, default: true }
})

const chartRef = ref(null)
let chart = null
let mapLoaded = false

// 省份短名 -> GeoJSON 全名（与 china.json 中 properties.name 一致）
const provinceNameMap = {
  北京: '北京市', 天津: '天津市', 河北: '河北省', 山西: '山西省', 内蒙古: '内蒙古自治区',
  辽宁: '辽宁省', 吉林: '吉林省', 黑龙江: '黑龙江省', 上海: '上海市', 江苏: '江苏省',
  浙江: '浙江省', 安徽: '安徽省', 福建: '福建省', 江西: '江西省', 山东: '山东省',
  河南: '河南省', 湖北: '湖北省', 湖南: '湖南省', 广东: '广东省', 广西: '广西壮族自治区',
  海南: '海南省', 重庆: '重庆市', 四川: '四川省', 贵州: '贵州省', 云南: '云南省',
  西藏: '西藏自治区', 陕西: '陕西省', 甘肃: '甘肃省', 青海: '青海省', 宁夏: '宁夏回族自治区',
  新疆: '新疆维吾尔自治区', 台湾: '台湾省', 香港: '香港特别行政区', 澳门: '澳门特别行政区'
}
function toMapName(name) {
  if (!name) return name
  const s = String(name).replace(/\s/g, '')
  return provinceNameMap[s] || s
}

// 尝试加载中国地图 GeoJSON（需将 china.json 放到 public/echarts/china.json）
function loadChinaMap() {
  if (mapLoaded) return Promise.resolve(true)
  return fetch('/echarts/china.json')
    .then(res => res.ok ? res.json() : Promise.reject())
    .then(geoJson => {
      echarts.registerMap('china', geoJson)
      mapLoaded = true
      return true
    })
    .catch(() => false)
}

function initChart() {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)
  loadChinaMap().then(ok => { nextTick(() => renderChart(ok)) })
}

function renderChart(useMap = false) {
  if (!chart) return

  // 使用真实 API 返回的数据，统一取数值避免 NaN
  const toNum = (d) => Number(d?.searchCount ?? d?.userCount ?? d?.search_count ?? d?.user_count ?? 0) || 0
  const rawData = (props.data && props.data.length > 0 ? props.data : []).map(d => ({
    province: d.province,
    searchCount: toNum(d),
    userCount: toNum(d)
  }))
  const sorted = [...rawData].sort((a, b) => b.searchCount - a.searchCount)
  const barData = sorted.slice(0, 15)
  const mapData = sorted

  const colors = props.isDark ? {
    text: '#94a3b8',
    axis: 'rgba(255,255,255,0.08)',
    bar: 'rgba(255,77,77,0.8)',
    barLight: 'rgba(255,77,77,0.4)',
    mapBorder: 'rgba(255,255,255,0.12)',
    mapArea: 'rgba(255,77,77,0.08)',
    scatter: 'rgba(255,77,77,0.9)'
  } : {
    text: '#64748b',
    axis: 'rgba(0,0,0,0.08)',
    bar: 'rgba(37,99,235,0.85)',
    barLight: 'rgba(37,99,235,0.4)',
    mapBorder: 'rgba(0,0,0,0.1)',
    mapArea: 'rgba(37,99,235,0.06)',
    scatter: 'rgba(37,99,235,0.9)'
  }

  if (useMap && mapLoaded) {
    // 地图热力：使用全部省份数据（不再只取前15）
    const scatterData = mapData.map(d => ({
      name: toMapName(d.province) || d.province || '',
      value: Number(d.searchCount) || 0
    })).filter(d => d.name)
    const maxValue = Math.max(1, ...scatterData.map(d => d.value))
    chart.setOption({
      tooltip: {
        trigger: 'item',
        backgroundColor: props.isDark ? 'rgba(15,15,25,0.95)' : 'rgba(255,255,255,0.95)',
        borderColor: props.isDark ? 'rgba(255,77,77,0.3)' : 'rgba(37,99,235,0.3)',
        textStyle: { color: colors.text, fontSize: 12 },
        formatter: (params) => {
          const val = Number(params.value)
          if (params.name && !Number.isNaN(val)) {
            return `<div style="font-weight:600;margin-bottom:4px;">${params.name}</div>检索/用户量: <span style="color:#ff4d4d;font-weight:bold;">${val}</span>`
          }
          return params.name ? `${params.name}: 0` : ''
        }
      },
      geo: {
        map: 'china',
        roam: true,
        zoom: 1.2,
        center: [105, 36],
        itemStyle: {
          areaColor: colors.mapArea,
          borderColor: colors.mapBorder,
          borderWidth: 1
        },
        emphasis: {
          itemStyle: { areaColor: props.isDark ? 'rgba(255,77,77,0.25)' : 'rgba(37,99,235,0.2)' },
          label: { show: true, color: props.isDark ? '#fff' : '#333', fontSize: 12 }
        },
        label: { show: false }
      },
      visualMap: {
        min: 0,
        max: maxValue,
        inRange: {
          color: props.isDark ? ['rgba(255,77,77,0.15)', 'rgba(255,77,77,0.4)', 'rgba(255,77,77,0.7)', 'rgba(255,77,77,1)'] : ['rgba(37,99,235,0.15)', 'rgba(37,99,235,0.4)', 'rgba(37,99,235,0.7)', 'rgba(37,99,235,1)']
        },
        text: ['高', '低'],
        left: 'left',
        bottom: 20,
        textStyle: { color: colors.text, fontSize: 11 },
        calculable: true
      },
      series: [
        {
          name: '用户分布',
          type: 'map',
          map: 'china',
          geoIndex: 0,
          data: scatterData.map(d => ({ name: d.name, value: d.value }))
        },
        {
          type: 'effectScatter',
          coordinateSystem: 'geo',
          data: scatterData.slice(0, 8),
          symbolSize: (v) => Math.max(10, Math.min(28, v[2] / 8)),
          showEffectOn: 'render',
          rippleEffect: { brushType: 'stroke', scale: 3 },
          itemStyle: { color: colors.scatter, shadowBlur: 10, shadowColor: 'rgba(255,77,77,0.5)' },
          emphasis: { scale: 1.3, itemStyle: { borderColor: '#fff', borderWidth: 2 } },
          tooltip: { show: false }
        }
      ]
    }, true)
    return
  }

  // 降级：横向柱状图
  chart.setOption({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: props.isDark ? 'rgba(15,15,25,0.95)' : 'rgba(255,255,255,0.95)',
      borderColor: props.isDark ? 'rgba(255,77,77,0.3)' : 'rgba(37,99,235,0.3)',
      textStyle: { color: props.isDark ? '#e2e8f0' : '#1e293b', fontSize: 12 },
      formatter: (params) => {
        const item = params[0]
        return `${item.name}<br/>检索次数: ${item.value}`
      }
    },
    grid: { left: 80, right: 30, top: 10, bottom: 30 },
    xAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: colors.text, fontSize: 10 },
      splitLine: { lineStyle: { color: colors.axis, type: 'dashed' } }
    },
    yAxis: {
      type: 'category',
      data: barData.map(d => d.province),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: colors.text, fontSize: 11 }
    },
    series: [{
      type: 'bar',
      data: barData.map(d => d.searchCount || d.userCount || 0),
      barWidth: '60%',
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: colors.barLight },
          { offset: 1, color: colors.bar }
        ]),
        borderRadius: [0, 4, 4, 0]
      },
      emphasis: {
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: colors.bar },
            { offset: 1, color: colors.barLight }
          ])
        }
      }
    }]
  }, true)
}

watch(() => [props.data, props.isDark], () => { nextTick(() => renderChart(mapLoaded)) }, { deep: true })

onMounted(() => { initChart() })
onUnmounted(() => { chart?.dispose() })
</script>

<style scoped>
.map-chart-wrap {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  padding: 16px 20px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.map-chart-wrap:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255,255,255,0.12);
}

.light-card.map-chart-wrap {
  background: var(--bs-bg-dark);
  border-color: var(--bs-border);
}

.panel-header {
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.panel-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(239,68,68,0.22), rgba(248,113,113,0.1));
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
  background: linear-gradient(135deg, rgba(37,99,235,0.18), rgba(59,130,246,0.08));
  color: var(--bs-primary);
}

.panel-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

.chart-box {
  height: 410px;
  width: 100%;
}
</style>
