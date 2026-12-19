<script setup lang="ts">
withDefaults(defineProps<{
  eyebrow: string
  title: string
  description: string
  chips: string[]
  tone?: 'primary' | 'secondary' | 'tertiary'
}>(), {
  tone: 'primary'
})

defineEmits<{
  (event: 'select'): void
}>()
</script>

<template>
  <view
    class="analytics-card"
    :class="`analytics-card--${tone}`"
    @tap="$emit('select')"
  >
    <view class="analytics-card__body">
      <text class="analytics-card__eyebrow">{{ eyebrow }}</text>
      <text class="analytics-card__title">{{ title }}</text>
      <text class="analytics-card__desc">{{ description }}</text>
      <view class="analytics-card__chips">
        <text
          v-for="chip in chips"
          :key="chip"
          class="analytics-card__chip"
        >
          {{ chip }}
        </text>
      </view>
    </view>
    <text class="analytics-card__arrow">查看</text>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.analytics-card {
  --analytics-card-background: var(--surface-card-tint, rgba(52, 120, 246, 0.08));
  --analytics-border: var(--shell-pill-border, rgba(52, 120, 246, 0.12));
  --analytics-accent-background: rgba(52, 120, 246, 0.08);
  --analytics-accent-border: rgba(52, 120, 246, 0.12);
  --analytics-accent-color: #3478f6;

  @include ios.surface-card(var(--analytics-card-background), 28rpx, var(--analytics-border));
  @include ios.press-feedback();

  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  margin-bottom: 14rpx;
  padding: 24rpx;
  background: var(--analytics-card-background);
}

.analytics-card--secondary {
  --analytics-card-background: var(--surface-card-strong, rgba(255, 255, 255, 0.94));
  --analytics-border: rgba(15, 23, 42, 0.08);
  --analytics-accent-background: rgba(15, 23, 42, 0.04);
  --analytics-accent-border: rgba(15, 23, 42, 0.08);
  --analytics-accent-color: #475569;
}

.analytics-card--tertiary {
  --analytics-card-background: var(--surface-card-soft, rgba(248, 250, 252, 0.84));
  --analytics-border: rgba(15, 23, 42, 0.08);
  --analytics-accent-background: rgba(52, 120, 246, 0.06);
  --analytics-accent-border: rgba(52, 120, 246, 0.1);
  --analytics-accent-color: #3478f6;
}

.analytics-card__body {
  flex: 1;
  min-width: 0;
}

.analytics-card__eyebrow,
.analytics-card__title,
.analytics-card__desc,
.analytics-card__arrow {
  display: block;
}

.analytics-card__eyebrow {
  @include ios.pill(var(--analytics-accent-background), var(--analytics-accent-color), var(--analytics-accent-border));

  text-transform: uppercase;
}

.analytics-card__title {
  @include ios.heading(31rpx);

  margin-top: 14rpx;
}

.analytics-card__desc {
  @include ios.body();

  margin-top: 12rpx;
}

.analytics-card__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 16rpx;
}

.analytics-card__chip {
  @include ios.pill(rgba(15, 23, 42, 0.04), var(--shell-text-muted, #6b7280), rgba(15, 23, 42, 0.06));
}

.analytics-card__arrow {
  flex-shrink: 0;
  padding: 10rpx 18rpx;
  border-radius: 999rpx;
  background: var(--analytics-accent-background);
  border: 2rpx solid var(--analytics-accent-border);
  font-size: 22rpx;
  font-weight: 600;
  color: var(--analytics-accent-color);
}

@media (prefers-color-scheme: dark) {
  .analytics-card__chip {
    border-color: rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.06);
  }
}
</style>
