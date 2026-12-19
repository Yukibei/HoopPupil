<script setup lang="ts">
import { reactive, watch } from 'vue'
import type { NormalizedReidFeedbackRecord } from '../../../../utils/ai'

const props = defineProps<{
  records: NormalizedReidFeedbackRecord[]
  loading: boolean
}>()

const emit = defineEmits<{
  (event: 'preview', record: NormalizedReidFeedbackRecord): void
  (event: 'open-player', playerId: string): void
}>()

const imageFailedMap = reactive<Record<string, boolean>>({})

watch(
  () => props.records,
  (records) => {
    records.forEach((record) => {
      const key = record.feedbackId || `${record.taskId}-${record.resultIndex}`
      imageFailedMap[key] = false
    })
  },
  { immediate: true }
)

const recordKey = (record: NormalizedReidFeedbackRecord) =>
  record.feedbackId || `${record.taskId}-${record.resultIndex}`

const showRecordImage = (record: NormalizedReidFeedbackRecord) =>
  Boolean(record.imgUrl) && !imageFailedMap[recordKey(record)]

const markRecordImageFailed = (record: NormalizedReidFeedbackRecord) => {
  imageFailedMap[recordKey(record)] = true
}
</script>

<template>
  <view v-if="loading && !records.length" class="inline-state">
    <text class="inline-state__title">纠偏历史加载中...</text>
    <text class="inline-state__desc">稍后会展示最近的人工作业记录和回看入口。</text>
  </view>
  <view v-else-if="!records.length" class="inline-state">
    <text class="inline-state__title">还没有人工纠偏记录</text>
    <text class="inline-state__desc">完成一次确认或重绑球员后，这里会保留最近的历史条目。</text>
  </view>

  <view v-for="item in records" :key="item.feedbackId || `${item.taskId}-${item.resultIndex}`" class="history-card">
    <image v-if="showRecordImage(item)" class="history-card__image" :src="item.imgUrl" mode="aspectFill" @error="markRecordImageFailed(item)" />
    <view v-else class="history-card__image history-card__image--placeholder"><text>IMG</text></view>
    <view class="history-card__body">
      <view class="history-card__top">
        <view class="history-card__summary">
          <text class="history-card__title">{{ item.decisionLabel }}</text>
          <text class="history-card__meta">任务 {{ item.taskId }} / {{ item.displayTime }}</text>
          <text v-if="item.correctPlayerId" class="history-card__meta">纠正球员 ID {{ item.correctPlayerId }}</text>
        </view>
        <view class="history-card__badges">
          <text
            class="history-card__badge"
            :class="{ 'history-card__badge--warning': item.decisionTone === 'warning' }"
          >
            TOP {{ item.resultIndex + 1 }}
          </text>
          <view class="history-card__score">
            <text>{{ item.originalScoreText }}</text>
          </view>
        </view>
      </view>

      <view class="history-card__actions">
        <view
          v-if="item.imgUrl"
          class="history-card__action history-card__action--ghost"
          @tap="$emit('preview', item)"
        >
          <text>预览图片</text>
        </view>
        <view
          v-if="item.correctPlayerId"
          class="history-card__action history-card__action--primary"
          @tap="$emit('open-player', item.correctPlayerId)"
        >
          <text>查看球员</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.history-card,
.inline-state {
  display: flex;
  gap: 16rpx;
  margin-bottom: 18rpx;
  padding: 28rpx;
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.96);
  border: 2rpx solid rgba(15, 23, 42, 0.06);
  box-shadow: 0 14rpx 30rpx rgba(15, 23, 42, 0.05);
}

.inline-state {
  display: block;
  background: linear-gradient(180deg, rgba(8, 70, 237, 0.04), rgba(255, 255, 255, 0.96));
}

.history-card__image {
  width: 148rpx;
  height: 148rpx;
  border-radius: 20rpx;
  flex-shrink: 0;
  background: #e2e8f0;
}

.history-card__image--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #3251c5, #7c93ff);
}

.history-card__image--placeholder text {
  font-size: 28rpx;
  font-weight: 800;
  color: #fff;
}

.history-card__body {
  flex: 1;
  min-width: 0;
}

.history-card__top,
.history-card__badges,
.history-card__actions {
  display: flex;
}

.history-card__top {
  align-items: flex-start;
  justify-content: space-between;
  gap: 18rpx;
}

.history-card__summary {
  flex: 1;
  min-width: 0;
}

.inline-state__title,
.inline-state__desc,
.history-card__title,
.history-card__meta {
  display: block;
}

.inline-state__title,
.history-card__title {
  font-size: 30rpx;
  font-weight: 800;
  color: #10223d;
}

.inline-state__desc,
.history-card__meta {
  margin-top: 10rpx;
  font-size: 24rpx;
  line-height: 1.68;
  color: #52657f;
}

.history-card__badges {
  gap: 12rpx;
  align-items: flex-start;
}

.history-card__badge {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: #dcfce7;
  font-size: 21rpx;
  font-weight: 700;
  color: #166534;
}

.history-card__badge--warning {
  background: #fef3c7;
  color: #92400e;
}

.history-card__score {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 124rpx;
  height: 124rpx;
  flex-shrink: 0;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.98), rgba(219, 234, 254, 0.9));
  border: 2rpx solid rgba(59, 130, 246, 0.12);
  box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.9), 0 12rpx 24rpx rgba(37, 99, 235, 0.12);
}

.history-card__score text {
  display: block;
  padding: 0 16rpx;
  font-size: 20rpx;
  font-weight: 800;
  line-height: 1.2;
  text-align: center;
  color: #1d4ed8;
}

.history-card__actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12rpx;
  margin-top: 18rpx;
}

.history-card__action {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60rpx;
  padding: 0 18rpx;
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
</style>
