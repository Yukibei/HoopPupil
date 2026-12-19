<script setup lang="ts">
defineProps<{
  badge: string
  title: string
  summary: string
  meta: string
  heat: string
  tone: 'brand' | 'spark' | 'court'
}>()

defineEmits<{
  (event: 'select'): void
}>()
</script>

<template>
  <view class="talk-card" :class="`talk-card--${tone}`" @tap="$emit('select')">
    <view class="talk-card__top">
      <text class="talk-card__badge">{{ badge }}</text>
      <text class="talk-card__heat">{{ heat }}</text>
    </view>
    <text class="talk-card__title">{{ title }}</text>
    <text class="talk-card__summary">{{ summary }}</text>
    <text class="talk-card__meta">{{ meta }}</text>
  </view>
</template>

<style scoped lang="scss">
@use '../../../_components/mobile-ios.scss' as ios;

.talk-card {
  @include ios.press-feedback();

  position: relative;
  overflow: hidden;
  margin-bottom: 16rpx;
  padding: 24rpx;
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.8);
}

.talk-card::before {
  content: '';
  position: absolute;
  inset: 0;
  opacity: 0.88;
  pointer-events: none;
}

.talk-card--brand::before {
  background: linear-gradient(150deg, rgba(255, 255, 255, 0.96), rgba(218, 233, 255, 0.94));
}

.talk-card--spark::before {
  background: linear-gradient(150deg, rgba(255, 255, 255, 0.96), rgba(229, 244, 255, 0.9), rgba(255, 236, 223, 0.92));
}

.talk-card--court::before {
  background: linear-gradient(150deg, rgba(255, 255, 255, 0.96), rgba(226, 239, 255, 0.9), rgba(227, 255, 244, 0.92));
}

.talk-card__top,
.talk-card__title,
.talk-card__summary,
.talk-card__meta {
  position: relative;
  z-index: 1;
  display: block;
}

.talk-card__top {
  display: flex;
  justify-content: space-between;
  gap: 16rpx;
}

.talk-card__badge,
.talk-card__heat {
  position: relative;
  z-index: 1;
  width: fit-content;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  font-size: 20rpx;
  font-weight: 600;
}

.talk-card__badge {
  background: rgba(14, 31, 63, 0.08);
  color: #1f5ddc;
}

.talk-card__heat {
  background: rgba(255, 255, 255, 0.58);
  color: #4f6485;
}

.talk-card__title {
  margin-top: 18rpx;
  font-size: 30rpx;
  font-weight: 700;
  line-height: 1.36;
  color: #10223d;
}

.talk-card__summary {
  margin-top: 12rpx;
  font-size: 24rpx;
  line-height: 1.68;
  color: #4b607e;
}

.talk-card__meta {
  margin-top: 16rpx;
  font-size: 21rpx;
  color: #70809c;
}
</style>
