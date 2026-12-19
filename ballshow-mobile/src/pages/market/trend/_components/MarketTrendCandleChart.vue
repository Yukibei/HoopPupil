<script setup lang="ts">
import type { ShoePriceTrendCandle } from '../shoe-price-trend-directory.js'

defineProps<{
  candles: ShoePriceTrendCandle[]
}>()
</script>

<template>
  <scroll-view class="chart-scroll" scroll-x enable-flex>
    <view class="chart-stage">
      <view v-for="item in candles" :key="item.key" class="candle-card">
        <view class="candle-card__prices">
          <text>{{ item.highPrice }}</text>
          <text>{{ item.lowPrice }}</text>
        </view>

        <view class="candle-card__plot">
          <view
            class="candle-card__wick"
            :class="`candle-card__wick--${item.direction}`"
            :style="{ top: `${item.wickTopPercent}%`, height: `${item.wickHeightPercent}%` }"
          />
          <view
            class="candle-card__body"
            :class="`candle-card__body--${item.direction}`"
            :style="{ top: `${item.bodyTopPercent}%`, height: `${item.bodyHeightPercent}%` }"
          />
        </view>

        <view class="candle-card__meta">
          <text class="candle-card__label">{{ item.label }}</text>
          <text class="candle-card__close">{{ item.closePrice }}</text>
          <text class="candle-card__open">开 {{ item.openPrice }}</text>
        </view>
      </view>
    </view>
  </scroll-view>
</template>

<style scoped lang="scss">
.chart-scroll {
  white-space: nowrap;
}

.chart-stage {
  display: inline-flex;
  gap: 18rpx;
  min-width: 100%;
  padding-bottom: 8rpx;
}

.candle-card {
  width: 122rpx;
  padding: 18rpx;
  border-radius: 22rpx;
  background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
  box-shadow: 0 12rpx 28rpx rgba(15, 23, 42, 0.05);
}

.candle-card__prices,
.candle-card__meta {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.candle-card__prices,
.candle-card__open {
  font-size: 20rpx;
  color: #64748b;
}

.candle-card__plot {
  position: relative;
  height: 280rpx;
  margin: 16rpx 0;
  border-radius: 18rpx;
  background:
    linear-gradient(rgba(148, 163, 184, 0.12) 2rpx, transparent 2rpx),
    linear-gradient(90deg, rgba(148, 163, 184, 0.08) 2rpx, transparent 2rpx),
    linear-gradient(180deg, #f8fbff 0%, #eef4ff 100%);
  background-size: 100% 72rpx, 100% 72rpx, auto;
}

.candle-card__wick,
.candle-card__body {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  border-radius: 999rpx;
}

.candle-card__wick {
  width: 8rpx;
}

.candle-card__body {
  width: 34rpx;
}

.candle-card__wick--up,
.candle-card__body--up {
  background: #0f766e;
}

.candle-card__wick--down,
.candle-card__body--down {
  background: #dc2626;
}

.candle-card__label,
.candle-card__close,
.candle-card__open {
  display: block;
}

.candle-card__label {
  font-size: 21rpx;
  color: #475569;
}

.candle-card__close {
  font-size: 24rpx;
  font-weight: 700;
  color: #0f172a;
}
</style>
