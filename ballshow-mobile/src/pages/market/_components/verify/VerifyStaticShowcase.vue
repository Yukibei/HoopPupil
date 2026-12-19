<script setup lang="ts">
import { appBrandMark } from '../../../../utils/brand'
import { verifyProtocolItems, verifyRecentCases } from '../../verify.data'
import MarketIcon from '../MarketIcon.vue'

defineEmits<{
  (event: 'faq'): void
  (event: 'publish'): void
}>()
</script>

<template>
  <section class="verify-protocol">
    <text class="verify-protocol__eyebrow">鉴定依据</text>
    <text class="verify-protocol__title">鉴定清单</text>
    <view class="verify-protocol__list">
      <view v-for="item in verifyProtocolItems" :key="item.title" class="verify-protocol__item">
        <view class="verify-protocol__check">✓</view>
        <view class="verify-protocol__copy">
          <text class="verify-protocol__item-title">{{ item.title }}</text>
          <text class="verify-protocol__item-desc">{{ item.desc }}</text>
        </view>
      </view>
    </view>
  </section>

  <section class="verify-tech">
    <view class="verify-tech__hero">
      <view class="verify-tech__brand-shell">
        <image class="verify-tech__brand" :src="appBrandMark" mode="aspectFit" />
        <view class="verify-tech__stamp">
          <MarketIcon name="stamp" class="verify-tech__stamp-icon" />
        </view>
      </view>

      <view class="verify-tech__copy">
        <text class="verify-tech__eyebrow">智瞳引擎</text>
        <text class="verify-tech__title">我们的技术</text>
        <text class="verify-tech__desc">
          自研“智瞳”视觉引擎结合海量真假样本库，每单结果都经过 AI 初筛与人工复核，尽量把风险挡在成交前。
        </text>
      </view>
    </view>

    <view class="verify-tech__metrics">
      <view class="verify-tech__metric">
        <text class="verify-tech__metric-label">识别链路</text>
        <text class="verify-tech__metric-value">AI 初筛 + 人工复核</text>
      </view>
      <view class="verify-tech__metric">
        <text class="verify-tech__metric-label">输出内容</text>
        <text class="verify-tech__metric-value">鞋款命中 / 风险提示 / 参考点</text>
      </view>
    </view>

    <view class="verify-tech__tags">
      <text class="verify-tech__tag">AI Powered</text>
      <text class="verify-tech__tag">Expert Verified</text>
    </view>
  </section>

  <section class="verify-cases">
    <view class="verify-section__head">
      <view>
        <text class="verify-section__eyebrow">平台案例</text>
        <text class="verify-section__title">近期鉴定案例</text>
      </view>
    </view>

    <scroll-view class="verify-cases__scroll" scroll-x show-scrollbar="false">
      <view class="verify-cases__row">
        <view
          v-for="(item, index) in verifyRecentCases"
          :key="item.title"
          class="verify-case-card"
          :class="`verify-case-card--${index + 1}`"
        >
          <view class="verify-case-card__media">
            <view class="verify-case-card__image-shell">
              <image class="verify-case-card__image" :src="item.image" mode="aspectFit" />
            </view>
            <text class="verify-case-card__badge">{{ item.badge }}</text>
          </view>
          <text class="verify-case-card__title">{{ item.title }}</text>
          <text class="verify-case-card__code">{{ item.code }}</text>
        </view>
      </view>
    </scroll-view>
  </section>

  <section class="verify-links">
    <view class="verify-link-row" @tap="$emit('faq')">
      <text class="verify-link-row__title">常见问题</text>
      <text class="verify-link-row__arrow">›</text>
    </view>
    <view class="verify-link-row" @tap="$emit('publish')">
      <text class="verify-link-row__title">鉴定后去发布出售</text>
      <text class="verify-link-row__arrow">›</text>
    </view>
  </section>
</template>

<style scoped lang="scss">
@use '../../../_components/mobile-ios.scss' as ios;

