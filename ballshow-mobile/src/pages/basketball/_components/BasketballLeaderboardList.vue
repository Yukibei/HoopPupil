<script setup lang="ts">
import type { BasketballLeaderboardEntry } from '../../../utils/basketball/types.js'

withDefaults(defineProps<{
  entries: BasketballLeaderboardEntry[]
  unitLabel: string
  showHash?: boolean
}>(), {
  showHash: true
})

defineEmits<{
  (event: 'select', playerId: string): void
}>()
</script>

<template>
  <view v-if="entries.length" class="leaderboard-list">
    <view
      v-for="entry in entries"
      :key="`${entry.playerId}-${entry.matchId || entry.season}-${entry.rank}`"
      class="leaderboard-item"
      @tap="$emit('select', entry.playerId)"
    >
      <view class="leaderboard-item__rank">
        <text class="leaderboard-item__rank-text">{{ showHash ? `#${entry.rank}` : entry.rank }}</text>
      </view>

      <view class="leaderboard-item__avatar">
        <image v-if="entry.avatarUrl" class="leaderboard-item__avatar-image" :src="entry.avatarUrl" mode="aspectFill" />
        <text v-else class="leaderboard-item__avatar-text">{{ entry.playerName.slice(0, 1) }}</text>
      </view>

      <view class="leaderboard-item__body">
        <view class="leaderboard-item__top">
          <view class="leaderboard-item__meta">
            <text class="leaderboard-item__name">{{ entry.playerName }}</text>
            <text class="leaderboard-item__supporting">{{ entry.supportingText }}</text>
          </view>
          <view class="leaderboard-item__value-wrap">
            <text class="leaderboard-item__value">{{ entry.valueText }}</text>
            <text class="leaderboard-item__unit">{{ unitLabel }}</text>
          </view>
        </view>

        <view class="leaderboard-item__bottom">
          <text class="leaderboard-item__context">{{ entry.contextText }}</text>
          <text class="leaderboard-item__badge">{{ entry.badgeText }}</text>
        </view>
      </view>
    </view>
  </view>

  <view v-else class="empty-state">
    <text class="empty-state__text">当前样本下暂无可展示的榜单结果</text>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.leaderboard-list {
  margin-top: 18rpx;
}

.leaderboard-item,
.empty-state {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 24rpx);

  padding: 24rpx;
  background: var(--surface-card-strong, rgba(255, 255, 255, 0.94));
}

.leaderboard-item {
  @include ios.press-feedback();

  display: flex;
  gap: 18rpx;
  align-items: center;
  margin-bottom: 16rpx;
}

.leaderboard-item:last-child {
  margin-bottom: 0;
}

.leaderboard-item__rank,
.leaderboard-item__avatar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.leaderboard-item__rank {
  width: 76rpx;
  height: 76rpx;
  border-radius: 22rpx;
  border: 2rpx solid var(--shell-pill-border, rgba(52, 120, 246, 0.12));
  background: var(--surface-card-tint, rgba(52, 120, 246, 0.08));
}

.leaderboard-item__rank-text,
.leaderboard-item__avatar-text,
.leaderboard-item__name,
.leaderboard-item__supporting,
.leaderboard-item__value,
.leaderboard-item__unit,
.leaderboard-item__context,
.leaderboard-item__badge,
.empty-state__text {
  display: block;
}

.leaderboard-item__rank-text,
.leaderboard-item__avatar-text {
  font-size: 24rpx;
  font-weight: 800;
  color: var(--shell-accent, #3478f6);
}

.leaderboard-item__avatar {
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
  overflow: hidden;
  border: 2rpx solid var(--surface-card-border, rgba(15, 23, 42, 0.08));
  background: var(--surface-card-soft, rgba(248, 250, 252, 0.84));
}

.leaderboard-item__avatar-image {
  width: 100%;
  height: 100%;
}

.leaderboard-item__body,
.leaderboard-item__meta {
  min-width: 0;
}

.leaderboard-item__body {
  flex: 1;
}

.leaderboard-item__top,
.leaderboard-item__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.leaderboard-item__name {
  font-size: 30rpx;
  font-weight: 700;
  color: var(--shell-text-strong, #111827);
}

.leaderboard-item__supporting,
.leaderboard-item__context,
.empty-state__text {
  margin-top: 8rpx;
  font-size: 23rpx;
  line-height: 1.6;
  color: var(--shell-text-body, #475569);
}

.leaderboard-item__value-wrap {
  flex-shrink: 0;
  text-align: right;
}

.leaderboard-item__value {
  font-size: 34rpx;
  font-weight: 800;
  color: var(--shell-accent, #3478f6);
}

.leaderboard-item__unit {
  margin-top: 6rpx;
  font-size: 20rpx;
  color: var(--shell-text-muted, #6b7280);
}

.leaderboard-item__bottom {
  margin-top: 14rpx;
}

.leaderboard-item__context {
  margin-top: 0;
}

.leaderboard-item__badge {
  @include ios.pill(rgba(15, 23, 42, 0.04), var(--shell-text-muted, #6b7280), rgba(15, 23, 42, 0.06));

  flex-shrink: 0;
}

.empty-state {
  margin-top: 18rpx;
}
</style>
