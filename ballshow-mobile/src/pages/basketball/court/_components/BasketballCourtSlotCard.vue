<script setup lang="ts">
import type { BasketballCourtSlotView } from '../court-types.js'

defineProps<{
  slot: BasketballCourtSlotView
  active?: boolean
}>()

defineEmits<{
  (event: 'select', slotId: string): void
}>()
</script>

<template>
  <view class="slot-card" :class="{ 'slot-card--active': active }" @tap="$emit('select', slot.slotId)">
    <view class="slot-card__head">
      <text class="slot-card__title">{{ slot.startTime }}-{{ slot.endTime }}</text>
      <text class="slot-card__badge" :class="{ 'slot-card__badge--active': active }">
        {{ active ? '已选中' : slot.statusLabel }}
      </text>
    </view>
    <text class="slot-card__text">费用 ￥{{ slot.price }} / {{ slot.durationHours }} 小时</text>
    <text class="slot-card__text">{{ slot.remainingText }}</text>
  </view>
</template>

<style scoped lang="scss">
.slot-card {
  margin-top: 16rpx;
  padding: 24rpx;
  border-radius: 22rpx;
  border: 2rpx solid rgba(148, 163, 184, 0.12);
  background: #ffffff;
  box-shadow: 0 10rpx 24rpx rgba(15, 23, 42, 0.06);
}

.slot-card--active {
  border-color: rgba(29, 78, 216, 0.2);
  background: linear-gradient(180deg, #ffffff 0%, #eff6ff 100%);
}

.slot-card__head {
  display: flex;
  justify-content: space-between;
  gap: 16rpx;
  align-items: center;
}

.slot-card__title,
.slot-card__text {
  display: block;
}

.slot-card__title {
  font-size: 30rpx;
  font-weight: 700;
  color: #0f172a;
}

.slot-card__badge {
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
  background: #eff6ff;
  font-size: 22rpx;
  color: #1d4ed8;
}

.slot-card__badge--active {
  background: #1d4ed8;
  color: #ffffff;
}

.slot-card__text {
  margin-top: 12rpx;
  font-size: 24rpx;
  line-height: 1.7;
  color: #475569;
}
</style>
