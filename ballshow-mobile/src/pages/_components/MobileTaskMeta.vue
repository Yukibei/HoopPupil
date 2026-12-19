<script setup lang="ts">
defineProps<{
  badge: string
  line: string
}>()
</script>

<template>
  <view class="task-meta">
    <text class="task-meta__badge">{{ badge }}</text>
    <text class="task-meta__line">{{ line }}</text>
    <slot />
  </view>
</template>

<style scoped lang="scss">
.task-meta {
  display: flex;
  gap: 16rpx;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 16rpx;
}

.task-meta__badge {
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
  background: #dbeafe;
  font-size: 22rpx;
  font-weight: 700;
  color: #1d4ed8;
}

.task-meta__line {
  font-size: 24rpx;
  line-height: 1.7;
  color: #475569;
}
</style>
