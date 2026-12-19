<script setup lang="ts">
import type { BasketballLeaderboardEntry } from '../../../utils/basketball/types.js'

defineProps<{
  leader: BasketballLeaderboardEntry
  unitLabel: string
}>()

defineEmits<{
  (event: 'select', playerId: string): void
}>()
</script>

<template>
  <view class="leader-card" @tap="$emit('select', leader.playerId)">
    <view class="leader-card__header">
      <view>
        <text class="leader-card__eyebrow">当前榜首</text>
        <text class="leader-card__title">{{ leader.playerName }}</text>
        <text class="leader-card__desc">{{ leader.supportingText }}</text>
      </view>
      <view class="leader-card__value-wrap">
        <text class="leader-card__value">{{ leader.valueText }}</text>
        <text class="leader-card__unit">{{ unitLabel }}</text>
      </view>
    </view>

    <view class="leader-card__footer">
      <text class="leader-card__context">{{ leader.contextText }}</text>
      <text class="leader-card__badge">{{ leader.badgeText }}</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.leader-card {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 24rpx);

  margin-bottom: 18rpx;
  padding: 28rpx;
  background: var(--surface-card-strong, rgba(255, 255, 255, 0.94));
}

.leader-card__header,
.leader-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
}

.leader-card__eyebrow,
.leader-card__title,
.leader-card__desc,
.leader-card__value,
.leader-card__unit,
.leader-card__context,
.leader-card__badge {
  display: block;
}

.leader-card__eyebrow {
  @include ios.pill();

  text-transform: uppercase;
}

.leader-card__title {
  margin-top: 14rpx;
  font-size: 38rpx;
  font-weight: 700;
  color: var(--shell-text-strong, #111827);
}

.leader-card__desc {
  margin-top: 10rpx;
  font-size: 23rpx;
  line-height: 1.7;
  color: var(--shell-text-body, #475569);
}

.leader-card__value-wrap {
  flex-shrink: 0;
  padding: 16rpx 18rpx;
  border-radius: 20rpx;
  border: 2rpx solid var(--shell-pill-border, rgba(52, 120, 246, 0.12));
  background: var(--surface-card-tint, rgba(52, 120, 246, 0.08));
  text-align: right;
}

.leader-card__value {
  font-size: 46rpx;
  font-weight: 800;
  color: var(--shell-accent, #3478f6);
}

.leader-card__unit {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: var(--shell-text-muted, #6b7280);
}

.leader-card__footer {
  margin-top: 22rpx;
  padding-top: 18rpx;
  border-top: 2rpx solid rgba(15, 23, 42, 0.06);
}

.leader-card__context {
  font-size: 23rpx;
  line-height: 1.7;
  color: var(--shell-text-body, #475569);
}

.leader-card__badge {
  @include ios.pill(rgba(15, 23, 42, 0.04), var(--shell-text-muted, #6b7280), rgba(15, 23, 42, 0.06));

  flex-shrink: 0;
}
</style>
