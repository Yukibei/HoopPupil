<script setup lang="ts">
import { computed } from 'vue'
import {
  authBrandLogo,
  authBrandName,
  authBrandNameEn,
  authHeroCopy,
  type AuthViewMode
} from '../content'

const props = defineProps<{
  mode: AuthViewMode
}>()

const heroContent = computed(() => authHeroCopy[props.mode])
</script>

<template>
  <view class="auth-hero">
    <view class="auth-hero__frame">
      <view class="auth-hero__badge">{{ mode === 'login' ? '欢迎回来' : '加入我们' }}</view>

      <view class="auth-hero__logo-shell">
        <image class="auth-hero__logo" :src="authBrandLogo" mode="aspectFit" />
      </view>

      <text class="auth-hero__brand">{{ authBrandName }}</text>
      <text class="auth-hero__brand-en">{{ authBrandNameEn }}</text>
      <text class="auth-hero__desc">{{ heroContent.description }}</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
.auth-hero {
  display: flex;
  justify-content: center;
  width: 100%;
  padding-top: 8rpx;
}

.auth-hero__frame {
  position: relative;
  width: 100%;
  max-width: 690rpx;
  margin: 0 auto;
  overflow: hidden;
  padding: 30rpx 28rpx 74rpx;
  border-radius: 40rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.5);
  background:
    radial-gradient(circle at top right, rgba(133, 154, 255, 0.18), transparent 28%),
    radial-gradient(circle at top left, rgba(121, 223, 255, 0.14), transparent 22%),
    radial-gradient(circle at 2px 2px, rgba(8, 70, 237, 0.04) 1px, transparent 0),
    linear-gradient(180deg, rgba(248, 250, 253, 0.98), rgba(241, 245, 249, 0.94));
  background-size: auto, auto, 38rpx 38rpx, auto;
  box-shadow: 0 22rpx 48rpx rgba(44, 47, 50, 0.05);
  text-align: center;
}

.auth-hero__frame::before,
.auth-hero__frame::after {
  content: '';
  position: absolute;
  pointer-events: none;
}

.auth-hero__frame::before {
  inset: auto -18% -46% 28%;
  height: 360rpx;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(133, 154, 255, 0.24) 0%, rgba(133, 154, 255, 0) 72%);
}

.auth-hero__frame::after {
  right: -18rpx;
  top: 40rpx;
  width: 220rpx;
  height: 220rpx;
  border-radius: 34rpx;
  border: 2rpx solid rgba(8, 70, 237, 0.06);
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.32), rgba(255, 255, 255, 0)),
    linear-gradient(180deg, rgba(133, 154, 255, 0.14), rgba(121, 223, 255, 0.04));
  transform: rotate(12deg);
}

.auth-hero__badge,
.auth-hero__logo-shell,
.auth-hero__brand,
.auth-hero__brand-en,
.auth-hero__desc {
  position: relative;
  z-index: 1;
  display: block;
}

.auth-hero__badge {
  width: fit-content;
  margin: 0 auto;
  padding: 10rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(8, 70, 237, 0.08);
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  color: rgba(8, 70, 237, 0.78);
}

.auth-hero__logo-shell {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 102rpx;
  height: 102rpx;
  margin: 24rpx auto 0;
  border-radius: 30rpx;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 16rpx 34rpx rgba(44, 47, 50, 0.06);
}

.auth-hero__logo {
  width: 68rpx;
  height: 68rpx;
}

.auth-hero__brand {
  margin-top: 22rpx;
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 46rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
  color: #0846ed;
}

.auth-hero__brand-en {
  margin-top: 8rpx;
  font-size: 21rpx;
  font-weight: 600;
  letter-spacing: 3rpx;
  color: rgba(39, 71, 119, 0.56);
}

.auth-hero__desc {
  max-width: 520rpx;
  margin: 18rpx auto 0;
  font-size: 23rpx;
  line-height: 1.68;
  color: #52657f;
}
</style>
