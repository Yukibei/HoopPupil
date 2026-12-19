<script setup lang="ts">
import { computed } from 'vue'
import type { BasketballPkTrendColumn } from '../../../utils/basketball/pk.js'

const props = defineProps<{
  playerAName: string
  playerBName: string
  playerAColumns: BasketballPkTrendColumn[]
  playerBColumns: BasketballPkTrendColumn[]
}>()

const hasColumns = computed(() => props.playerAColumns.length > 0 || props.playerBColumns.length > 0)

const resolveBarHeight = (heightRatio: number) => `${Math.max(Math.round(heightRatio * 132), 18)}rpx`
</script>

<template>
  <view v-if="hasColumns" class="trend-board">
    <view class="trend-lane trend-lane--player-a">
      <view class="trend-lane__header">
        <view>
          <text class="trend-lane__name">{{ playerAName }}</text>
          <text class="trend-lane__meta">最近 {{ playerAColumns.length }} 场</text>
        </view>
        <text class="trend-lane__badge">A 面走势</text>
      </view>

      <view class="trend-lane__bars">
        <view v-for="column in playerAColumns" :key="`a-${column.matchId}`" class="trend-bar">
          <text class="trend-bar__value">{{ column.valueText }}</text>
          <view class="trend-bar__track">
            <view
              class="trend-bar__fill trend-bar__fill--player-a"
              :style="{ height: resolveBarHeight(column.heightRatio) }"
            />
          </view>
          <text class="trend-bar__label">{{ column.label }}</text>
        </view>
      </view>
    </view>

    <view class="trend-lane trend-lane--player-b">
      <view class="trend-lane__header">
        <view>
          <text class="trend-lane__name">{{ playerBName }}</text>
          <text class="trend-lane__meta">最近 {{ playerBColumns.length }} 场</text>
        </view>
        <text class="trend-lane__badge">B 面走势</text>
      </view>

      <view class="trend-lane__bars">
        <view v-for="column in playerBColumns" :key="`b-${column.matchId}`" class="trend-bar">
          <text class="trend-bar__value">{{ column.valueText }}</text>
          <view class="trend-bar__track">
            <view
              class="trend-bar__fill trend-bar__fill--player-b"
              :style="{ height: resolveBarHeight(column.heightRatio) }"
            />
          </view>
          <text class="trend-bar__label">{{ column.label }}</text>
        </view>
      </view>
    </view>
  </view>

  <view v-else class="trend-empty">
    <text class="trend-empty__text">暂无走势数据</text>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.trend-board,
.trend-empty {
  margin-top: 18rpx;
}

.trend-lane,
.trend-empty {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 26rpx);

  padding: 24rpx;
  background: var(--surface-card-strong, rgba(255, 255, 255, 0.94));
}

.trend-lane + .trend-lane {
  margin-top: 16rpx;
}

.trend-lane--player-a {
  background: rgba(52, 120, 246, 0.08);
}

.trend-lane--player-b {
  background: var(--surface-card-soft, rgba(248, 250, 252, 0.84));
  box-shadow: none;
}

.trend-lane__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.trend-lane__name,
.trend-lane__meta,
.trend-lane__badge,
.trend-bar__value,
.trend-bar__label,
.trend-empty__text {
  display: block;
}

.trend-lane__name {
  font-size: 28rpx;
  font-weight: 800;
  color: var(--shell-text-strong, #111827);
}

.trend-lane__meta,
.trend-bar__label,
.trend-empty__text {
  margin-top: 8rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: var(--shell-text-body, #475569);
}

.trend-lane__badge {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  font-size: 20rpx;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.6);
  color: var(--shell-text-body, #475569);
}

.trend-lane__bars {
  display: flex;
  gap: 14rpx;
  margin-top: 22rpx;
}

.trend-bar {
  position: relative;
  flex: 1;
  min-width: 0;
}

.trend-bar__track {
  position: relative;
  height: 160rpx;
  border-radius: 18rpx;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.4), rgba(255, 255, 255, 0.08)),
    rgba(255, 255, 255, 0.58);
  border: 2rpx solid rgba(148, 163, 184, 0.12);
  overflow: hidden;
}

.trend-bar__track::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 33%;
  border-top: 2rpx dashed rgba(148, 163, 184, 0.12);
}

.trend-bar__track::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 66%;
  border-top: 2rpx dashed rgba(148, 163, 184, 0.12);
}

.trend-bar__fill {
  position: absolute;
  left: 10rpx;
  right: 10rpx;
  bottom: 10rpx;
  border-radius: 14rpx 14rpx 10rpx 10rpx;
}

.trend-bar__fill--player-a {
  background: linear-gradient(180deg, rgba(52, 120, 246, 0.5), rgba(52, 120, 246, 0.98));
}

.trend-bar__fill--player-b {
  background: linear-gradient(180deg, rgba(71, 85, 105, 0.38), rgba(71, 85, 105, 0.92));
}

.trend-bar__value {
  margin-bottom: 10rpx;
  font-size: 24rpx;
  font-weight: 800;
  text-align: center;
  color: var(--shell-text-strong, #111827);
}

.trend-bar__label {
  margin-top: 10rpx;
  text-align: center;
}
</style>
