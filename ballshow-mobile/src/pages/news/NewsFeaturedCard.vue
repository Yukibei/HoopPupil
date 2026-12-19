<script setup lang="ts">
/**
 * NewsFeaturedCard — Featured Story Hero 全幅卡
 *
 * stitch 设计中的 Kinetic Hero Card，4:5 比例大图 + 渐变叠层 + 标题/来源/时间
 */
import { computed, ref, watch } from 'vue'

const props = defineProps<{
  coverImg: string
  fallbackImg?: string
  badge: string
  title: string
  source: string
  time: string
}>()

defineEmits<{
  tap: []
}>()

const imageLoadFailed = ref(false)

watch(
  () => props.coverImg,
  () => {
    imageLoadFailed.value = false
  }
)

const displayImage = computed(() => {
  if (!imageLoadFailed.value) {
    return props.coverImg
  }

  return props.fallbackImg || props.coverImg
})
</script>

<template>
  <view class="news-featured" @tap="$emit('tap')">
    <image
      v-if="displayImage"
      class="news-featured__image"
      :src="displayImage"
      mode="aspectFill"
      @error="imageLoadFailed = true"
    />
    <view v-else class="news-featured__image news-featured__image--empty" />
    <view class="news-featured__overlay" />
    <view class="news-featured__content">
      <view class="news-featured__badge">
        <text class="news-featured__badge-text">{{ badge }}</text>
      </view>
      <text class="news-featured__title">{{ title }}</text>
      <view class="news-featured__meta">
        <text class="news-featured__meta-source">{{ source }}</text>
        <view class="news-featured__meta-dot" />
        <text class="news-featured__meta-time">{{ time }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../_components/mobile-ios.scss' as ios;

.news-featured {
  position: relative;
  overflow: hidden;
  border-radius: 40rpx;
  aspect-ratio: 5 / 6;
  box-shadow: 0 40rpx 80rpx rgba(0, 0, 0, 0.12);
  margin-bottom: 32rpx;
  @include ios.press-feedback();
}

.news-featured__image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transition: transform 700ms ease;
}

.news-featured:active .news-featured__image {
  transform: scale(1.03);
}

.news-featured__image--empty {
  background: linear-gradient(135deg, #3251c5 0%, #6c88ff 50%, #79dfff 100%);
}

.news-featured__overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    rgba(50, 81, 197, 0.9) 0%,
    rgba(50, 81, 197, 0.2) 50%,
    transparent 100%
  );
  pointer-events: none;
}

.news-featured__content {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 46rpx;
}

.news-featured__badge {
  margin-bottom: 24rpx;
}

.news-featured__badge-text {
  display: inline-block;
  padding: 10rpx 24rpx;
  border-radius: 999rpx;
  background: var(--page-error, #b41340);
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 4rpx;
  text-transform: uppercase;
  color: #ffffff;
}

.news-featured__title {
  display: block;
  font-family: var(--app-display-font, 'Space Grotesk', 'PingFang SC', sans-serif);
  font-size: 48rpx;
  font-weight: 800;
  line-height: 1.24;
  color: #ffffff;
  text-shadow: 0 8rpx 20rpx rgba(50, 81, 197, 0.2);
  margin-bottom: 24rpx;
}

.news-featured__meta {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.news-featured__meta-source,
.news-featured__meta-time {
  font-size: 20rpx;
  font-weight: 600;
  letter-spacing: 3rpx;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.8);
}

.news-featured__meta-dot {
  width: 6rpx;
  height: 6rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.4);
}
</style>
