<script setup lang="ts">
import { computed } from 'vue'
import type { MobileDashboardTrendBoard } from '../mobile-dashboard-types.js'

const props = defineProps<{
  board: MobileDashboardTrendBoard
}>()

const maxValue = computed(() =>
  Math.max(...props.board.points.map((item) => item.value), 1)
)

const chartPoints = computed(() =>
  props.board.points.length > 0 ? props.board.points : [{ label: '暂无', value: 0 }]
)

const getBarHeight = (value: number) => `${Math.max(16, (value / maxValue.value) * 100)}%`
</script>

<template>
  <view class="trend-board" :class="`trend-board--${board.tone}`">
    <view class="trend-board__header">
      <view>
        <text class="trend-board__title">{{ board.title }}</text>
        <text class="trend-board__headline">{{ board.headline }}</text>
      </view>
      <view class="trend-board__summary">
        <text class="trend-board__value">{{ board.value }}</text>
        <text class="trend-board__delta">{{ board.delta }}</text>
      </view>
    </view>

    <view class="trend-board__chart">
      <view v-for="item in chartPoints" :key="item.label" class="trend-board__bar-group">
        <view class="trend-board__bar-track">
          <view class="trend-board__bar" :style="{ height: getBarHeight(item.value) }" />
        </view>
        <text class="trend-board__label">{{ item.label }}</text>
      </view>
    </view>

    <text class="trend-board__hint">{{ board.hint }}</text>
  </view>
</template>

<style scoped lang="scss">
.trend-board {
  padding: 24rpx;
  border-radius: 24rpx;
  background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
  border: 2rpx solid rgba(148, 163, 184, 0.12);
}

.trend-board + .trend-board {
  margin-top: 16rpx;
}

.trend-board__header,
.trend-board__summary,
.trend-board__chart {
  display: flex;
}

.trend-board__header {
  justify-content: space-between;
  gap: 18rpx;
}

.trend-board__summary {
  flex-direction: column;
  align-items: flex-end;
}

.trend-board__title,
.trend-board__headline,
.trend-board__value,
.trend-board__delta,
.trend-board__label,
.trend-board__hint {
  display: block;
}

.trend-board__title {
  font-size: 28rpx;
  font-weight: 700;
  color: #0f172a;
}

.trend-board__headline,
.trend-board__hint {
  margin-top: 8rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: #64748b;
}

.trend-board__value {
  font-size: 32rpx;
  font-weight: 800;
  color: #0f172a;
}

.trend-board__delta {
  margin-top: 8rpx;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  font-size: 20rpx;
  font-weight: 700;
}

.trend-board__chart {
  align-items: flex-end;
  gap: 12rpx;
  min-height: 180rpx;
  margin-top: 20rpx;
}

.trend-board__bar-group {
  flex: 1;
  min-width: 0;
}

.trend-board__bar-track {
  display: flex;
  align-items: flex-end;
  height: 150rpx;
  border-radius: 18rpx;
  background: rgba(226, 232, 240, 0.72);
}

.trend-board__bar {
  width: 100%;
  border-radius: 18rpx;
}

.trend-board__label {
  margin-top: 10rpx;
  font-size: 19rpx;
  text-align: center;
  color: #64748b;
}

.trend-board--cyan .trend-board__delta {
  background: rgba(6, 182, 212, 0.12);
  color: #0891b2;
}

.trend-board--cyan .trend-board__bar {
  background: linear-gradient(180deg, #22d3ee 0%, #1d4ed8 100%);
}

.trend-board--amber .trend-board__delta {
  background: rgba(245, 158, 11, 0.14);
  color: #d97706;
}

.trend-board--amber .trend-board__bar {
  background: linear-gradient(180deg, #fbbf24 0%, #f97316 100%);
}
</style>
