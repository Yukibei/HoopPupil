<script setup lang="ts">
import type { NormalizedBasketballPlayer } from '../../../utils/basketball/types.js'

defineProps<{
  players: NormalizedBasketballPlayer[]
  activePlayerId: string
}>()

defineEmits<{
  (event: 'select', playerId: string): void
}>()
</script>

<template>
  <scroll-view scroll-x class="player-picker">
    <view class="player-picker__list">
      <view
        v-for="player in players"
        :key="player.playerId"
        class="player-card"
        :class="{ 'player-card--active': activePlayerId === player.playerId }"
        @tap="$emit('select', player.playerId)"
      >
        <view class="player-card__avatar">
          <image v-if="player.avatarUrl" class="player-card__avatar-image" :src="player.avatarUrl" mode="aspectFill" />
          <text v-else class="player-card__avatar-text">{{ player.playerName.slice(0, 1) }}</text>
        </view>
        <text class="player-card__name">{{ player.playerName }}</text>
        <text class="player-card__meta">{{ player.teamName }}</text>
        <text class="player-card__meta">{{ player.positionLabel }} · #{{ player.jerseyNumber }}</text>
      </view>
    </view>
  </scroll-view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.player-picker {
  width: 100%;
  margin-top: 18rpx;
  white-space: nowrap;
}

.player-picker__list {
  display: inline-flex;
  gap: 16rpx;
  padding-bottom: 6rpx;
}

.player-card {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 24rpx);
  @include ios.press-feedback();

  width: 228rpx;
  padding: 22rpx;
  background: var(--surface-card-strong, rgba(255, 255, 255, 0.94));
}

.player-card__avatar,
.player-card__name,
.player-card__meta,
.player-card__avatar-text {
  display: block;
}

.player-card__avatar {
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
  overflow: hidden;
  border: 2rpx solid var(--surface-card-border, rgba(15, 23, 42, 0.08));
  background: var(--surface-card-tint, rgba(52, 120, 246, 0.08));
  display: flex;
  align-items: center;
  justify-content: center;
}

.player-card__avatar-image {
  width: 100%;
  height: 100%;
}

.player-card__avatar-text {
  font-size: 32rpx;
  font-weight: 800;
  color: var(--shell-accent, #3478f6);
}

.player-card__name {
  margin-top: 16rpx;
  font-size: 28rpx;
  font-weight: 700;
  color: var(--shell-text-strong, #111827);
}

.player-card__meta {
  margin-top: 8rpx;
  font-size: 21rpx;
  line-height: 1.6;
  color: var(--shell-text-body, #475569);
}

.player-card--active {
  border-color: var(--shell-pill-border, rgba(52, 120, 246, 0.12));
  background: var(--surface-card-tint, rgba(52, 120, 246, 0.08));
  box-shadow: 0 10rpx 24rpx rgba(52, 120, 246, 0.12);
}

.player-card--active .player-card__avatar {
  border-color: transparent;
  background: var(--shell-accent, #3478f6);
}

.player-card--active .player-card__avatar-text {
  color: #ffffff;
}

.player-card--active .player-card__name,
.player-card--active .player-card__meta {
  color: var(--shell-accent, #3478f6);
}
</style>
