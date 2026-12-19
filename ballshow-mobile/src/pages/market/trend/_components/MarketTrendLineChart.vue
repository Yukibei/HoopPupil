<script setup lang="ts">
import { computed } from 'vue'
import type { ShoePriceTrendCandle } from '../shoe-price-trend-directory.js'

const props = defineProps<{
  candles: ShoePriceTrendCandle[]
}>()

const CHART_WIDTH = 320
const CHART_HEIGHT = 220
const TOP_PADDING = 18
const SIDE_PADDING = 18
const BASELINE = 186

const parsePrice = (text: string) => Number(String(text).replace(/[^\d.]/g, '')) || 0
const clampPercent = (value: number) => Math.max(6, Math.min(88, value))
const formatAxisLabel = (value: string) => {
  const normalized = String(value || '').trim()
  const dayMatch = normalized.match(/^(\d+)\s*d$/i)
  if (dayMatch) {
    return `${dayMatch[1]}天`
  }
  return normalized
}

const chartModel = computed(() => {
  const dataset = props.candles.map((item) => ({
    key: item.key,
    label: item.label,
    close: parsePrice(item.closePrice),
    high: parsePrice(item.highPrice),
    low: parsePrice(item.lowPrice)
  }))

  if (!dataset.length) {
    return null
  }

  const maxValue = Math.max(...dataset.map((item) => item.high), 1)
  const minValue = Math.min(...dataset.map((item) => item.low))
  const span = Math.max(1, maxValue - minValue)
  const step = dataset.length > 1 ? (CHART_WIDTH - SIDE_PADDING * 2) / (dataset.length - 1) : 0

  const points = dataset.map((item, index) => {
    const x = SIDE_PADDING + step * index
    const y = TOP_PADDING + ((maxValue - item.close) / span) * (BASELINE - TOP_PADDING)
    return { ...item, x, y }
  })

  const firstPoint = points[0]
  const lastPoint = points[points.length - 1]
  const highPoint = points.reduce((best, current) => (current.close > best.close ? current : best), points[0])
  const lowPoint = points.reduce((best, current) => (current.close < best.close ? current : best), points[0])

  const linePath = points.reduce((path, point, index) => {
    if (index === 0) {
      return `M ${point.x} ${point.y}`
    }

    const previous = points[index - 1]
    const controlX = (previous.x + point.x) / 2
    return `${path} C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`
  }, '')

  return {
    linePath,
    areaPath: `${linePath} L ${lastPoint.x} ${BASELINE} L ${firstPoint.x} ${BASELINE} Z`,
    points,
    fallbackPoints: points.map((point) => ({
      key: point.key,
      left: (point.x / CHART_WIDTH) * 100,
      top: (point.y / CHART_HEIGHT) * 100
    })),
    fallbackLinks: points.slice(0, -1).map((point, index) => {
      const nextPoint = points[index + 1]
      const x1 = (point.x / CHART_WIDTH) * 100
      const y1 = (point.y / CHART_HEIGHT) * 100
      const x2 = (nextPoint.x / CHART_WIDTH) * 100
      const y2 = (nextPoint.y / CHART_HEIGHT) * 100
      const deltaX = x2 - x1
      const deltaY = y2 - y1
      const width = Math.sqrt(deltaX * deltaX + deltaY * deltaY)
      const angle = (Math.atan2(deltaY, deltaX) * 180) / Math.PI

      return {
        key: `${point.key}-${nextPoint.key}`,
        left: x1,
        top: y1,
        width: Math.max(width, 0.6),
        angle
      }
    }),
    firstLabel: formatAxisLabel(firstPoint.label),
    middleLabel: formatAxisLabel(points[Math.floor(points.length / 2)]?.label || ''),
    lastLabel: formatAxisLabel(lastPoint.label),
    highLabel: `￥${Math.round(highPoint.close)}`,
    lowLabel: `￥${Math.round(lowPoint.close)}`,
    highStyle: {
      left: `${clampPercent((highPoint.x / CHART_WIDTH) * 100)}%`,
      top: `${clampPercent(((highPoint.y - 10) / CHART_HEIGHT) * 100)}%`
    },
    lowStyle: {
      left: `${clampPercent((lowPoint.x / CHART_WIDTH) * 100)}%`,
      top: `${clampPercent(((lowPoint.y + 20) / CHART_HEIGHT) * 100)}%`
    },
    highPoint,
    lowPoint
  }
})
</script>

