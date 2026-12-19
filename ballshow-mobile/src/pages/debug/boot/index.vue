<script setup lang="ts">
import { onLoad, onReady, onShow } from '@dcloudio/uni-app'
import { markServiceBootStage } from '../../../utils/app/bootProbe'

const openLegacyHome = () => {
  markServiceBootStage('Debug Boot 点击进入旧首页')
  uni.reLaunch({
    url: '/pages/index/index'
  })
}

onLoad(() => {
  markServiceBootStage('Debug Boot onLoad')
})

onReady(() => {
  markServiceBootStage('Debug Boot onReady')
})

onShow(() => {
  markServiceBootStage('Debug Boot onShow')
})
</script>

<template>
  <view class="debug-boot-page">
    <view class="debug-boot-card">
      <text class="debug-boot-eyebrow">BOOT ENTRY</text>
      <text class="debug-boot-title">全新启动诊断页</text>
      <text class="debug-boot-desc">
        如果你能看到这一页，说明 app-plus 容器、首个页面实例化和基础渲染都正常，问题就集中在旧入口页链路。
      </text>

      <view class="debug-boot-status">
        <text class="debug-boot-status-label">当前入口</text>
        <text class="debug-boot-status-value">pages/debug/boot/index</text>
      </view>

      <button class="debug-boot-button" @click="openLegacyHome">进入旧首页</button>
    </view>
  </view>
</template>

<style scoped lang="scss">
.debug-boot-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48rpx;
  background:
    radial-gradient(circle at top right, rgba(12, 116, 255, 0.22), transparent 30%),
    linear-gradient(180deg, #f7fbff 0%, #edf3ff 100%);
}

.debug-boot-card {
  width: 100%;
  padding: 52rpx 40rpx;
  border-radius: 36rpx;
  background: rgba(255, 255, 255, 0.96);
  border: 2rpx solid rgba(12, 116, 255, 0.12);
  box-shadow: 0 24rpx 64rpx rgba(12, 116, 255, 0.1);
}

.debug-boot-eyebrow,
.debug-boot-title,
.debug-boot-desc,
.debug-boot-status-label,
.debug-boot-status-value {
  display: block;
}

.debug-boot-eyebrow {
  font-size: 20rpx;
  font-weight: 800;
  letter-spacing: 4rpx;
  color: #2563eb;
}

.debug-boot-title {
  margin-top: 20rpx;
  font-size: 56rpx;
  line-height: 1.08;
  font-weight: 900;
  color: #0f172a;
}

.debug-boot-desc {
  margin-top: 24rpx;
  font-size: 28rpx;
  line-height: 1.72;
  color: #516075;
}

.debug-boot-status {
  margin-top: 32rpx;
  padding: 24rpx 28rpx;
  border-radius: 28rpx;
  background: rgba(37, 99, 235, 0.06);
}

.debug-boot-status-label {
  font-size: 22rpx;
  font-weight: 700;
  color: #64748b;
}

.debug-boot-status-value {
  margin-top: 12rpx;
  font-size: 30rpx;
  line-height: 1.5;
  font-weight: 900;
  color: #1d4ed8;
}

.debug-boot-button {
  margin-top: 32rpx;
  height: 92rpx;
  line-height: 92rpx;
  border: none;
  border-radius: 999rpx;
  background: linear-gradient(135deg, #2563eb 0%, #4f8cff 100%);
  color: #ffffff;
  font-size: 28rpx;
  font-weight: 800;
  box-shadow: 0 18rpx 36rpx rgba(37, 99, 235, 0.22);
}

.debug-boot-button::after {
  border: none;
}
</style>
