<script setup lang="ts">
import { computed } from 'vue'
import { appBrandLogo, appBrandNameEn } from '../../utils/brand'

type PlaceholderVariant = 'hero' | 'module' | 'thumb' | 'map'

const props = withDefaults(
  defineProps<{
    variant?: PlaceholderVariant
    title?: string
    subtitle?: string
  }>(),
  {
    variant: 'module',
    title: 'HOOP PUPIL',
    subtitle: 'App visual placeholder'
  }
)

const badgeText = computed(() => {
  if (props.variant === 'hero') {
    return 'LIVE'
  }

  if (props.variant === 'map') {
    return 'MAP'
  }

  if (props.variant === 'thumb') {
    return 'HP'
  }

  return 'AI'
})

const compactTitle = computed(() => (props.variant === 'thumb' ? 'HP' : props.title))
</script>

<template>
  <view class="app-media-placeholder" :class="`app-media-placeholder--${props.variant}`">
    <view class="app-media-placeholder__head">
      <view class="app-media-placeholder__badge">
        <text>{{ badgeText }}</text>
      </view>
      <view class="app-media-placeholder__ball">
        <view class="app-media-placeholder__ball-line app-media-placeholder__ball-line--vertical" />
        <view class="app-media-placeholder__ball-line app-media-placeholder__ball-line--horizontal" />
      </view>
    </view>

    <view class="app-media-placeholder__body">
      <image class="app-media-placeholder__logo" :src="appBrandLogo" mode="aspectFit" />

      <view class="app-media-placeholder__copy">
        <text class="app-media-placeholder__title">{{ compactTitle }}</text>
        <text class="app-media-placeholder__subtitle">
          {{ props.variant === 'thumb' ? appBrandNameEn : props.subtitle }}
        </text>
      </view>
    </view>

    <view class="app-media-placeholder__court-line app-media-placeholder__court-line--top" />
    <view class="app-media-placeholder__court-line app-media-placeholder__court-line--bottom" />
  </view>
</template>

<style scoped lang="scss">
.app-media-placeholder {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 100%;
  height: 100%;
  overflow: hidden;
  box-sizing: border-box;
  padding: 18rpx;
  border-radius: inherit;
  background:
    radial-gradient(circle at 18% 20%, rgba(125, 211, 252, 0.34), transparent 28%),
    linear-gradient(145deg, #0f3db8 0%, #2154dc 56%, #0f172a 100%);
}

.app-media-placeholder--thumb {
  padding: 12rpx;
  background:
    radial-gradient(circle at 18% 20%, rgba(125, 211, 252, 0.28), transparent 26%),
    linear-gradient(145deg, #1d4ed8 0%, #1e40af 100%);
}

.app-media-placeholder__head,
.app-media-placeholder__body,
.app-media-placeholder__badge,
.app-media-placeholder__ball {
  display: flex;
  align-items: center;
}

.app-media-placeholder__head {
  justify-content: space-between;
  gap: 12rpx;
}

.app-media-placeholder__body {
  flex: 1;
  gap: 16rpx;
  min-height: 0;
}

.app-media-placeholder__badge {
  justify-content: center;
  min-width: 56rpx;
  height: 36rpx;
  padding: 0 12rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.16);
}

.app-media-placeholder__badge text {
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
  color: #eff6ff;
}

.app-media-placeholder--thumb .app-media-placeholder__badge {
  min-width: 46rpx;
  height: 28rpx;
  padding: 0 10rpx;
}

.app-media-placeholder--thumb .app-media-placeholder__badge text {
  font-size: 14rpx;
}

.app-media-placeholder__logo {
  flex: none;
  width: 72rpx;
  height: 72rpx;
}

.app-media-placeholder--thumb .app-media-placeholder__logo {
  width: 42rpx;
  height: 42rpx;
}

.app-media-placeholder__copy {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6rpx;
  min-width: 0;
}

.app-media-placeholder__title,
.app-media-placeholder__subtitle {
  display: block;
}

.app-media-placeholder__title {
  font-size: 24rpx;
  font-weight: 800;
  line-height: 1.2;
  color: #eff6ff;
  word-break: break-word;
}

.app-media-placeholder--hero .app-media-placeholder__title {
  font-size: 26rpx;
}

.app-media-placeholder--thumb .app-media-placeholder__title {
  font-size: 16rpx;
}

.app-media-placeholder__subtitle {
  font-size: 16rpx;
  line-height: 1.4;
  color: rgba(219, 234, 254, 0.88);
  word-break: break-word;
}

.app-media-placeholder--thumb .app-media-placeholder__subtitle {
  font-size: 12rpx;
}

.app-media-placeholder__ball {
  width: 68rpx;
  height: 68rpx;
  justify-content: center;
  border: 6rpx solid #fb923c;
  border-radius: 999rpx;
  box-sizing: border-box;
  box-shadow: inset 0 0 0 3rpx rgba(15, 23, 42, 0.2);
  background: rgba(255, 255, 255, 0.08);
}

.app-media-placeholder--thumb .app-media-placeholder__ball {
  width: 42rpx;
  height: 42rpx;
  border-width: 4rpx;
}

.app-media-placeholder__ball-line,
.app-media-placeholder__court-line {
  position: absolute;
  pointer-events: none;
}

.app-media-placeholder__ball-line--vertical {
  left: 50%;
  width: 4rpx;
  height: 100%;
  transform: translateX(-50%);
  background: rgba(15, 23, 42, 0.58);
}

.app-media-placeholder__ball-line--horizontal {
  top: 50%;
  left: 0;
  width: 100%;
  height: 4rpx;
  transform: translateY(-50%);
  background: rgba(15, 23, 42, 0.58);
}

.app-media-placeholder__court-line {
  left: 18rpx;
  right: 18rpx;
  height: 4rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.18);
}

.app-media-placeholder__court-line--top {
  top: 66rpx;
}

.app-media-placeholder__court-line--bottom {
  bottom: 18rpx;
}

.app-media-placeholder--thumb .app-media-placeholder__court-line {
  left: 12rpx;
  right: 12rpx;
  height: 2rpx;
}

.app-media-placeholder--thumb .app-media-placeholder__court-line--top {
  top: 48rpx;
}

.app-media-placeholder--thumb .app-media-placeholder__court-line--bottom {
  bottom: 12rpx;
}
</style>