<template>
  <view class="trend-line-chart">
    <template v-if="chartModel">
    <view class="trend-line-chart__stage">
      <view class="trend-line-chart__scanline" />
      <view class="trend-line-chart__fallback-polyline">
        <view
          v-for="link in chartModel.fallbackLinks"
          :key="link.key"
          class="trend-line-chart__fallback-link"
          :style="{
            left: `${link.left}%`,
            top: `${link.top}%`,
            width: `${link.width}%`,
            transform: `translateY(-50%) rotate(${link.angle}deg)`
          }"
        />
        <view
          v-for="point in chartModel.fallbackPoints"
          :key="point.key"
          class="trend-line-chart__fallback-point"
          :style="{ left: `${point.left}%`, top: `${point.top}%` }"
        />
      </view>
      <view class="trend-line-chart__grid">
        <view v-for="item in 4" :key="item" class="trend-line-chart__grid-line" />
      </view>

      <svg class="trend-line-chart__svg" :viewBox="`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`" preserveAspectRatio="none">
        <defs>
          <linearGradient id="trendAreaGradient" x1="0%" x2="0%" y1="0%" y2="100%">
            <stop offset="0%" stop-color="#3251c5" stop-opacity="0.26" />
            <stop offset="100%" stop-color="#3251c5" stop-opacity="0" />
          </linearGradient>
        </defs>

        <path :d="chartModel.areaPath" fill="url(#trendAreaGradient)" />
        <path class="trend-line-chart__path" :d="chartModel.linePath" />
        <path class="trend-line-chart__path trend-line-chart__path--flow" :d="chartModel.linePath" />
        <circle
          v-for="point in chartModel.points"
          :key="point.key"
          class="trend-line-chart__point"
          :cx="point.x"
          :cy="point.y"
          r="2.4"
        />
        <circle class="trend-line-chart__marker trend-line-chart__marker--high" :cx="chartModel.highPoint.x" :cy="chartModel.highPoint.y" r="5" />
        <circle class="trend-line-chart__marker-wave" :cx="chartModel.highPoint.x" :cy="chartModel.highPoint.y" r="10" />
        <circle class="trend-line-chart__marker trend-line-chart__marker--low" :cx="chartModel.lowPoint.x" :cy="chartModel.lowPoint.y" r="4" />
      </svg>

      <view class="trend-line-chart__callout trend-line-chart__callout--high" :style="chartModel.highStyle">
        <text class="trend-line-chart__callout-label">HIGH</text>
        <text class="trend-line-chart__callout-value">{{ chartModel.highLabel }}</text>
      </view>

      <view class="trend-line-chart__callout trend-line-chart__callout--low" :style="chartModel.lowStyle">
        <text class="trend-line-chart__callout-label">LOW</text>
        <text class="trend-line-chart__callout-value">{{ chartModel.lowLabel }}</text>
      </view>
    </view>

    <view class="trend-line-chart__axis">
      <text>{{ chartModel.firstLabel }}</text>
      <text>{{ chartModel.middleLabel }}</text>
      <text>{{ chartModel.lastLabel }}</text>
    </view>
    </template>

    <template v-else>
      <view class="trend-line-chart__stage trend-line-chart__stage--empty">
        <view class="trend-line-chart__empty-copy">
          <text class="trend-line-chart__empty-title">走势数据同步中</text>
          <text class="trend-line-chart__empty-desc">当前区间暂无可绘制样本，请稍后下拉重试。</text>
        </view>
      </view>
    </template>
  </view>
</template>

<style scoped lang="scss">
.trend-line-chart {
  position: relative;
}