.verify-section__head,
.verify-protocol__item,
.verify-protocol__copy,
.verify-tech__hero,
.verify-tech,
.verify-tech__copy,
.verify-tech__metrics,
.verify-tech__metric,
.verify-tech__tags,
.verify-link-row {
  display: flex;
}

.verify-protocol,
.verify-tech,
.verify-cases,
.verify-links {
  margin-top: 24rpx;
}

.verify-section__eyebrow,
.verify-section__title,
.verify-protocol__eyebrow,
.verify-protocol__title,
.verify-protocol__item-title,
.verify-protocol__item-desc,
.verify-tech__title,
.verify-tech__desc,
.verify-tech__eyebrow,
.verify-tech__tag,
.verify-tech__metric-label,
.verify-tech__metric-value,
.verify-case-card__badge,
.verify-case-card__title,
.verify-case-card__code,
.verify-link-row__title,
.verify-link-row__arrow {
  display: block;
}

.verify-section__head,
.verify-link-row {
  align-items: center;
  justify-content: space-between;
}

.verify-section__eyebrow,
.verify-protocol__eyebrow {
  font-family: var(--app-display-font, 'Space Grotesk', sans-serif);
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 5rpx;
  color: #3251c5;
}

.verify-section__title,
.verify-protocol__title,
.verify-tech__title {
  margin-top: 8rpx;
  font-family: var(--app-body-font, 'PingFang SC', sans-serif);
  font-size: 38rpx;
  font-weight: 900;
  color: #10223d;
}

.verify-protocol {
  position: relative;
  overflow: hidden;
  padding: 30rpx;
  border-radius: 40rpx;
  background: #0c0f10;
}

.verify-protocol::after {
  content: '';
  position: absolute;
  top: -60rpx;
  right: -60rpx;
  width: 180rpx;
  height: 180rpx;
  border-radius: 50%;
  background: rgba(50, 81, 197, 0.28);
  filter: blur(48rpx);
}

