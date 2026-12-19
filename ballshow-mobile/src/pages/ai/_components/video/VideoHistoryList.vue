<script setup lang="ts">
import type { NormalizedAiVideoTask } from '../../../../utils/ai/video'

defineProps<{
  items: NormalizedAiVideoTask[]
  deletingVideoId: string
  fallbackImage: string
}>()

defineEmits<{
  (event: 'view', task: NormalizedAiVideoTask): void
  (event: 'copy', task: NormalizedAiVideoTask): void
  (event: 'delete', task: NormalizedAiVideoTask): void
}>()
</script>

<template>
  <view class="history-list">
    <view v-for="item in items" :key="item.videoId" class="history-card">
      <image class="history-card__thumb" :src="item.thumbnailUrl || item.coverUrl || fallbackImage" mode="aspectFill" />
      <view class="history-card__body" @tap="$emit('view', item)">
        <text class="history-card__title">{{ item.title }}</text>
        <text class="history-card__meta">{{ item.videoTypeLabel }} / {{ item.statusLabel }}</text>
        <text class="history-card__meta">{{ item.displayTime }}</text>
        <text class="history-card__stats">{{ item.statsLine }}</text>
      </view>
      <view class="history-card__actions">
        <view class="history-card__action history-card__action--copy" @tap.stop="$emit('copy', item)">
          <text>复制链接</text>
        </view>
        <view
          class="history-card__action history-card__action--danger"
          :class="{ 'history-card__action--disabled': deletingVideoId === item.videoId }"
          @tap.stop="$emit('delete', item)"
        >
          <text>{{ deletingVideoId === item.videoId ? '删除中...' : '删除' }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.history-list {
  display: grid;
  gap: 14rpx;
}

.history-card {
  display: flex;
  gap: 18rpx;
  align-items: center;
  padding: 18rpx;
  border-radius: 28rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.06);
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 14rpx 30rpx rgba(15, 23, 42, 0.05);
}

.history-card__thumb {
  width: 136rpx;
  height: 104rpx;
  border-radius: 20rpx;
  flex-shrink: 0;
}

.history-card__body {
  flex: 1;
  min-width: 0;
}

.history-card__title,
.history-card__meta,
.history-card__stats {
  display: block;
}

.history-card__title {
  font-size: 28rpx;
  font-weight: 800;
  line-height: 1.3;
  color: #10223d;
}

.history-card__meta,
.history-card__stats {
  margin-top: 10rpx;
  font-size: 22rpx;
  line-height: 1.6;
  color: #52657f;
}

.history-card__actions {
  display: flex;
  flex-direction: column;
  width: 152rpx;
  gap: 14rpx;
  flex-shrink: 0;
  align-items: stretch;
  justify-content: center;
}

.history-card__action {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60rpx;
  padding: 0 18rpx;
  border-radius: 999rpx;
  font-size: 22rpx;
  font-weight: 700;
  text-align: center;
}

.history-card__action text {
  display: block;
  line-height: 1.2;
}

.history-card__action--copy {
  color: #ffffff;
  background: linear-gradient(135deg, #2453ff, #1342d8);
  box-shadow: 0 12rpx 24rpx rgba(36, 83, 255, 0.18);
}

.history-card__action--danger {
  color: #be123c;
  background: rgba(225, 29, 72, 0.08);
  border: 2rpx solid rgba(225, 29, 72, 0.12);
}

.history-card__action--disabled {
  opacity: 0.48;
}
</style>
