<script setup lang="ts">
import BasketballAnalyticsEntryCard from '../BasketballAnalyticsEntryCard.vue'

interface BasketballHubFeatureEntry {
  route: string
  eyebrow: string
  title: string
  description: string
  chips: string[]
  tone?: 'primary' | 'secondary' | 'tertiary'
}

defineProps<{
  eyebrow: string
  title: string
  description: string
  accent: string
  entries: BasketballHubFeatureEntry[]
}>()

defineEmits<{
  (event: 'select', route: string): void
}>()
</script>

<template>
  <view class="feature-group">
    <view class="feature-group__head">
      <view class="feature-group__titles">
        <text class="feature-group__eyebrow">{{ eyebrow }}</text>
        <text class="feature-group__title">{{ title }}</text>
        <text class="feature-group__desc">{{ description }}</text>
      </view>
      <text class="feature-group__accent">{{ accent }}</text>
    </view>

    <BasketballAnalyticsEntryCard
      v-for="item in entries"
      :key="item.route"
      :eyebrow="item.eyebrow"
      :title="item.title"
      :description="item.description"
      :chips="item.chips"
      :tone="item.tone"
      @select="$emit('select', item.route)"
    />
  </view>
</template>

<style scoped lang="scss">
.feature-group {
  margin-bottom: 18rpx;
  padding: 28rpx;
  border-radius: 32rpx;
  background:
    radial-gradient(circle at top right, rgba(133, 154, 255, 0.12), transparent 24%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(241, 245, 249, 0.94));
  border: 2rpx solid rgba(15, 23, 42, 0.06);
  box-shadow: 0 18rpx 40rpx rgba(44, 47, 50, 0.04);
}

.feature-group__head {
  display: flex;
  justify-content: space-between;
  gap: 18rpx;
  margin-bottom: 18rpx;
}

.feature-group__eyebrow,
.feature-group__title,
.feature-group__desc {
  display: block;
}

.feature-group__eyebrow {
  width: fit-content;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(8, 70, 237, 0.08);
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  text-transform: uppercase;
  color: #0846ed;
}

.feature-group__title {
  margin-top: 12rpx;
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 34rpx;
  font-weight: 800;
  color: #0f172a;
}

.feature-group__desc {
  margin-top: 12rpx;
  font-size: 24rpx;
  line-height: 1.7;
  color: #475569;
}

.feature-group__accent {
  flex-shrink: 0;
  align-self: flex-start;
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
  background: rgba(8, 70, 237, 0.06);
  font-size: 22rpx;
  font-weight: 700;
  color: #0846ed;
}
</style>
