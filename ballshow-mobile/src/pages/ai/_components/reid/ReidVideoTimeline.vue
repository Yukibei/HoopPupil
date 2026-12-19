<script setup lang="ts">
import type { NormalizedReidVideoSegment, NormalizedReidVideoTask } from '../../../../utils/ai'

defineProps<{
  task: NormalizedReidVideoTask
  loading: boolean
  segments: NormalizedReidVideoSegment[]
}>()

defineEmits<{
  (event: 'seek', segment: NormalizedReidVideoSegment): void
}>()
</script>

<template>
  <view v-if="task.status !== '2'" class="inline-state">
    <text class="inline-state__title">等待分析完成</text>
    <text class="inline-state__desc">任务完成后，这里会展示球员出现的时间片段。</text>
  </view>
  <view v-else-if="loading" class="inline-state">
    <text class="inline-state__title">时间轴加载中...</text>
    <text class="inline-state__desc">正在整理命中片段和相似度结果。</text>
  </view>
  <view v-else-if="!segments.length" class="result-empty">
    <text class="result-empty__title">暂无时间轴结果</text>
    <text class="result-empty__desc">当前任务已完成，但还没有识别到可展示的球员片段。</text>
  </view>
  <scroll-view v-else class="segment-scroll" scroll-x show-scrollbar="false" enhanced>
    <view class="segment-list">
      <view v-for="segment in segments" :key="segment.key" class="segment-card" @tap="$emit('seek', segment)">
        <view class="segment-card__line" :style="{ width: `${Math.max(segment.avgScore * 100, 24)}%` }" />
        <view class="segment-card__head">
          <view class="segment-card__summary">
            <text class="segment-card__title">{{ segment.playerName }}</text>
          </view>
          <view class="segment-card__badge">
            <text>{{ segment.avgScoreText }}</text>
          </view>
        </view>
        <view class="segment-card__info">
          <view class="segment-card__chip">
            <text class="segment-card__chip-label">时间段</text>
            <text class="segment-card__chip-value">{{ segment.timeRangeText }}</text>
          </view>
          <view class="segment-card__chip">
            <text class="segment-card__chip-label">抽帧数</text>
            <text class="segment-card__chip-value">{{ segment.frameCountText }}</text>
          </view>
        </view>
      </view>
    </view>
  </scroll-view>
</template>

<style scoped lang="scss">
.segment-scroll {
  width: 100%;
  white-space: nowrap;
}

.segment-list {
  display: inline-flex;
  gap: 16rpx;
  padding-right: 8rpx;
}

.inline-state,
.result-empty,
.segment-card {
  padding: 28rpx;
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.96);
  border: 2rpx solid rgba(15, 23, 42, 0.06);
  box-shadow: 0 14rpx 30rpx rgba(15, 23, 42, 0.05);
}

.inline-state {
  background: linear-gradient(180deg, rgba(8, 70, 237, 0.04), rgba(255, 255, 255, 0.96));
}

.inline-state__title,
.result-empty__title,
.segment-card__title,
.segment-card__chip-label,
.segment-card__chip-value {
  display: block;
}

.inline-state__desc,
.result-empty__desc {
  display: block;
}

.inline-state__title,
.result-empty__title,
.segment-card__title {
  font-size: 30rpx;
  font-weight: 800;
  color: #10223d;
}

.inline-state__desc,
.result-empty__desc {
  margin-top: 10rpx;
  font-size: 24rpx;
  line-height: 1.68;
  color: #52657f;
}

.segment-card {
  position: relative;
  overflow: hidden;
  width: 460rpx;
  flex: 0 0 460rpx;
  white-space: normal;
}

.segment-card__line {
  height: 8rpx;
  border-radius: 999rpx;
  background: linear-gradient(90deg, #1d4ed8 0%, #06b6d4 100%);
}

.segment-card__head {
  display: flex;
  gap: 16rpx;
  align-items: center;
  justify-content: space-between;
  margin-top: 18rpx;
}

.segment-card__summary {
  flex: 1;
  min-width: 0;
  padding-right: 4rpx;
}

.segment-card__title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.segment-card__info {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12rpx;
  margin-top: 18rpx;
}

.segment-card__chip {
  padding: 16rpx 18rpx;
  border-radius: 18rpx;
  background: rgba(241, 245, 249, 0.92);
}

.segment-card__chip-label {
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  text-transform: uppercase;
  color: #94a3b8;
}

.segment-card__chip-value {
  margin-top: 8rpx;
  font-size: 22rpx;
  font-weight: 700;
  line-height: 1.35;
  color: #10223d;
}

.segment-card__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 88rpx;
  height: 88rpx;
  flex-shrink: 0;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.98), rgba(219, 234, 254, 0.9));
  border: 2rpx solid rgba(59, 130, 246, 0.1);
  box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.9), 0 8rpx 18rpx rgba(37, 99, 235, 0.1);
}

.segment-card__badge text {
  display: block;
  padding: 0 10rpx;
  font-size: 18rpx;
  font-weight: 800;
  line-height: 1.2;
  text-align: center;
  color: #1d4ed8;
}
</style>
