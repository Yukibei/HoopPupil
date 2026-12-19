<script setup lang="ts">
import type { NormalizedClipEvent } from '../../../../utils/ai'

defineProps<{
  events: NormalizedClipEvent[]
}>()

defineEmits<{
  (event: 'seek', item: NormalizedClipEvent): void
}>()
</script>

<template>
  <view class="event-list">
    <view class="event-list__head">
      <text class="event-list__title">得分事件</text>
      <text class="event-list__meta">点击事件可跳转对应时间点</text>
    </view>
    <view v-for="event in events" :key="event.key" class="event-card" @tap="$emit('seek', event)">
      <view class="event-card__top">
        <view class="event-card__time-wrap">
          <text class="event-card__time">{{ event.timeText }}</text>
          <text class="event-card__trigger">{{ event.trigger }}</text>
        </view>
        <text class="event-card__badge" :class="`event-card__badge--${event.level}`">{{ event.levelLabel }}</text>
      </view>
      <text class="event-card__desc">{{ event.playerLabel }} / 置信度 {{ event.confidenceText }}</text>
      <text class="event-card__desc">{{ event.isHighlight ? '已进入集锦片段' : '作为候选事件保留' }}</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
.event-list {
  margin-top: 18rpx;
}

.event-list__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16rpx;
}

.event-list__title,
.event-card__time {
  display: block;
  font-size: 30rpx;
  font-weight: 700;
  color: #0f172a;
}

.event-list__meta,
.event-card__trigger,
.event-card__desc {
  display: block;
  font-size: 22rpx;
  line-height: 1.7;
  color: #52657f;
}

.event-card {
  margin-top: 18rpx;
  padding: 28rpx;
  border-radius: 28rpx;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(244, 248, 255, 0.96));
  border: 2rpx solid rgba(15, 23, 42, 0.06);
  box-shadow: 0 14rpx 30rpx rgba(15, 23, 42, 0.05);
}

.event-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
}

.event-card__time-wrap {
  min-width: 0;
}

.event-card__trigger {
  margin-top: 8rpx;
}

.event-card__badge {
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
  font-size: 22rpx;
  font-weight: 700;
}

.event-card__badge--strong {
  background: rgba(34, 197, 94, 0.16);
  color: #166534;
}

.event-card__badge--medium {
  background: rgba(59, 130, 246, 0.16);
  color: #1d4ed8;
}

.event-card__badge--weak {
  background: rgba(251, 191, 36, 0.18);
  color: #92400e;
}

.event-card__desc {
  margin-top: 12rpx;
}
</style>
