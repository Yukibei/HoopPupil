<script setup lang="ts">
import type { MobileDashboardDistributionBar } from '../mobile-dashboard-types.js'

defineProps<{
  title: string
  items: MobileDashboardDistributionBar[]
  tone: 'blue' | 'orange'
}>()
</script>

<template>
  <view class="distribution-board">
    <text class="distribution-board__title">{{ title }}</text>

    <view class="distribution-list">
      <view v-for="item in items" :key="item.label" class="distribution-item">
        <view class="distribution-item__top">
          <text class="distribution-item__label">{{ item.label }}</text>
          <text class="distribution-item__value">{{ item.value }}</text>
        </view>
        <view class="distribution-item__track">
          <view
            class="distribution-item__fill"
            :class="`distribution-item__fill--${tone}`"
            :style="{ width: `${item.share}%` }"
          />
        </view>
        <text class="distribution-item__hint">{{ item.hint }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.distribution-board + .distribution-board {
  margin-top: 20rpx;
}

.distribution-board__title,
.distribution-item__label,
.distribution-item__value,
.distribution-item__hint {
  display: block;
}

.distribution-board__title {
  font-size: 28rpx;
  font-weight: 700;
  color: #0f172a;
}

.distribution-list {
  display: grid;
  gap: 16rpx;
  margin-top: 18rpx;
}

.distribution-item {
  padding: 22rpx;
  border-radius: 22rpx;
  background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
  border: 2rpx solid rgba(148, 163, 184, 0.12);
}

.distribution-item__top {
  display: flex;
  justify-content: space-between;
  gap: 16rpx;
}

.distribution-item__label {
  font-size: 24rpx;
  font-weight: 700;
  color: #0f172a;
}

.distribution-item__value {
  font-size: 22rpx;
  font-weight: 700;
  color: #1d4ed8;
}

.distribution-item__track {
  overflow: hidden;
  height: 14rpx;
  margin-top: 14rpx;
  border-radius: 999rpx;
  background: rgba(226, 232, 240, 0.8);
}

.distribution-item__fill {
  height: 100%;
  border-radius: 999rpx;
}

.distribution-item__fill--blue {
  background: linear-gradient(90deg, #38bdf8 0%, #1d4ed8 100%);
}

.distribution-item__fill--orange {
  background: linear-gradient(90deg, #fbbf24 0%, #f97316 100%);
}

.distribution-item__hint {
  margin-top: 12rpx;
  font-size: 21rpx;
  line-height: 1.7;
  color: #64748b;
}
</style>
