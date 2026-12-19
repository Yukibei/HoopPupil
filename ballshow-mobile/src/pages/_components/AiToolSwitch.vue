<script setup lang="ts">
interface ToolItem {
  key: string
  label: string
}

withDefaults(defineProps<{
  items: ToolItem[]
  activeKey: string
  tone?: 'dark' | 'light'
}>(), {
  tone: 'dark'
})

defineEmits<{
  (event: 'select', key: string): void
}>()
</script>

<template>
  <view class="tool-switch" :class="{ 'tool-switch--light': tone === 'light' }">
    <view
      v-for="item in items"
      :key="item.key"
      class="tool-switch__item"
      :class="{ 'tool-switch__item--active': item.key === activeKey }"
      @tap="$emit('select', item.key)"
    >
      {{ item.label }}
    </view>
  </view>
</template>

<style scoped lang="scss">
.tool-switch {
  display: flex;
  align-items: stretch;
  padding: 8rpx;
  gap: 14rpx;
  border-radius: 22rpx;
  background: rgba(248, 250, 252, 0.08);
  border: 2rpx solid rgba(248, 250, 252, 0.1);
}

.tool-switch__item {
  position: relative;
  overflow: hidden;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 76rpx;
  padding: 0 8rpx;
  border-radius: 18rpx;
  text-align: center;
  font-size: 23rpx;
  font-weight: 700;
  line-height: 1.24;
  color: rgba(248, 250, 252, 0.84);
  letter-spacing: 0.6rpx;
  background: rgba(248, 250, 252, 0.06);
  border: 2rpx solid rgba(248, 250, 252, 0.04);
}

.tool-switch__item--active {
  color: #0f172a;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.96) 0%, rgba(219, 234, 254, 0.92) 100%);
  border-color: rgba(255, 255, 255, 0.2);
  box-shadow: 0 12rpx 24rpx rgba(8, 15, 28, 0.14);
}

.tool-switch__item--active::before {
  content: '';
  position: absolute;
  left: 18rpx;
  right: 18rpx;
  top: 0;
  height: 4rpx;
  border-radius: 999rpx;
  background: linear-gradient(90deg, #1d4ed8 0%, #0f766e 100%);
}

.tool-switch--light {
  background: rgba(226, 232, 240, 0.72);
  border-color: rgba(148, 163, 184, 0.16);
}

.tool-switch--light .tool-switch__item {
  color: #5b6b80;
  background: rgba(255, 255, 255, 0.72);
  border-color: rgba(148, 163, 184, 0.08);
}

.tool-switch--light .tool-switch__item--active {
  color: #0f172a;
  background: linear-gradient(135deg, #ffffff 0%, #dbeafe 100%);
  border-color: rgba(59, 130, 246, 0.14);
  box-shadow: 0 12rpx 24rpx rgba(37, 99, 235, 0.14);
}
</style>
