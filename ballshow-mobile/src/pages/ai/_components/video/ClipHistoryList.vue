<script setup lang="ts">
import type { NormalizedClipTask } from '../../../../utils/ai'

defineProps<{
  tasks: NormalizedClipTask[]
  loading: boolean
  deletingTaskId: string
}>()

defineEmits<{
  (event: 'select', task: NormalizedClipTask): void
  (event: 'view', task: NormalizedClipTask): void
  (event: 'copy', task: NormalizedClipTask): void
  (event: 'delete', task: NormalizedClipTask): void
}>()
</script>

<template>
  <view v-if="loading && !tasks.length" class="inline-state">
    <text class="inline-state__title">历史任务加载中...</text>
    <text class="inline-state__desc">稍后会在这里沉淀最近的比赛剪辑记录。</text>
  </view>
  <view v-else-if="!tasks.length" class="inline-state">
    <text class="inline-state__title">还没有智能剪辑记录</text>
    <text class="inline-state__desc">完成首个任务后，这里会保留最近的任务回看和结果操作。</text>
  </view>
  <view v-else class="history-list">
    <view v-for="item in tasks" :key="item.taskId" class="history-card" @tap="$emit('select', item)">
      <view class="history-card__body">
        <view class="history-card__head">
          <text class="history-card__title">{{ item.title }}</text>
          <text class="history-card__badge">{{ item.statusLabel }}</text>
        </view>
        <text class="history-card__desc">{{ item.phaseLabel }} / {{ item.summaryText }}</text>
        <text class="history-card__meta">{{ item.displayTime }}</text>
        <view class="history-card__stats">
          <view class="history-card__stat">
            <text class="history-card__stat-value">{{ item.segmentCount }}</text>
            <text class="history-card__stat-label">片段</text>
          </view>
          <view class="history-card__stat">
            <text class="history-card__stat-value">{{ item.eventCount }}</text>
            <text class="history-card__stat-label">事件</text>
          </view>
          <view class="history-card__stat">
            <text class="history-card__stat-value">{{ item.progressText }}</text>
            <text class="history-card__stat-label">进度</text>
          </view>
        </view>
        <view class="history-card__actions">
          <view class="history-card__action history-card__action--ghost" @tap.stop="$emit('select', item)">
            <text>载入当前区</text>
          </view>
          <view class="history-card__action history-card__action--ghost" @tap.stop="$emit('view', item)">
            <text>查看任务</text>
          </view>
          <view
            class="history-card__action"
            :class="item.status === '2' && item.outputVideoUrl ? 'history-card__action--primary' : 'history-card__action--disabled'"
            @tap.stop="item.status === '2' && item.outputVideoUrl ? $emit('copy', item) : undefined"
          >
            <text>{{ item.status === '2' && item.outputVideoUrl ? '复制链接' : '结果生成中' }}</text>
          </view>
          <view
            class="history-card__action history-card__action--danger"
            :class="{ 'history-card__action--disabled': deletingTaskId === item.taskId }"
            @tap.stop="$emit('delete', item)"
          >
            <text>{{ deletingTaskId === item.taskId ? '删除中...' : '删除记录' }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.history-list {
  display: grid;
  gap: 16rpx;
}

.history-card,
.inline-state {
  padding: 28rpx;
  border-radius: 28rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.06);
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 14rpx 30rpx rgba(15, 23, 42, 0.05);
}

.inline-state {
  background: linear-gradient(180deg, rgba(8, 70, 237, 0.04), rgba(255, 255, 255, 0.96));
}

.history-card__head,
.history-card__stats,
.history-card__actions {
  display: flex;
}

.history-card__head {
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.inline-state__title,
.inline-state__desc,
.history-card__title,
.history-card__desc,
.history-card__meta,
.history-card__stat-value,
.history-card__stat-label {
  display: block;
}

.inline-state__title,
.history-card__title {
  font-size: 30rpx;
  font-weight: 800;
  color: #10223d;
}

.inline-state__desc,
.history-card__desc,
.history-card__meta {
  margin-top: 10rpx;
  font-size: 24rpx;
  line-height: 1.68;
  color: #52657f;
}

.history-card__badge {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  font-size: 21rpx;
  font-weight: 700;
  color: #0846ed;
  background: rgba(8, 70, 237, 0.08);
}

.history-card__stats {
  gap: 12rpx;
  margin-top: 18rpx;
}

.history-card__stat {
  min-width: 0;
  flex: 1;
  padding: 16rpx 18rpx;
  border-radius: 22rpx;
  background: linear-gradient(180deg, rgba(8, 70, 237, 0.05), rgba(255, 255, 255, 0.92));
  border: 2rpx solid rgba(15, 23, 42, 0.05);
}

.history-card__stat-value {
  font-size: 28rpx;
  font-weight: 800;
  line-height: 1.2;
  color: #10223d;
}

.history-card__stat-label {
  margin-top: 6rpx;
  font-size: 20rpx;
  line-height: 1.5;
  color: #52657f;
}

.history-card__actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12rpx;
  margin-top: 20rpx;
}

.history-card__action {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60rpx;
  padding: 0 20rpx;
  border-radius: 22rpx;
  font-size: 22rpx;
  font-weight: 700;
  text-align: center;
}

.history-card__action text {
  display: block;
  line-height: 1.2;
}

.history-card__action--ghost {
  color: #10223d;
  background: rgba(15, 23, 42, 0.06);
  border: 2rpx solid rgba(15, 23, 42, 0.04);
}

.history-card__action--primary {
  color: #ffffff;
  background: linear-gradient(135deg, #2453ff, #1342d8);
  box-shadow: 0 12rpx 24rpx rgba(36, 83, 255, 0.18);
}

.history-card__action--danger {
  color: #b91c1c;
  background: rgba(225, 29, 72, 0.08);
  border: 2rpx solid rgba(225, 29, 72, 0.12);
}

.history-card__action--disabled {
  color: #94a3b8;
  background: rgba(148, 163, 184, 0.12);
  border: 2rpx solid rgba(148, 163, 184, 0.12);
  box-shadow: none;
}
</style>
