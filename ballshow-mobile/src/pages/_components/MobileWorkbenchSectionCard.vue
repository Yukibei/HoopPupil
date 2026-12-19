<script setup lang="ts">
defineProps<{
  step: string
  title: string
  description?: string
}>()
</script>

<template>
  <view class="workbench-section-card">
    <view class="workbench-section-card__head">
      <text class="workbench-section-card__step">{{ step }}</text>
      <view class="workbench-section-card__titles">
        <text class="workbench-section-card__title">{{ title }}</text>
        <text v-if="description" class="workbench-section-card__desc">{{ description }}</text>
      </view>
    </view>
    <view class="workbench-section-card__body">
      <slot />
    </view>
  </view>
</template>

<style scoped lang="scss">
@use './mobile-ios.scss' as ios;

.workbench-section-card {
  position: relative;
  margin-bottom: 20rpx;
  padding: 28rpx;
  @include ios.surface-card();
}

.workbench-section-card__head {
  display: flex;
  gap: 18rpx;
  align-items: flex-start;
}

.workbench-section-card__step {
  flex-shrink: 0;
  min-width: 92rpx;
  padding: 10rpx 16rpx;
  border-radius: var(--radius-pill, 999rpx);
  border: 2rpx solid var(--shell-pill-border, rgba(52, 120, 246, 0.12));
  background: var(--shell-pill-background, rgba(52, 120, 246, 0.08));
  font-size: 22rpx;
  font-weight: 600;
  text-align: center;
  letter-spacing: 0.6rpx;
  color: var(--shell-accent, #3478f6);
}

.workbench-section-card__title,
.workbench-section-card__desc {
  display: block;
}

.workbench-section-card__title {
  @include ios.heading();
}

.workbench-section-card__desc {
  margin-top: 12rpx;
  @include ios.body(23rpx, var(--shell-text-muted, #6b7280));
}

.workbench-section-card__body {
  margin-top: 20rpx;
  position: relative;
  z-index: 1;
}
</style>
