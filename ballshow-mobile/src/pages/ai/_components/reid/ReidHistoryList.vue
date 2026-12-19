<script setup lang="ts">
import type { ReidHistoryTaskCard } from '../../../../utils/ai'

defineProps<{
  tasks: ReidHistoryTaskCard[]
  loading: boolean
  deletingTaskId: string
  selectedTaskId: string
}>()

defineEmits<{
  (event: 'select', task: ReidHistoryTaskCard): void
  (event: 'preview-image', imageUrl: string): void
  (event: 'remove', task: ReidHistoryTaskCard): void
}>()
</script>

<template>
  <view v-if="loading && !tasks.length" class="inline-status"><text>历史记录加载中...</text></view>
  <view v-else-if="!tasks.length" class="inline-status"><text>还没有图片检索记录。</text></view>
  <scroll-view v-else class="history-scroll" scroll-y :show-scrollbar="false" enhanced>
    <view class="history-list">
      <view v-for="item in tasks" :key="item.taskId" class="history-card" :class="{ 'history-card--active': selectedTaskId === item.taskId }" @tap="$emit('select', item)">
        <image v-if="item.queryImgUrl" class="history-card__image" :src="item.queryImgUrl" mode="aspectFill" />
        <view v-else class="history-card__image history-card__image--placeholder"><text>R</text></view>
        <view class="history-card__body">
          <view class="history-card__top">
            <text class="history-card__status">{{ item.statusLabel }}</text>
            <text class="history-card__badge">{{ item.resultCountText }} 候选</text>
          </view>
          <text class="history-card__title">任务 #{{ item.taskId.slice(-6) || item.taskId }}</text>
          <text class="history-card__meta">{{ item.displayTime }} / {{ item.helperLine }}</text>
          <text class="history-card__desc">{{ item.topMatchLine }}</text>
          <view class="history-card__actions">
            <view class="history-card__action" @tap.stop="$emit('select', item)"><text>查看详情</text></view>
            <view class="history-card__action" :class="{ 'history-card__action--disabled': !item.queryImgUrl }" @tap.stop="item.queryImgUrl && $emit('preview-image', item.queryImgUrl)"><text>预览样本</text></view>
            <view class="history-card__action history-card__action--danger" :class="{ 'history-card__action--disabled': deletingTaskId === item.taskId }" @tap.stop="$emit('remove', item)">
              <text>{{ deletingTaskId === item.taskId ? '删除中...' : '删除记录' }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </scroll-view>
</template>

<style scoped lang="scss">
.history-scroll {
  max-height: 1680rpx;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.history-scroll::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

.history-list {
  padding-right: 4rpx;
}

.inline-status,
.history-card__title,
.history-card__meta,
.history-card__desc {
  display: block;
}

.history-card {
  display: flex;
  gap: 18rpx;
  margin-bottom: 18rpx;
  padding: 22rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.06);
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 14rpx 30rpx rgba(15, 23, 42, 0.05);
}

.history-card:last-child {
  margin-bottom: 0;
}

.history-card--active {
  border-color: rgba(15, 118, 110, 0.22);
  background: linear-gradient(180deg, rgba(240, 253, 250, 0.96), rgba(255, 255, 255, 0.96));
  box-shadow: 0 18rpx 34rpx rgba(15, 118, 110, 0.12);
}

.history-card__image {
  width: 166rpx;
  height: 166rpx;
  border-radius: 22rpx;
  flex-shrink: 0;
}

.history-card__image--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0f766e, #38bdf8);
}

.history-card__image--placeholder text {
  font-size: 42rpx;
  font-weight: 800;
  color: #fff;
}

.history-card__body {
  flex: 1;
  min-width: 0;
}

.history-card__top,
.history-card__actions {
  display: flex;
  gap: 12rpx;
  flex-wrap: wrap;
}

.history-card__status,
.history-card__badge {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  font-size: 21rpx;
  font-weight: 700;
}

.history-card__status {
  color: #0f766e;
  background: rgba(15, 118, 110, 0.1);
}

.history-card__badge {
  color: #0f172a;
  background: rgba(15, 23, 42, 0.06);
}

.history-card__title {
  margin-top: 14rpx;
  font-size: 30rpx;
  font-weight: 800;
  color: #10223d;
}

.history-card__meta,
.history-card__desc,
.inline-status {
  margin-top: 10rpx;
  font-size: 24rpx;
  line-height: 1.7;
  color: #52657f;
}

.history-card__actions {
  margin-top: 16rpx;
}

.history-card__action {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 58rpx;
  padding: 0 18rpx;
  border-radius: 20rpx;
  background: rgba(15, 23, 42, 0.06);
}

.history-card__action text {
  font-size: 22rpx;
  font-weight: 700;
  color: #10223d;
}

.history-card__action--danger {
  background: rgba(225, 29, 72, 0.08);
}

.history-card__action--danger text {
  color: #b91c1c;
}

.history-card__action--disabled {
  opacity: 0.48;
}
</style>
