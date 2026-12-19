<script setup lang="ts">
const frameOptions = [
  { value: 15, label: '15 帧', meta: '高精度' },
  { value: 30, label: '30 帧', meta: '标准' },
  { value: 60, label: '60 帧', meta: '快速' }
]

defineProps<{
  activeValue: number
}>()

defineEmits<{
  (event: 'select', value: number): void
}>()
</script>

<template>
  <view class="frame-list">
    <view
      v-for="item in frameOptions"
      :key="item.value"
      class="frame-card"
      :class="{ 'frame-card--active': activeValue === item.value }"
      @tap="$emit('select', item.value)"
    >
      <text class="frame-card__title">{{ item.label }}</text>
      <text class="frame-card__desc">{{ item.meta }}</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
.frame-list {
  display: flex;
  gap: 10rpx;
  flex-wrap: wrap;
}

.frame-card {
  flex: 1;
  min-width: 0;
  padding: 16rpx 14rpx;
  border-radius: 18rpx;
  background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
  border: 2rpx solid rgba(148, 163, 184, 0.08);
  text-align: center;
  box-shadow: 0 6rpx 16rpx rgba(148, 163, 184, 0.05);
}

.frame-card--active {
  border-color: rgba(125, 211, 252, 0.7);
  background: linear-gradient(180deg, #ffffff 0%, #eef7ff 100%);
  box-shadow: 0 10rpx 22rpx rgba(125, 211, 252, 0.12);
}

.frame-card__title,
.frame-card__desc {
  display: block;
}

.frame-card__title {
  font-size: 24rpx;
  font-weight: 700;
  line-height: 1.25;
  color: #0f172a;
}

.frame-card__desc {
  margin-top: 6rpx;
  font-size: 18rpx;
  line-height: 1.4;
  color: #64748b;
}
</style>
