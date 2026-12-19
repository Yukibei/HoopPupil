<script setup lang="ts">
withDefaults(defineProps<{
  count?: number
}>(), {
  count: 3
})
</script>

<template>
  <view v-for="index in count" :key="index" class="skeleton-card">
    <view class="skeleton-card__row skeleton-card__row--title" />
    <view class="skeleton-card__row skeleton-card__row--meta" />
    <view class="skeleton-card__row" />
    <view class="skeleton-card__row skeleton-card__row--short" />
  </view>
</template>

<style scoped lang="scss">
.skeleton-card { margin-bottom: 18rpx; padding: 24rpx; border-radius: 24rpx; border: 2rpx solid rgba(15, 23, 42, 0.06); background: rgba(255, 255, 255, 0.9); box-shadow: 0 8rpx 24rpx rgba(15, 23, 42, 0.04); }
.skeleton-card__row { height: 22rpx; margin-top: 16rpx; border-radius: 999rpx; background: linear-gradient(90deg, #eceff3 25%, #f8f9fb 50%, #eceff3 75%); background-size: 400% 100%; animation: skeleton-loading 1.4s ease-in-out infinite; }
.skeleton-card__row--title { width: 44%; height: 28rpx; margin-top: 0; }
.skeleton-card__row--meta { width: 32%; }
.skeleton-card__row--short { width: 68%; }
@keyframes skeleton-loading {
  0% { background-position: 100% 50%; }
  100% { background-position: 0 50%; }
}
</style>
