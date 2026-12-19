<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <view class="feature-section-card">
    <text class="feature-section-card__title">{{ title }}</text>
    <text v-if="description" class="feature-section-card__desc">{{ description }}</text>
    <slot />
  </view>
</template>

<style scoped lang="scss">
@use './mobile-ios.scss' as ios;

.feature-section-card {
  position: relative;
  margin-bottom: 20rpx;
  padding: 28rpx;
  @include ios.surface-card();
}

.feature-section-card::before {
  content: '';
  position: absolute;
  left: 28rpx;
  top: 28rpx;
  width: 12rpx;
  height: 12rpx;
  border-radius: 999rpx;
  background: var(--shell-accent, #3478f6);
  opacity: 0.18;
}

.feature-section-card__title,
.feature-section-card__desc {
  display: block;
  position: relative;
  z-index: 1;
}

.feature-section-card__title {
  padding-left: 24rpx;
  @include ios.heading();
}

.feature-section-card__desc {
  margin-top: 12rpx;
  @include ios.body(23rpx, var(--shell-text-muted, #6b7280));
}
</style>