.verify-protocol__list { margin-top: 24rpx; }
.verify-protocol__item + .verify-protocol__item { margin-top: 18rpx; padding-top: 18rpx; border-top: 2rpx solid rgba(154, 160, 166, 0.16); }
.verify-protocol__check { width: 40rpx; height: 40rpx; margin-right: 16rpx; border-radius: 50%; background: rgba(132, 154, 255, 0.2); font-size: 22rpx; font-weight: 900; line-height: 40rpx; text-align: center; color: #cdd9ff; }
.verify-protocol__copy { flex: 1; min-width: 0; flex-direction: column; }
.verify-protocol__item-title { color: #ffffff; font-size: 24rpx; font-weight: 800; }
.verify-protocol__item-desc { margin-top: 6rpx; font-size: 22rpx; line-height: 1.6; color: rgba(229, 231, 235, 0.72); }

.verify-tech,
.verify-case-card__media {
  background: #ffffff;
  box-shadow: 0 20rpx 40rpx rgba(0, 47, 167, 0.06);
}

.verify-tech {
  flex-direction: column;
  padding: 34rpx 30rpx 30rpx;
  border-radius: 40rpx;
  border: 2rpx solid rgba(50, 81, 197, 0.08);
  background:
    radial-gradient(circle at 84% 14%, rgba(132, 154, 255, 0.16), transparent 26%),
    linear-gradient(180deg, #ffffff 0%, #f7f9ff 100%);
}

.verify-tech__hero {
  align-items: center;
  gap: 20rpx;
}

.verify-tech__brand-shell {
  display: flex;
  position: relative;
  align-items: center;
  justify-content: center;
  width: 112rpx;
  height: 112rpx;
  flex: none;
  overflow: visible;
  border-radius: 32rpx;
  background: linear-gradient(180deg, rgba(50, 81, 197, 0.08), rgba(121, 223, 255, 0.22));
  box-shadow: inset 0 0 0 2rpx rgba(50, 81, 197, 0.08);
}

.verify-tech__brand {
  width: 70rpx;
  height: 70rpx;
}

.verify-tech__stamp {
  display: flex;
  position: absolute;
  right: -8rpx;
  bottom: -8rpx;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #3251c5, #6f8cff);
  box-shadow: 0 12rpx 24rpx rgba(50, 81, 197, 0.24);
}

.verify-tech__stamp-icon {
  width: 24rpx;
  height: 24rpx;
  color: #ffffff;
}

.verify-tech__copy {
  flex: 1;
  min-width: 0;
  flex-direction: column;
}

.verify-tech__eyebrow {
  font-family: var(--app-display-font, 'Space Grotesk', sans-serif);
  font-size: 16rpx;
  font-weight: 800;
  letter-spacing: 4rpx;
  color: #3251c5;
}

.verify-tech__desc,
.verify-case-card__code {
  margin-top: 8rpx;
  font-size: 20rpx;
  line-height: 1.58;
  color: #595c5d;
}

.verify-tech__metrics {
  gap: 12rpx;
  margin-top: 20rpx;
}

.verify-tech__metric {
  flex: 1;
  min-width: 0;
  flex-direction: column;
  padding: 16rpx 18rpx;
  border-radius: 22rpx;
  background: rgba(255, 255, 255, 0.72);
  box-shadow: inset 0 0 0 2rpx rgba(50, 81, 197, 0.05);
}

.verify-tech__metric-label {
  font-size: 16rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  color: #7a879a;
}

.verify-tech__metric-value {
  margin-top: 8rpx;
  font-size: 20rpx;
  line-height: 1.5;
  font-weight: 800;
  color: #10223d;
}

.verify-tech__tags { flex-wrap: wrap; justify-content: center; gap: 10rpx; margin-top: 20rpx; }
.verify-tech__tag { padding: 10rpx 18rpx; border-radius: 999rpx; background: rgba(255, 255, 255, 0.8); font-size: 18rpx; font-weight: 800; color: #3251c5; box-shadow: 0 10rpx 22rpx rgba(0, 47, 167, 0.05); }

.verify-cases__scroll { margin-top: 18rpx; white-space: nowrap; }
.verify-cases__row { display: inline-flex; gap: 16rpx; padding-right: 24rpx; }
.verify-case-card { width: 286rpx; }
.verify-case-card__media {
  position: relative;
  aspect-ratio: 1 / 1;
  overflow: hidden;
  border-radius: 32rpx;
  background: linear-gradient(135deg, #edf2ff, #ffffff);
}

.verify-case-card__image-shell {
  display: flex;
  position: absolute;
  inset: 0;
  align-items: center;
  justify-content: center;
  padding: 18rpx;
}

.verify-case-card__image { width: 100%; height: 100%; }
.verify-case-card--1 .verify-case-card__media { background: linear-gradient(180deg, #090c10 0%, #181d24 100%); }
.verify-case-card--2 .verify-case-card__media { background: linear-gradient(180deg, #ecf2f8 0%, #dfe6ef 100%); }
.verify-case-card--3 .verify-case-card__media { background: linear-gradient(180deg, #eef5ff 0%, #f8fbff 100%); }
.verify-case-card__badge { position: absolute; top: 18rpx; right: 18rpx; padding: 8rpx 18rpx; border-radius: 999rpx; background: #00c853; font-size: 18rpx; font-weight: 900; color: #ffffff; }
.verify-case-card__title { margin-top: 14rpx; font-size: 22rpx; line-height: 1.45; font-weight: 800; color: #10223d; }

.verify-links {
  padding-top: 8rpx;
  border-top: 2rpx solid rgba(218, 221, 223, 0.9);
}

.verify-link-row {
  padding: 24rpx 0;
  @include ios.press-feedback();
}

.verify-link-row + .verify-link-row { border-top: 2rpx solid rgba(218, 221, 223, 0.72); }
.verify-link-row__title { font-size: 24rpx; font-weight: 800; color: #10223d; }
.verify-link-row__arrow { font-size: 34rpx; color: #7a879a; }
</style>
