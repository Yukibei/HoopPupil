<script setup lang="ts">
defineProps<{
  badgeText: string
  title: string
  subtitle: string
  stageText: string
  heatText: string
  topicCount: number
  coverImage: string
  highlightTags: string[]
}>()

defineEmits<{
  (event: 'select'): void
}>()
</script>

<template>
  <view class="game-card" @tap="$emit('select')">
    <image class="game-card__image" :src="coverImage" mode="aspectFill" />
    <view class="game-card__top">
      <text class="game-card__badge">{{ badgeText }}</text>
      <text class="game-card__stage">{{ stageText }}</text>
    </view>
    <text class="game-card__title">{{ title }}</text>
    <text class="game-card__subtitle">{{ subtitle }}</text>
    <view class="game-card__meta-row">
      <text class="game-card__meta">{{ heatText }}</text>
      <text class="game-card__meta">{{ topicCount }} 个议题</text>
    </view>
    <view class="game-card__tags">
      <text v-for="tag in highlightTags.slice(0, 3)" :key="tag" class="game-card__tag">{{ tag }}</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.game-card {
  @include ios.surface-card();
  @include ios.press-feedback();

  margin-bottom: 14rpx;
  padding: 22rpx;
}

.game-card__image {
  width: 100%;
  height: 210rpx;
  border-radius: 22rpx;
  background: rgba(241, 245, 249, 0.9);
}

.game-card__top,
.game-card__meta-row {
  display: flex;
  justify-content: space-between;
  gap: 16rpx;
}

.game-card__badge,
.game-card__stage,
.game-card__title,
.game-card__subtitle,
.game-card__meta {
  display: block;
}

.game-card__badge {
  @include ios.pill();

  margin-top: 16rpx;
}

.game-card__stage {
  margin-top: 24rpx;
  font-size: 20rpx;
  color: var(--shell-text-muted, #6b7280);
}

.game-card__title {
  @include ios.heading(30rpx);

  margin-top: 14rpx;
}

.game-card__subtitle,
.game-card__meta {
  @include ios.body();

  margin-top: 12rpx;
}

.game-card__meta {
  color: var(--shell-text-muted, #6b7280);
}

.game-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 16rpx;
}

.game-card__tag {
  @include ios.pill(rgba(15, 23, 42, 0.04), var(--shell-text-muted, #6b7280), rgba(15, 23, 42, 0.06));
}

@media (prefers-color-scheme: dark) {
  .game-card__tag {
    border-color: rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.06);
  }
}
</style>
