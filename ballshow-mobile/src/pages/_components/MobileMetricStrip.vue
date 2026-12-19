<script setup lang="ts">
interface MetricItem {
  label: string
  value: string
  hint?: string
}

withDefaults(defineProps<{
  items: MetricItem[]
  inverse?: boolean
}>(), {
  inverse: false
})
</script>

<template>
  <view class="metric-strip" :class="{ 'metric-strip--inverse': inverse }">
    <view v-for="item in items" :key="`${item.label}-${item.value}`" class="metric-strip__item">
      <text class="metric-strip__value">{{ item.value }}</text>
      <text class="metric-strip__label">{{ item.label }}</text>
      <text v-if="item.hint" class="metric-strip__hint">{{ item.hint }}</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use './mobile-ios.scss' as ios;

.metric-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14rpx;
}

.metric-strip__item {
  position: relative;
  min-height: 152rpx;
  padding: 22rpx 20rpx 20rpx;
  border-radius: 26rpx;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.34), rgba(255, 255, 255, 0.2));
  border: 2rpx solid rgba(255, 255, 255, 0.4);
  box-shadow:
    inset 0 2rpx 0 rgba(255, 255, 255, 0.24),
    0 14rpx 32rpx rgba(15, 23, 42, 0.08);
  backdrop-filter: blur(22rpx);
  -webkit-backdrop-filter: blur(22rpx);
  overflow: hidden;
}

.metric-strip__item::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at top right, rgba(52, 120, 246, 0.18), transparent 34%),
    linear-gradient(135deg, rgba(255, 255, 255, 0.08), transparent 55%);
  pointer-events: none;
}

.metric-strip__item::after {
  content: '';
  position: absolute;
  left: 20rpx;
  right: 20rpx;
  top: 18rpx;
  height: 2rpx;
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.55), rgba(255, 255, 255, 0));
  opacity: 0.9;
}

.metric-strip__value,
.metric-strip__label,
.metric-strip__hint {
  display: block;
  position: relative;
  z-index: 1;
}

.metric-strip__value {
  font-size: 36rpx;
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.5rpx;
  color: var(--shell-text-strong, #111827);
  word-break: break-word;
}

.metric-strip__label {
  margin-top: 14rpx;
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  text-transform: uppercase;
  color: var(--shell-text-body, #516074);
}

.metric-strip__hint {
  margin-top: 10rpx;
  font-size: 18rpx;
  line-height: 1.45;
  color: var(--shell-text-muted, #6b7280);
}

.metric-strip--inverse .metric-strip__item {
  background: linear-gradient(180deg, rgba(52, 120, 246, 0.12), rgba(52, 120, 246, 0.06));
  border-color: rgba(52, 120, 246, 0.16);
  box-shadow: inset 0 2rpx 0 rgba(255, 255, 255, 0.12), 0 10rpx 24rpx rgba(52, 120, 246, 0.08);
}

.metric-strip--inverse .metric-strip__value,
.metric-strip--inverse .metric-strip__label,
.metric-strip--inverse .metric-strip__hint {
  color: inherit;
}
</style>
