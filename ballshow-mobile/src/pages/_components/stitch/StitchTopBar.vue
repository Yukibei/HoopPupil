<script setup lang="ts">
import AppMaskIcon from '../../../components/icon/AppMaskIcon.vue'
import { appBrandLogo, appBrandName } from '../../../utils/brand'

const props = withDefaults(defineProps<{
  variant?: 'brand' | 'back'
  title?: string
  compact?: boolean
  backUrl?: string
}>(), {
  variant: 'brand',
  title: '',
  compact: false,
  backUrl: ''
})

const backIconSrc = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M15 18l-6-6 6-6" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')}`
const TAB_BAR_ROUTES = new Set([
  '/pages/index/index',
  '/pages/ai/index/index',
  '/pages/message/index',
  '/pages/community/center/index',
  '/pages/mine/index'
])

const openFallbackPage = (url: string) => {
  if (TAB_BAR_ROUTES.has(url)) {
    uni.switchTab({ url })
    return
  }

  uni.redirectTo({
    url,
    fail: () => uni.reLaunch({ url })
  })
}

const handleBack = () => {
  if (props.variant !== 'back') {
    return
  }

  const fallbackUrl = props.backUrl || '/pages/index/index'
  uni.navigateBack({
    delta: 1,
    fail: () => openFallbackPage(fallbackUrl)
  })
}
</script>

<template>
  <view class="stitch-topbar" :class="{ 'stitch-topbar--compact': compact }">
    <template v-if="variant === 'brand'">
      <view class="stitch-topbar__brand">
        <view class="stitch-topbar__logo-shell">
          <image class="stitch-topbar__logo" :src="appBrandLogo" mode="aspectFit" />
        </view>
        <text class="stitch-topbar__brand-text">{{ appBrandName }}</text>
      </view>

      <view class="stitch-topbar__actions">
        <slot name="right">
          <view class="stitch-topbar__ghost-pill">LIVE</view>
          <view class="stitch-topbar__ghost-dot" />
        </slot>
      </view>
    </template>

    <template v-else>
      <view class="stitch-topbar__back" @tap="handleBack">
        <AppMaskIcon class="stitch-topbar__back-icon" :src="backIconSrc" />
      </view>
      <text class="stitch-topbar__title">{{ title }}</text>
      <view class="stitch-topbar__spacer">
        <slot name="right" />
      </view>
    </template>
  </view>
</template>

<style scoped lang="scss">
.stitch-topbar,
.stitch-topbar__brand,
.stitch-topbar__actions,
.stitch-topbar__brand-text,
.stitch-topbar__title,
.stitch-topbar__ghost-pill {
  display: flex;
  align-items: center;
}

.stitch-topbar {
  justify-content: space-between;
  gap: 24rpx;
  min-height: 104rpx;
  padding: 0 calc(6rpx + var(--app-safe-topbar-right-offset)) 0 6rpx;
}

.stitch-topbar--compact {
  min-height: 96rpx;
}

.stitch-topbar__brand {
  gap: 18rpx;
  min-width: 0;
}

.stitch-topbar__logo-shell,
.stitch-topbar__back {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76rpx;
  height: 76rpx;
  border-radius: 26rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.48);
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 18rpx 34rpx rgba(15, 23, 42, 0.06);
  transition: background 160ms ease, transform 160ms ease;
}

.stitch-topbar__back:active {
  transform: scale(0.97);
  background: rgba(239, 244, 255, 0.96);
}

.stitch-topbar__logo {
  width: 46rpx;
  height: 46rpx;
}

.stitch-topbar__brand-text,
.stitch-topbar__title {
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 34rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
  color: #0846ed;
}

.stitch-topbar__actions,
.stitch-topbar__spacer {
  justify-content: flex-end;
  min-width: 152rpx;
  gap: 16rpx;
}

.stitch-topbar__ghost-pill {
  height: 56rpx;
  padding: 0 22rpx;
  border-radius: 999rpx;
  background: rgba(8, 70, 237, 0.06);
  font-size: 22rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  color: rgba(8, 70, 237, 0.72);
}

.stitch-topbar__ghost-dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  background: rgba(8, 70, 237, 0.22);
}

.stitch-topbar__back {
  flex-shrink: 0;
}

.stitch-topbar__back-icon {
  width: 40rpx;
  height: 40rpx;
  color: #0846ed;
}

.stitch-topbar__title {
  flex: 1;
  justify-content: center;
  color: #10223d;
}
</style>
