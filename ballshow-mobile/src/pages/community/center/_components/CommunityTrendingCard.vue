<script setup lang="ts">
defineProps<{
  title: string
  tags: string[]
  imageUrl: string
  tone?: 'primary' | 'secondary'
}>()
</script>

<template>
  <view class="trend-card" :class="`trend-card--${tone || 'primary'}`">
    <image class="trend-card__bg" :src="imageUrl" mode="aspectFill" />
    <view class="trend-card__gradient" />

    <view class="trend-card__body">
      <view class="trend-card__tags">
        <text v-for="tag in tags.slice(0, 2)" :key="tag" class="trend-card__tag">{{ tag }}</text>
      </view>
      <text class="trend-card__title">{{ title }}</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
.trend-card {
  position: relative;
  flex-shrink: 0;
  display: block;
  width: 612rpx;
  height: 432rpx;
  overflow: hidden;
  border-radius: 24rpx;
  background:
    radial-gradient(circle at 76% 24%, rgba(255, 196, 116, 0.28), transparent 16%),
    radial-gradient(circle at 18% 12%, rgba(255, 255, 255, 0.2), transparent 18%),
    linear-gradient(155deg, #12214b 0%, #2344b9 72%, #3251c5 100%);
  box-shadow: 0 22rpx 44rpx rgba(0, 47, 167, 0.08);
}

.trend-card__bg,
.trend-card__gradient {
  position: absolute;
  inset: 0;
}

.trend-card__bg {
  width: 100%;
  height: 100%;
  opacity: 0.96;
  transform: scale(1.04);
}

.trend-card__gradient {
  background: linear-gradient(180deg, rgba(12, 15, 16, 0.04) 10%, rgba(50, 81, 197, 0.9) 100%);
}

.trend-card--secondary .trend-card__gradient {
  background: linear-gradient(180deg, rgba(12, 15, 16, 0.04) 10%, rgba(0, 100, 122, 0.9) 100%);
}

.trend-card__body {
  position: absolute;
  right: 0;
  bottom: 28rpx;
  left: 0;
  padding: 0 24rpx;
}

.trend-card__tags {
  display: flex;
  gap: 10rpx;
  margin-bottom: 16rpx;
}

.trend-card__tag {
  display: block;
  padding: 8rpx 14rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(24rpx);
  font-size: 16rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  text-transform: uppercase;
  color: #ffffff;
}

.trend-card__title {
  display: -webkit-box;
  overflow: hidden;
  color: #ffffff;
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 34rpx;
  font-weight: 800;
  line-height: 1.32;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
</style>