.trend-line-chart__stage {
  position: relative;
  height: 420rpx;
  border-radius: 30rpx;
  background: linear-gradient(180deg, #ffffff 0%, #f7faff 100%);
  box-shadow: inset 0 2rpx 4rpx rgba(15, 23, 42, 0.02), 0 10rpx 30rpx rgba(15, 23, 42, 0.04);
  overflow: hidden;
}

.trend-line-chart__stage--empty {
  display: flex;
  align-items: center;
  justify-content: center;
}

.trend-line-chart__empty-copy {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10rpx;
  padding: 0 36rpx;
  text-align: center;
}

.trend-line-chart__empty-title {
  font-size: 24rpx;
  font-weight: 800;
  color: #3251c5;
}

.trend-line-chart__empty-desc {
  font-size: 20rpx;
  line-height: 1.55;
  color: #7a879a;
}

.trend-line-chart__grid {
  position: absolute;
  inset: 24rpx 24rpx 68rpx;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.trend-line-chart__grid-line {
  border-bottom: 2rpx dashed rgba(148, 163, 184, 0.24);
}

.trend-line-chart__svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.trend-line-chart__fallback-polyline {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.trend-line-chart__fallback-point {
  position: absolute;
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  background: #3251c5;
  border: 3rpx solid #ffffff;
  box-shadow: 0 0 10rpx rgba(50, 81, 197, 0.34);
}

.trend-line-chart__fallback-link {
  position: absolute;
  height: 5rpx;
  border-radius: 999rpx;
  transform-origin: left center;
  background: linear-gradient(90deg, rgba(50, 81, 197, 0.9) 0%, rgba(111, 140, 255, 0.95) 100%);
  box-shadow: 0 0 8rpx rgba(50, 81, 197, 0.28);
  transform: translateY(-50%);
}

.trend-line-chart__scanline {
  position: absolute;
  left: -90rpx;
  top: 0;
  bottom: 0;
  width: 72rpx;
  background: linear-gradient(90deg, rgba(50, 81, 197, 0), rgba(50, 81, 197, 0.14), rgba(50, 81, 197, 0));
  filter: blur(1rpx);
  animation: trend-scanline 2.6s ease-in-out infinite;
  pointer-events: none;
}

.trend-line-chart__path {
  fill: none;
  stroke: #3251c5;
  stroke-width: 4.5;
  stroke-linecap: round;
  filter: drop-shadow(0 0 10rpx rgba(50, 81, 197, 0.34));
}

.trend-line-chart__path--flow {
  stroke: rgba(121, 223, 255, 0.95);
  stroke-width: 3.2;
  filter: drop-shadow(0 0 10rpx rgba(121, 223, 255, 0.4));
  stroke-dasharray: 20 14;
  stroke-dashoffset: 0;
  animation: trend-line-flow 1.6s linear infinite;
}

.trend-line-chart__point {
  fill: #3251c5;
  stroke: #ffffff;
  stroke-width: 1.2;
}

.trend-line-chart__marker {
  fill: #3251c5;
}

.trend-line-chart__marker--low {
  fill: #6f8cff;
}

.trend-line-chart__marker-wave {
  fill: rgba(50, 81, 197, 0.1);
  animation: trend-marker-pulse 2s infinite ease-in-out;
}

.trend-line-chart__callout,
.trend-line-chart__callout-label,
.trend-line-chart__callout-value {
  position: absolute;
  display: block;
}

.trend-line-chart__callout {
  transform: translate(-50%, -100%);
}

.trend-line-chart__callout--low {
  transform: translate(-50%, 0%);
}

.trend-line-chart__callout-label {
  position: static;
  font-size: 16rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  color: #4f6ce8;
}

.trend-line-chart__callout-value {
  position: static;
  margin-top: 4rpx;
  font-size: 18rpx;
  font-weight: 800;
  color: #2c2f30;
}

.trend-line-chart__axis {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14rpx 20rpx 0;
  font-size: 18rpx;
  font-weight: 700;
  color: #7a879a;
}

.trend-line-chart__axis text {
  position: static;
  display: block;
  min-width: 64rpx;
  text-align: center;
}

@keyframes trend-line-flow {
  to {
    stroke-dashoffset: -120;
  }
}

@keyframes trend-scanline {
  0% {
    left: -90rpx;
    opacity: 0;
  }
  18% {
    opacity: 1;
  }
  82% {
    opacity: 1;
  }
  100% {
    left: calc(100% + 90rpx);
    opacity: 0;
  }
}

@keyframes trend-marker-pulse {
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.45); opacity: 0.46; }
  100% { transform: scale(1); opacity: 1; }
}
</style>
