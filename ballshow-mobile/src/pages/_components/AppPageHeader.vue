<script setup lang="ts">
import AppFloatingLayer from '../../components/app-floating/AppFloatingLayer.vue'
import { appBrandLogo, appBrandName } from '../../utils/brand'
import { resolveRuntimePlatform } from '../../utils/platform'
import {
  resolveMpTopBarOffsetVars,
  resolveMpTopBarRightVars
} from '../../utils/topbar'

const props = withDefaults(defineProps<{
  subtitle: string
  backUrl?: string
  enableBrandBack?: boolean
}>(), {
  backUrl: '/pages/index/index',
  enableBrandBack: true
})

const runtimePlatform = resolveRuntimePlatform()
const isMpWeixin = runtimePlatform === 'mp-weixin'
const isAppPlus = runtimePlatform === 'app-plus'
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
    fail: () => {
      uni.reLaunch({ url })
    }
  })
}

const handleBrandTap = () => {
  if (!props.enableBrandBack) {
    return
  }

  uni.navigateBack({
    delta: 1,
    fail: () => openFallbackPage(props.backUrl)
  })
}

const headerStyle = {
  ...resolveMpTopBarOffsetVars({
    baseTopRpx: 24,
    contentHeightRpx: 76
  }),
  ...resolveMpTopBarRightVars({
    baseRightRpx: isMpWeixin ? 28 : 38
  })
}
</script>

<template>
  <view class="app-page-header-host">
    <view
      class="app-page-header"
      :class="{
        'app-page-header--mp': isMpWeixin,
        'app-page-header--app': isAppPlus
      }"
      :style="headerStyle"
    >
      <view class="app-page-header__brand" :hover-class="props.enableBrandBack ? 'app-page-header__brand--active' : ''" @tap="handleBrandTap">
        <view class="app-page-header__logo-shell">
          <image class="app-page-header__logo" :src="appBrandLogo" mode="aspectFit" />
        </view>

        <view class="app-page-header__copy">
          <text class="app-page-header__name">{{ appBrandName }}</text>
          <text class="app-page-header__subtitle">{{ subtitle }}</text>
        </view>
      </view>

      <view class="app-page-header__right">
        <slot />
      </view>
    </view>

    <AppFloatingLayer />
  </view>
</template>

<style scoped lang="scss">
@use './mobile-ios.scss' as ios;

.app-page-header,
.app-page-header__brand,
.app-page-header__right {
  display: flex;
  align-items: center;
}

.app-page-header {
  position: fixed;
  top: var(--app-page-safe-top-space, var(--app-safe-top-space, 0px));
  left: 0;
  right: 0;
  z-index: 50;
  justify-content: space-between;
  gap: 20rpx;
  padding:
    14rpx
    calc(var(--app-page-edge-x, 38rpx) + var(--app-safe-topbar-right-offset))
    16rpx
    var(--app-page-edge-x, 38rpx);
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.98) 0%,
    rgba(255, 255, 255, 0.94) 72%,
    rgba(255, 255, 255, 0.86) 100%
  );
  backdrop-filter: blur(24rpx);
  -webkit-backdrop-filter: blur(24rpx);
  box-shadow: 0 12rpx 28rpx rgba(15, 23, 42, 0.05);

  &::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: 100%;
    height: var(--app-page-safe-top-space, var(--app-safe-top-space, 0px));
    background: rgba(255, 255, 255, 0.98);
    pointer-events: none;
  }
}

.app-page-header--app {
  position: sticky;
  top: 0;
  left: auto;
  right: auto;
  width: 100%;
  padding-top: calc(8rpx + var(--app-page-safe-top-space, var(--app-safe-top-space, 0px)));
  padding-right: calc(var(--app-page-edge-x, 38rpx) - 10rpx + var(--app-safe-topbar-right-offset));
  padding-left: calc(var(--app-page-edge-x, 38rpx) - 6rpx);

  &::before {
    display: block;
    background: rgba(255, 255, 255, 0.98);
  }
}

.app-page-header--app .app-page-header__brand {
  transform: translate(-4rpx, -8rpx);
}

.app-page-header--app .app-page-header__right {
  transform: translate(-14rpx, -18rpx);
}

.app-page-header__brand {
  @include ios.press-feedback;

  min-width: 0;
  gap: 16rpx;
}

.app-page-header__brand--active {
  transform: scale(0.985);
}

.app-page-header__logo-shell {
  width: 76rpx;
  height: 76rpx;
  border-radius: 999rpx;
  border: 4rpx solid rgba(50, 81, 197, 0.9);
  background: rgba(255, 255, 255, 0.76);
  box-shadow: 0 10rpx 24rpx rgba(15, 23, 42, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.app-page-header__logo {
  width: 54rpx;
  height: 54rpx;
}

.app-page-header__copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 4rpx;
}

.app-page-header__name {
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 34rpx;
  font-weight: 900;
  letter-spacing: 0;
  color: #2344b9;
}

.app-page-header__subtitle {
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 4rpx;
  color: #3251c5;
}

.app-page-header__right {
  gap: 14rpx;
  flex: none;
}
</style>
