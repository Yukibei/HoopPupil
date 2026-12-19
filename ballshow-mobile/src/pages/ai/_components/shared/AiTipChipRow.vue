<script setup lang="ts">
defineProps<{
  items: string[]
}>()
</script>

<template>
  <view class="tip-chip-row">
    <text v-for="(item, index) in items" :key="`${item}-${index}`" class="tip-chip-row__item">
      {{ item }}
    </text>
  </view>
</template>

<style scoped lang="scss">
.tip-chip-row {
  display: flex;
  gap: 14rpx;
  flex-wrap: wrap;
}

.tip-chip-row__item {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: #dbeafe;
  font-size: 22rpx;
  font-weight: 700;
  color: #1d4ed8;
}
</style>
