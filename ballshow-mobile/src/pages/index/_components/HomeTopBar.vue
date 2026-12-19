<script setup lang="ts">
import { appBrandLogo, appBrandName } from '../../../utils/brand'
import {
  resolveMpTopBarOffsetVars,
  resolveMpTopBarRightVars
} from '../../../utils/topbar'
import { resolveRuntimePlatform } from '../../../utils/platform'
import HomeGlyphIcon from './HomeGlyphIcon.vue'

defineEmits<{
  notify: []
}>()

const props = withDefaults(defineProps<{
  wordmark?: string
}>(), {
  wordmark: appBrandName
})

const runtimePlatform = resolveRuntimePlatform()
const isMpWeixin = runtimePlatform === 'mp-weixin'
const isAppPlus = runtimePlatform === 'app-plus'

const topBarStyle = {
  ...resolveMpTopBarOffsetVars({
    baseTopRpx: 24,
    contentHeightRpx: 72
  }),
  ...resolveMpTopBarRightVars({
    baseRightRpx: isMpWeixin ? 34 : 40
  })
}
</script>

<template>
  <view class="home-topbar" :class="{ 'home-topbar--mp': isMpWeixin, 'home-topbar--app': isAppPlus }" :style="topBarStyle">
    <view class="home-topbar__brand" :class="{ 'home-topbar__brand--app': isAppPlus }">
      <view class="home-topbar__avatar">
        <image class="home-topbar__logo" :src="appBrandLogo" mode="aspectFit" />
      </view>
      <text class="home-topbar__wordmark">{{ props.wordmark }}</text>
    </view>

    <view class="home-topbar__action" :class="{ 'home-topbar__action--mp': isMpWeixin, 'home-topbar__action--app': isAppPlus }" @tap="$emit('notify')">
      <slot name="right">
        <HomeGlyphIcon class="home-topbar__icon" :class="{ 'home-topbar__icon--mp': isMpWeixin }" name="bell" />
      </slot>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.home-topbar,
.home-topbar__brand {
  display: flex;
  align-items: center;
}

.home-topbar {
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  z-index: 60;
  justify-content: space-between;
  padding:
    calc(14rpx + var(--app-page-safe-top-space, var(--app-safe-top-space, 0px)))
    calc(var(--app-page-edge-x, 40rpx) + var(--app-safe-topbar-right-offset))
    18rpx
    var(--app-page-edge-x, 40rpx);
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.99) 0%,
    rgba(255, 255, 255, 0.95) 74%,
    rgba(255, 255, 255, 0.88) 100%
  );
  backdrop-filter: blur(24rpx);
  -webkit-backdrop-filter: blur(24rpx);
  box-shadow: none;
}

.home-topbar--app {
  padding-top: calc(8rpx + var(--app-page-safe-top-space, var(--app-safe-top-space, 0px)));
  padding-right: calc(var(--app-page-edge-x, 40rpx) - 10rpx + var(--app-safe-topbar-right-offset));
  padding-left: calc(var(--app-page-edge-x, 40rpx) - 6rpx);
}

.home-topbar__brand {
  gap: 20rpx;
}

.home-topbar__brand--app {
  transform: translate(-4rpx, -8rpx);
}

.home-topbar__avatar,
.home-topbar__action {
  display: flex;
  align-items: center;
  justify-content: center;
}

.home-topbar__avatar {
  width: 76rpx;
  height: 76rpx;
  border-radius: 999rpx;
  border: 4rpx solid rgba(50, 81, 197, 0.9);
  background: rgba(255, 255, 255, 0.76);
  box-shadow: 0 10rpx 24rpx rgba(15, 23, 42, 0.08);
  flex: none;
}

.home-topbar__logo {
  width: 50rpx;
  height: 50rpx;
}

.home-topbar__wordmark {
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 34rpx;
  font-weight: 900;
  letter-spacing: 0;
  color: #2344b9;
}

.home-topbar__action {
  @include ios.press-feedback();

  width: 84rpx;
  height: 84rpx;
  border-radius: 999rpx;
  border: 2rpx solid rgba(220, 229, 241, 0.92);
  background: rgba(255, 255, 255, 0.92);
  color: #2958f4;
  box-shadow: 0 16rpx 32rpx rgba(15, 23, 42, 0.06);
  flex: none;
}

.home-topbar__action--app {
  transform: translate(-14rpx, -18rpx);
}

.home-topbar__icon {
  width: 40rpx;
  height: 40rpx;
}

.home-topbar__action--mp {
  color: #3251c5;
}

.home-topbar__icon--mp {
  width: 44rpx;
  height: 44rpx;
}
</style>
