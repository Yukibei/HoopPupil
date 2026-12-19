<script setup lang="ts">
import { computed } from 'vue'
import { appBrandMark } from '../../../utils/brand'
import { resolveDisplayImageUrl } from '../../../utils/media/display'
import { isAppMediaFallbackUrl } from '../../../utils/media/fallback'
import { resolveRuntimePlatform } from '../../../utils/platform'

const props = withDefaults(
  defineProps<{
    src?: string
    variant?: 'hero' | 'square' | 'thumb'
    badge?: string
    eyebrow?: string
    title?: string
    subtitle?: string
  }>(),
  {
    variant: 'square',
    badge: '实时',
    eyebrow: '视觉卡片',
    title: '训练视觉',
    subtitle: '移动端占位内容'
  }
)

const isAppPlus = resolveRuntimePlatform() === 'app-plus'

const resolvedSrc = computed(() => resolveDisplayImageUrl(props.src))
const shouldRenderFallback = computed(() => isAppPlus && isAppMediaFallbackUrl(resolvedSrc.value))
</script>

<template>
  <view class="home-visual-frame" :class="`home-visual-frame--${variant}`">
    <view v-if="shouldRenderFallback" class="home-visual-frame__fallback">
      <view class="home-visual-frame__chrome">
        <text class="home-visual-frame__badge">{{ badge }}</text>
        <view class="home-visual-frame__dot" />
      </view>

      <view class="home-visual-frame__body">
        <text class="home-visual-frame__eyebrow">{{ eyebrow }}</text>
        <text class="home-visual-frame__title">{{ title }}</text>
        <text class="home-visual-frame__subtitle">{{ subtitle }}</text>
      </view>

      <view class="home-visual-frame__rails">
        <view class="home-visual-frame__rail home-visual-frame__rail--long" />
        <view class="home-visual-frame__rail home-visual-frame__rail--short" />
      </view>

      <image class="home-visual-frame__mark" :src="appBrandMark" mode="aspectFit" />
    </view>

    <image
      v-else
      class="home-visual-frame__image"
      :class="`home-visual-frame__image--${variant}`"
      :src="resolvedSrc"
      mode="aspectFill"
    />
  </view>
</template>

<style scoped lang="scss">
.home-visual-frame,
.home-visual-frame__fallback {
  width: 100%;
  height: 100%;
}

.home-visual-frame {
  position: relative;
  overflow: hidden;
}

.home-visual-frame__image {
  width: 100%;
  height: 100%;
}

.home-visual-frame__fallback {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 24rpx;
  border-radius: inherit;
  background:
    radial-gradient(circle at top right, rgba(122, 152, 255, 0.34), transparent 42%),
    linear-gradient(180deg, rgba(12, 34, 112, 0.96) 0%, rgba(33, 77, 214, 0.96) 100%);
}

.home-visual-frame__fallback::after {
  content: '';
  position: absolute;
  inset: 18rpx;
  border-radius: 28rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.14);
}

.home-visual-frame__chrome,
.home-visual-frame__body,
.home-visual-frame__rails {
  position: relative;
  z-index: 1;
}

.home-visual-frame__chrome {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.home-visual-frame__badge {
  padding: 10rpx 18rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.16);
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  color: #ffffff;
}

.home-visual-frame__dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: #9cc0ff;
  box-shadow: 0 0 20rpx rgba(156, 192, 255, 0.72);
}

.home-visual-frame__body {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.home-visual-frame__eyebrow,
.home-visual-frame__title,
.home-visual-frame__subtitle {
  display: block;
  color: #ffffff;
}

.home-visual-frame__eyebrow {
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 3rpx;
  text-transform: uppercase;
  opacity: 0.72;
}

.home-visual-frame__title {
  font-size: 34rpx;
  font-weight: 800;
  line-height: 1.16;
}

.home-visual-frame__subtitle {
  max-width: 320rpx;
  font-size: 20rpx;
  line-height: 1.5;
  opacity: 0.82;
}

.home-visual-frame__rails {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  width: 72%;
}

.home-visual-frame__rail {
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.18);
}

.home-visual-frame__rail--long {
  height: 14rpx;
}

.home-visual-frame__rail--short {
  width: 68%;
  height: 14rpx;
}

.home-visual-frame__mark {
  position: absolute;
  right: 18rpx;
  bottom: 18rpx;
  width: 136rpx;
  height: 136rpx;
  opacity: 0.22;
}

.home-visual-frame--thumb .home-visual-frame__fallback {
  padding: 14rpx;
}

.home-visual-frame--thumb .home-visual-frame__badge,
.home-visual-frame--thumb .home-visual-frame__eyebrow {
  font-size: 14rpx;
}

.home-visual-frame--thumb .home-visual-frame__title {
  font-size: 24rpx;
}

.home-visual-frame--thumb .home-visual-frame__subtitle {
  font-size: 16rpx;
}

.home-visual-frame--thumb .home-visual-frame__mark {
  width: 72rpx;
  height: 72rpx;
}
</style>
