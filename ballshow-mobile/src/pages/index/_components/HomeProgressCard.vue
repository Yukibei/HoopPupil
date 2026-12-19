<script setup lang="ts">
import type { HomeProgressCardCopy } from '../content'

defineProps<{
  copy: HomeProgressCardCopy
}>()

defineEmits<{
  open: []
}>()
</script>

<template>
  <view class="progress-card" @tap="$emit('open')">
    <view class="progress-card__head">
      <view class="progress-card__copy">
        <text class="progress-card__eyebrow">{{ copy.eyebrow }}</text>
        <text class="progress-card__title">{{ copy.title }}</text>
      </view>
      <text class="progress-card__arrow" aria-hidden="true">→</text>
    </view>

    <text class="progress-card__description">{{ copy.description }}</text>

    <view class="progress-card__action">
      <text>{{ copy.actionLabel }}</text>
      <text class="progress-card__action-arrow" aria-hidden="true">→</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.progress-card,
.progress-card__head,
.progress-card__action {
  display: flex;
}

.progress-card {
  @include ios.press-feedback();

  flex-direction: column;
  gap: 16rpx;
  padding: 24rpx;
  border: 1rpx solid var(--app-line);
  border-radius: 16rpx;
  background: var(--app-card-strong);
}

.progress-card__head {
  justify-content: space-between;
  align-items: center;
  gap: 12rpx;
}

.progress-card__copy {
  display: flex;
  flex-direction: column;
}

.progress-card__eyebrow,
.progress-card__title,
.progress-card__description,
.progress-card__arrow,
.progress-card__action-arrow {
  display: block;
}

.progress-card__eyebrow {
  font-size: 18rpx;
  font-weight: 700;
  color: var(--app-muted);
}

.progress-card__title {
  margin-top: 8rpx;
  font-size: 32rpx;
  font-weight: 800;
  color: var(--app-ink);
}

.progress-card__arrow {
  flex: none;
  color: var(--app-blue);
  font-size: 36rpx;
}

.progress-card__description {
  font-size: 22rpx;
  line-height: 1.55;
  color: var(--app-body);
}

.progress-card__action {
  justify-content: space-between;
  align-items: center;
  padding-top: 12rpx;
  border-top: 1rpx solid var(--app-line);
  font-size: 22rpx;
  font-weight: 700;
  color: var(--app-blue);
}

.progress-card__action-arrow {
  font-size: 28rpx;
}
</style>
