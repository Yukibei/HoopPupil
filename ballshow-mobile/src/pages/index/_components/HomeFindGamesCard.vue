<script setup lang="ts">
import type { HomeFindGamesCardCopy } from '../content'
import HomeVisualFrame from './HomeVisualFrame.vue'

defineProps<{
  copy: HomeFindGamesCardCopy
}>()

defineEmits<{
  open: []
}>()
</script>

<template>
  <view class="find-games-card" @tap="$emit('open')">
    <HomeVisualFrame
      class="find-games-card__visual"
      variant="square"
      :src="copy.imageUrl"
      :badge="copy.badge"
      eyebrow="球场雷达"
      title="附近约球"
      subtitle="附近可约场馆、活动和约球入口"
    />

    <view class="find-games-card__shade" />

    <view class="find-games-card__content">
      <text class="find-games-card__badge">{{ copy.badge }}</text>

      <view class="find-games-card__foot">
        <text class="find-games-card__title">{{ copy.title }}</text>
        <view class="find-games-card__button">
          <text class="find-games-card__button-icon" aria-hidden="true">→</text>
          <text class="find-games-card__button-text">{{ copy.actionLabel }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.find-games-card,
.find-games-card__content,
.find-games-card__foot {
  display: flex;
  flex-direction: column;
}

.find-games-card {
  @include ios.press-feedback();

  position: relative;
  min-height: 520rpx;
  overflow: hidden;
  border-radius: 16rpx;
  box-shadow: 0 24rpx 48rpx rgba(0, 47, 167, 0.16);
}

.find-games-card__visual,
.find-games-card__shade {
  position: absolute;
  inset: 0;
}

.find-games-card__shade {
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.08) 0%, rgba(0, 0, 0, 0.72) 100%);
}

.find-games-card__content {
  position: relative;
  z-index: 2;
  flex: 1;
  justify-content: space-between;
  padding: 34rpx;
}

.find-games-card__badge,
.find-games-card__title,
.find-games-card__button-icon,
.find-games-card__button-text {
  display: block;
}

.find-games-card__badge {
  width: fit-content;
  padding: 12rpx 18rpx;
  border-radius: 8rpx;
  background: #79dfff;
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 0;
  color: #004e60;
}

.find-games-card__foot {
  gap: 24rpx;
}

.find-games-card__title {
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 56rpx;
  font-weight: 900;
  line-height: 0.98;
  letter-spacing: 0;
  color: #ffffff;
}

.find-games-card__button {
  display: flex;
  align-items: center;
  gap: 12rpx;
  width: fit-content;
  padding: 18rpx 26rpx;
  border-radius: 12rpx;
  background: rgba(255, 255, 255, 0.96);
}

.find-games-card__button-icon {
  font-size: 22rpx;
  font-weight: 900;
  color: #3251c5;
}

.find-games-card__button-text {
  font-size: 22rpx;
  font-weight: 900;
  letter-spacing: 0;
  color: #00217c;
}
</style>
