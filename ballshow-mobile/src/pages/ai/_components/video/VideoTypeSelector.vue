<script setup lang="ts">
interface VideoTypeOption {
  value: string
  label: string
  description: string
}

defineProps<{
  modelValue: string
  options: VideoTypeOption[]
}>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
}>()

const selectMode = (value: string) => {
  emit('update:modelValue', value)
}
</script>

<template>
  <view class="mode-list">
    <view
      v-for="item in options"
      :key="item.value"
      class="mode-card"
      :class="{ 'mode-card--active': modelValue === item.value }"
      @tap="selectMode(item.value)"
    >
      <text class="mode-card__title">{{ item.label }}</text>
      <text class="mode-card__desc">{{ item.description }}</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
.mode-list {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  margin-top: 16rpx;
}

.mode-card {
  padding: 28rpx;
  border-radius: 24rpx;
  background: #ffffff;
  box-shadow: 0 10rpx 24rpx rgba(15, 23, 42, 0.06);
}

.mode-card--active {
  background: #eff6ff;
  border: 2rpx solid #bfdbfe;
}

.mode-card__title,
.mode-card__desc {
  display: block;
}

.mode-card__title {
  font-size: 32rpx;
  font-weight: 700;
  color: #0f172a;
}

.mode-card__desc {
  margin-top: 12rpx;
  font-size: 24rpx;
  line-height: 1.7;
  color: #475569;
}
</style>
