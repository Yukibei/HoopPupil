<script setup lang="ts">
import type { NormalizedReidMatchItem, NormalizedReidTask } from '../../../../utils/ai'

defineProps<{
  task: NormalizedReidTask
}>()

defineEmits<{
  (event: 'preview', item: NormalizedReidMatchItem): void
  (event: 'open-player', playerId: string): void
}>()
</script>

<template>
  <scroll-view v-if="task.results.length" class="result-scroll" scroll-y :show-scrollbar="false" enhanced>
    <view class="result-list">
      <view v-for="item in task.results" :key="item.key" class="result-card" :class="{ 'result-card--lead': item.rankLabel === 'TOP 1' }">
        <view class="result-card__rank">{{ item.rankLabel }}</view>
        <image v-if="item.imageUrl" class="result-card__image" :src="item.imageUrl" mode="aspectFill" />
        <view v-else class="result-card__image result-card__image--placeholder"><text>{{ item.rankLabel.slice(-1) }}</text></view>
        <view class="result-card__body">
          <view class="result-card__top">
            <text class="result-card__title">{{ item.playerName }}</text>
            <text class="result-card__score">{{ item.similarityText }}</text>
          </view>
          <text class="result-card__desc">{{ item.imgId ? `素材 ID：${item.imgId}` : '当前候选未返回素材编号。' }}</text>
          <view class="result-card__actions">
            <view class="result-card__action" @tap="$emit('preview', item)"><text>预览图像</text></view>
            <view class="result-card__action" :class="{ 'result-card__action--disabled': !item.playerId }" @tap="item.playerId && $emit('open-player', item.playerId)"><text>查看球员</text></view>
          </view>
        </view>
      </view>
    </view>
  </scroll-view>
  <view v-else-if="task.status === '1'" class="inline-status"><text>本次未找到匹配球员。</text></view>
</template>

<style scoped lang="scss">
.result-scroll {
  max-height: 1020rpx;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.result-scroll::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

.result-list {
  margin-top: 22rpx;
}

.inline-status,
.result-card__title,
.result-card__desc {
  display: block;
}

.result-card {
  display: flex;
  gap: 18rpx;
  margin-bottom: 18rpx;
  padding: 22rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.06);
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 14rpx 30rpx rgba(15, 23, 42, 0.05);
}

.result-card:last-child {
  margin-bottom: 0;
}

.result-card--lead {
  border-color: rgba(15, 118, 110, 0.2);
  background: linear-gradient(180deg, rgba(240, 253, 250, 0.96), rgba(255, 255, 255, 0.96));
}

.result-card__rank {
  align-self: flex-start;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(251, 191, 36, 0.16);
  font-size: 21rpx;
  font-weight: 700;
  color: #92400e;
}

.result-card__image {
  width: 156rpx;
  height: 156rpx;
  border-radius: 22rpx;
  flex-shrink: 0;
}

.result-card__image--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0f766e, #38bdf8);
}

.result-card__image--placeholder text {
  font-size: 38rpx;
  font-weight: 800;
  color: #fff;
}

.result-card__body {
  flex: 1;
  min-width: 0;
}

.result-card__top,
.result-card__actions {
  display: flex;
  gap: 12rpx;
  flex-wrap: wrap;
  justify-content: space-between;
}

.result-card__title {
  font-size: 30rpx;
  font-weight: 800;
  color: #10223d;
}

.result-card__score {
  padding: 8rpx 14rpx;
  border-radius: 999rpx;
  font-size: 21rpx;
  font-weight: 700;
  color: #0f766e;
  background: rgba(15, 118, 110, 0.1);
}

.result-card__desc,
.inline-status {
  margin-top: 12rpx;
  font-size: 24rpx;
  line-height: 1.7;
  color: #52657f;
}

.result-card__actions {
  margin-top: 16rpx;
  justify-content: flex-start;
}

.result-card__action {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 58rpx;
  padding: 0 18rpx;
  border-radius: 20rpx;
  background: rgba(15, 23, 42, 0.06);
}

.result-card__action text {
  font-size: 22rpx;
  font-weight: 700;
  color: #10223d;
}

.result-card__action--disabled {
  opacity: 0.48;
}
</style>
