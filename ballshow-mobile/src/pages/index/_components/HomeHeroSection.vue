<script setup lang="ts">
import type { HomeHeroCopy, HomeHeroMetric } from '../content'
import HomeVisualFrame from './HomeVisualFrame.vue'
import { resolveRuntimePlatform } from '../../../utils/platform'

const isAppPlus = resolveRuntimePlatform() === 'app-plus'

defineProps<{
  copy: HomeHeroCopy
  metrics: HomeHeroMetric[]
  imageUrl?: string
}>()

defineEmits<{
  primary: []
}>()
</script>

<template>
  <view class="hero-section">
    <HomeVisualFrame
      class="hero-section__visual"
      variant="hero"
      :src="imageUrl"
      badge="训练与识别"
      eyebrow="主视觉"
      title="移动训练中枢"
      subtitle="把训练、识别和互动压成一次高优先级行动"
    />

    <view class="hero-section__shade" />

    <view class="hero-section__content" :class="{ 'hero-section__content--app': isAppPlus }">
      <view class="hero-section__headline">
        <text class="hero-section__eyebrow">{{ copy.eyebrow }}</text>
        <text v-for="line in copy.titleLines" :key="line" class="hero-section__title">{{ line }}</text>
      </view>

      <text class="hero-section__description">{{ copy.description }}</text>

      <view class="hero-section__metrics">
        <view v-for="item in metrics" :key="item.label" class="hero-section__metric">
          <text class="hero-section__metric-label">{{ item.label }}</text>
          <text class="hero-section__metric-value">{{ item.value }}</text>
        </view>
      </view>

      <view class="hero-section__actions">
        <view class="hero-section__button" @tap="$emit('primary')">
          <text class="hero-section__button-text">{{ copy.primaryActionLabel }}</text>
        </view>

        <view class="hero-section__meta-pill">
          <text class="hero-section__meta-dot" />
          <text class="hero-section__meta-label">{{ copy.metaLabel }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.hero-section,
.hero-section__content,
.hero-section__headline,
.hero-section__actions {
  display: flex;
  flex-direction: column;
}

.hero-section {
  position: relative;
  min-height: 1120rpx;
  border-radius: 0 0 16rpx 16rpx;
  overflow: hidden;
  box-shadow: none;
}

.hero-section__visual,
.hero-section__shade {
  position: absolute;
  inset: 0;
}

.hero-section__shade {
  background: linear-gradient(180deg, rgba(6, 10, 20, 0.1) 0%, transparent 24%, rgba(245, 246, 247, 0.96) 100%);
}

.hero-section__content {
  position: relative;
  z-index: 2;
  min-height: 1120rpx;
  justify-content: flex-end;
  padding: 220rpx var(--app-page-edge-x, 40rpx) 78rpx;
}

.hero-section__content--app {
  padding-top: 172rpx;
}

.hero-section__headline {
  gap: 0;
}

.hero-section__eyebrow,
.hero-section__title,
.hero-section__description,
.hero-section__metric-label,
.hero-section__metric-value,
.hero-section__button-text,
.hero-section__meta-label {
  display: block;
}

.hero-section__eyebrow {
  margin-bottom: 12rpx;
  font-size: 20rpx;
  font-weight: 800;
  letter-spacing: 0;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.9);
  text-shadow: 0 8rpx 18rpx rgba(0, 0, 0, 0.28);
}

.hero-section__title {
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 88rpx;
  font-weight: 900;
  line-height: 1.08;
  letter-spacing: 0;
  color: #ffffff;
  text-transform: uppercase;
  text-shadow: 0 12rpx 32rpx rgba(0, 0, 0, 0.34);
}

.hero-section__title + .hero-section__title {
  margin-top: 10rpx;
}

.hero-section__description {
  max-width: 560rpx;
  margin-top: 30rpx;
  font-size: 26rpx;
  line-height: 1.58;
  color: rgba(255, 255, 255, 0.88);
}

.hero-section__metrics {
  display: flex;
  gap: 16rpx;
  margin-top: 28rpx;
}

.hero-section__metric {
  min-width: 0;
  padding: 14rpx 18rpx 16rpx;
  border-radius: 12rpx;
  background: rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(14rpx);
}

.hero-section__metric-label {
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 0;
  color: rgba(255, 255, 255, 0.72);
}

.hero-section__metric-value {
  margin-top: 6rpx;
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 34rpx;
  font-weight: 800;
  color: #ffffff;
}

.hero-section__actions {
  gap: 18rpx;
  margin-top: 34rpx;
}

.hero-section__button {
  @include ios.press-feedback();

  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 108rpx;
  border-radius: 12rpx;
  background: linear-gradient(135deg, #3251c5 0%, #4c73ff 100%);
  box-shadow: 0 24rpx 36rpx rgba(50, 81, 197, 0.3);
}

.hero-section__button-text {
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 34rpx;
  font-weight: 900;
  letter-spacing: 0;
  color: #ffffff;
  text-transform: uppercase;
}

.hero-section__meta-pill {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  min-height: 86rpx;
  border-radius: 12rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(18rpx);
}

.hero-section__meta-dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 999rpx;
  background: #ffffff;
  box-shadow: 0 0 18rpx rgba(255, 255, 255, 0.64);
}

.hero-section__meta-label {
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 0;
  color: #ffffff;
  text-transform: uppercase;
}
</style>
