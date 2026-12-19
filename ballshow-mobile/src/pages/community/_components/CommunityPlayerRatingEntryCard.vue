<script setup lang="ts">
defineProps<{
  playerName: string
  teamName: string
  statLine: string
  ratingText: string
  reviewCountText: string
  entryLabel: string
}>()

defineEmits<{
  (event: 'select'): void
}>()
</script>

<template>
  <view class="player-card" @tap="$emit('select')">
    <view class="player-card__top">
      <text class="player-card__name">{{ playerName }}</text>
      <text class="player-card__entry">{{ entryLabel }}</text>
    </view>
    <text class="player-card__team">{{ teamName }}</text>
    <text class="player-card__stat">{{ statLine }}</text>
    <text class="player-card__meta">{{ ratingText }} / {{ reviewCountText }}</text>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.player-card {
  @include ios.surface-card(var(--surface-card-soft, rgba(248, 250, 252, 0.84)), 22rpx);

  margin-top: 14rpx;
  padding: 22rpx;
}

.player-card__top {
  display: flex;
  justify-content: space-between;
  gap: 16rpx;
}

.player-card__name,
.player-card__entry,
.player-card__team,
.player-card__stat,
.player-card__meta {
  display: block;
}

.player-card__name {
  @include ios.heading(26rpx);
}

.player-card__entry {
  font-size: 22rpx;
  color: var(--shell-accent, #3478f6);
}

.player-card__team,
.player-card__stat,
.player-card__meta {
  margin-top: 10rpx;
  @include ios.body(23rpx);
}
</style>
