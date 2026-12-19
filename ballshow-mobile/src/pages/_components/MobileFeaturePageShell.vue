<script setup lang="ts">
import StitchTopBar from './stitch/StitchTopBar.vue'
import AppFloatingLayer from '../../components/app-floating/AppFloatingLayer.vue'
import { resolveMpTopBarOffsetVars } from '../../utils/topbar'

withDefaults(defineProps<{
  eyebrow?: string
  title: string
  description: string
  tone?: 'default' | 'hub' | 'workbench'
  showBrandBar?: boolean
}>(), {
  eyebrow: 'AI Center',
  tone: 'default',
  showBrandBar: false
})

const featurePageStyle = resolveMpTopBarOffsetVars({
  baseTopRpx: 12,
  contentHeightRpx: 96
})
</script>

<template>
  <view
    class="feature-page"
    :style="featurePageStyle"
    :class="{
      'feature-page--hub': tone === 'hub',
      'feature-page--workbench': tone === 'workbench'
    }"
  >
    <StitchTopBar v-if="showBrandBar" class="feature-page__topbar" variant="brand" compact>
      <template v-if="$slots.topbarRight" #right>
        <slot name="topbarRight" />
      </template>
    </StitchTopBar>

    <view class="feature-page__hero">
      <text v-if="eyebrow" class="feature-page__eyebrow">{{ eyebrow }}</text>
      <text class="feature-page__title" :class="{ 'feature-page__title--flush': !eyebrow }">{{ title }}</text>
      <text class="feature-page__desc">{{ description }}</text>
      <view v-if="$slots.heroFooter" class="feature-page__hero-footer">
        <slot name="heroFooter" />
      </view>
    </view>

    <slot />
    <AppFloatingLayer />
  </view>
</template>

<style scoped lang="scss">
@use './mobile-ios.scss' as ios;

.feature-page {
  --page-background: var(--page-shell-background, linear-gradient(180deg, #f8fafd 0%, #f1f5f9 100%));
  --hero-background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(241, 245, 249, 0.94));
  --hero-shadow: 0 20rpx 48rpx rgba(44, 47, 50, 0.05);
  --hero-border: rgba(15, 23, 42, 0.06);
  --hero-footer-border: rgba(15, 23, 42, 0.06);
  --surface-card: var(--app-card, rgba(255, 255, 255, 0.92));
  --surface-card-strong: var(--app-card-strong, #ffffff);
  --surface-card-border: var(--app-line, rgba(66, 96, 142, 0.12));
  --surface-card-shadow: var(--app-shadow-soft, 0 12rpx 32rpx rgba(70, 114, 188, 0.08));
  --surface-card-tint: rgba(8, 70, 237, 0.05);
  --surface-card-tint-strong: rgba(8, 70, 237, 0.08);
  --shell-text-strong: var(--app-ink, #10223d);
  --shell-text-body: var(--app-body, #52657f);
  --shell-text-muted: var(--app-muted, #7a879a);
  --shell-accent: var(--app-blue, #0846ed);
  --shell-accent-strong: var(--app-blue-strong, #003cd3);
  --shell-pill-background: rgba(8, 70, 237, 0.08);
  --shell-pill-border: rgba(8, 70, 237, 0.12);
  --radius-card: 32rpx;
  --radius-pill: 999rpx;

  min-height: 100vh;
  position: relative;
  isolation: isolate;
  padding: calc(12rpx + var(--app-safe-top-space, 0px)) 28rpx calc(104rpx + env(safe-area-inset-bottom));
  background: var(--page-background);
  font-family: var(--app-body-font, 'PingFang SC', sans-serif);
}

.feature-page::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(circle at top right, rgba(133, 154, 255, 0.16), transparent 26%),
    radial-gradient(circle at top left, rgba(121, 223, 255, 0.14), transparent 22%),
    radial-gradient(circle at 2px 2px, rgba(8, 70, 237, 0.05) 1px, transparent 0);
  background-size: auto, auto, 36rpx 36rpx;
  z-index: -1;
}

.feature-page--hub {
  --surface-card-tint: rgba(8, 70, 237, 0.06);
  --surface-card-tint-strong: rgba(8, 70, 237, 0.1);
}

.feature-page--workbench {
  --surface-card-tint: rgba(8, 70, 237, 0.04);
  --surface-card-tint-strong: rgba(8, 70, 237, 0.08);
}

.feature-page__topbar {
  margin-bottom: 16rpx;
}

.feature-page__hero {
  position: relative;
  margin-bottom: 20rpx;
  padding: 32rpx 28rpx 30rpx;
  border-radius: 40rpx;
  border: 2rpx solid var(--hero-border);
  background: var(--hero-background);
  box-shadow: var(--hero-shadow);
  overflow: hidden;
}

.feature-page__hero::after {
  content: '';
  position: absolute;
  right: -26rpx;
  top: 28rpx;
  width: 220rpx;
  height: 220rpx;
  border-radius: 36rpx;
  border: 2rpx solid rgba(8, 70, 237, 0.06);
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.34), rgba(255, 255, 255, 0)),
    linear-gradient(180deg, rgba(133, 154, 255, 0.18), rgba(121, 223, 255, 0.04));
  transform: rotate(12deg);
  opacity: 0.9;
}

.feature-page__hero::before {
  content: '';
  position: absolute;
  right: 24rpx;
  top: 24rpx;
  width: 16rpx;
  height: 16rpx;
  border-radius: 999rpx;
  background: rgba(8, 70, 237, 0.12);
}

.feature-page__eyebrow,
.feature-page__title,
.feature-page__desc {
  position: relative;
  display: block;
  color: var(--shell-text-strong);
  z-index: 1;
}

.feature-page__eyebrow {
  @include ios.pill();
}

.feature-page__title {
  margin-top: 20rpx;
  max-width: 80%;
  font-size: 44rpx;
  font-weight: 800;
  line-height: 1.22;
}

.feature-page__title--flush {
  margin-top: 0;
}

.feature-page__desc {
  margin-top: 16rpx;
  max-width: 82%;
  font-size: 24rpx;
  line-height: 1.68;
  color: var(--shell-text-body);
}

.feature-page__hero-footer {
  position: relative;
  margin-top: 24rpx;
  padding-top: 18rpx;
  border-top: 2rpx solid var(--hero-footer-border);
  z-index: 1;
}
</style>
