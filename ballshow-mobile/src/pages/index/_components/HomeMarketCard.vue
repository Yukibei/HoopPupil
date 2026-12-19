<script setup lang="ts">
import type { HomeMarketCardCopy } from '../content'
import { withLocalAssetVersion } from '../../../utils/media/localAsset'

const marketCardBackground = withLocalAssetVersion('https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/img/market-shoe.png')

defineProps<{
  copy: HomeMarketCardCopy
}>()

defineEmits<{
  open: []
  openSecondary: []
}>()
</script>

<template>
  <view class="market-card">
    <view class="market-card__panel" @tap="$emit('open')">
      <image class="market-card__bg" :src="marketCardBackground" mode="aspectFill" />
      <view class="market-card__copy">
        <text class="market-card__eyebrow">{{ copy.eyebrow }}</text>
        <view class="market-card__headline">
          <text class="market-card__badge">{{ copy.badge }}</text>
          <text class="market-card__title">{{ copy.title }}</text>
        </view>
        <text class="market-card__desc">{{ copy.description }}</text>

        <view class="market-card__pills">
          <text v-for="pill in copy.pills" :key="pill" class="market-card__pill">{{ pill }}</text>
        </view>

        <view class="market-card__actions">
          <view class="market-card__action market-card__action--primary">
            <text class="market-card__action-text">{{ copy.actionLabel }}</text>
          </view>
          <view class="market-card__action market-card__action--ghost" @tap.stop="$emit('openSecondary')">
            <text class="market-card__action-text market-card__action-text--ghost">{{ copy.secondaryLabel }}</text>
          </view>
        </view>
      </view>

      <view class="market-card__visual">
        <view class="market-card__frame">
          <text class="market-card__frame-label">{{ copy.statLabel }}</text>
          <text class="market-card__frame-value">{{ copy.statValue }}</text>
          <text class="market-card__frame-tail">球鞋买卖</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.market-card,
.market-card__panel,
.market-card__copy,
.market-card__headline,
.market-card__pills,
.market-card__actions,
.market-card__visual,
.market-card__frame {
  display: flex;
}

.market-card {
  width: 100%;
}

.market-card__panel {
  @include ios.press-feedback();

  position: relative;
  align-items: stretch;
  justify-content: space-between;
  gap: 20rpx;
  overflow: hidden;
  width: 100%;
  min-height: 258rpx;
  padding: 34rpx;
  border-radius: 16rpx;
  background: linear-gradient(135deg, #0f1727 0%, #10223d 48%, #1b3b7a 100%);
  box-shadow: 0 28rpx 56rpx rgba(0, 47, 167, 0.18);

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, rgba(8, 15, 30, 0.88) 0%, rgba(16, 34, 61, 0.76) 34%, rgba(27, 59, 122, 0.42) 66%, rgba(27, 59, 122, 0.12) 100%);
    z-index: 1;
  }
}

.market-card__bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.market-card__copy,
.market-card__headline {
  flex-direction: column;
}

.market-card__copy {
  position: relative;
  z-index: 2;
  flex: 1;
  min-width: 0;
}

.market-card__eyebrow,
.market-card__badge,
.market-card__title,
.market-card__desc,
.market-card__pill,
.market-card__action-text,
.market-card__frame-label,
.market-card__frame-value,
.market-card__frame-tail {
  display: block;
}

.market-card__eyebrow {
  font-size: 16rpx;
  font-weight: 800;
  letter-spacing: 4rpx;
  color: rgba(255, 255, 255, 0.56);
}

.market-card__headline {
  gap: 10rpx;
  margin-top: 16rpx;
}

.market-card__badge {
  width: fit-content;
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
  background: rgba(121, 223, 255, 0.18);
  font-size: 18rpx;
  font-weight: 800;
  color: #a7f0ff;
}

.market-card__title {
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 52rpx;
  font-weight: 900;
  line-height: 0.96;
  letter-spacing: -2rpx;
  color: #ffffff;
}

.market-card__desc {
  max-width: 408rpx;
  margin-top: 14rpx;
  font-size: 22rpx;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.72);
}

.market-card__pills {
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 20rpx;
}

.market-card__pill {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.1);
  border: 2rpx solid rgba(255, 255, 255, 0.08);
  font-size: 18rpx;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.84);
}

.market-card__actions {
  gap: 14rpx;
  margin-top: 26rpx;
}

.market-card__action {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 74rpx;
  padding: 0 24rpx;
  border-radius: 999rpx;
}

.market-card__action--primary {
  background: #ffffff;
}

.market-card__action--ghost {
  background: rgba(255, 255, 255, 0.08);
  border: 2rpx solid rgba(255, 255, 255, 0.1);
}

.market-card__action-text {
  font-size: 22rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: #12357b;
}

.market-card__action-text--ghost {
  color: #ffffff;
}

.market-card__visual {
  position: relative;
  z-index: 2;
  align-items: flex-end;
  flex: none;
  width: 190rpx;
}

.market-card__frame {
  position: relative;
  z-index: 2;
  flex-direction: column;
  justify-content: flex-end;
  align-self: flex-end;
  gap: 8rpx;
  width: 100%;
  padding: 22rpx 22rpx 18rpx;
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.08);
  border: 2rpx solid rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(12rpx);
  -webkit-backdrop-filter: blur(12rpx);
}

.market-card__frame-label {
  font-size: 16rpx;
  font-weight: 700;
  letter-spacing: 3rpx;
  color: rgba(255, 255, 255, 0.56);
}

.market-card__frame-value {
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 44rpx;
  font-weight: 900;
  line-height: 1;
  color: #ffffff;
}

.market-card__frame-tail {
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 3rpx;
  color: #79dfff;
}
</style>
