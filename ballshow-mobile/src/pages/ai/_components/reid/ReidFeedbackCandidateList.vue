<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import ReidFeedbackCorrectionPanel from './ReidFeedbackCorrectionPanel.vue'
import type { FeedbackPlayerOption } from '../../../../hooks/ai/reid'
import type { ReidFeedbackCandidate } from '../../../../utils/ai'

const props = defineProps<{
  candidates: ReidFeedbackCandidate[]
  loading: boolean
  activeCorrectionKey: string
  correctionKeyword: string
  playerSearchPerformed: boolean
  playerOptions: FeedbackPlayerOption[]
  selectedPlayer: FeedbackPlayerOption | null
  searchingPlayers: boolean
  submittingFeedbackKey: string
}>()

const emit = defineEmits<{
  (event: 'preview-query', candidate: ReidFeedbackCandidate): void
  (event: 'preview-result', candidate: ReidFeedbackCandidate): void
  (event: 'open-player', playerId: string): void
  (event: 'confirm', candidate: ReidFeedbackCandidate): void
  (event: 'start-correction', candidate: ReidFeedbackCandidate): void
  (event: 'cancel-correction'): void
  (event: 'update-keyword', value: string): void
  (event: 'search-players'): void
  (event: 'select-player', playerId: string): void
  (event: 'submit-incorrect', candidate: ReidFeedbackCandidate): void
}>()

const isCorrectionActive = (candidate: ReidFeedbackCandidate) =>
  props.activeCorrectionKey === candidate.feedbackKey

const imageLoadState = reactive<Record<string, { queryFailed: boolean; resultFailed: boolean }>>({})

const ensureImageState = (candidate: ReidFeedbackCandidate) => {
  if (!imageLoadState[candidate.feedbackKey]) {
    imageLoadState[candidate.feedbackKey] = { queryFailed: false, resultFailed: false }
  }

  return imageLoadState[candidate.feedbackKey]
}

watch(
  () => props.candidates,
  (candidates) => {
    candidates.forEach((candidate) => {
      ensureImageState(candidate)
      imageLoadState[candidate.feedbackKey].queryFailed = false
      imageLoadState[candidate.feedbackKey].resultFailed = false
    })
  },
  { immediate: true }
)

const showQueryImage = (candidate: ReidFeedbackCandidate) =>
  Boolean(candidate.queryImgUrl) && !ensureImageState(candidate).queryFailed

const showResultImage = (candidate: ReidFeedbackCandidate) =>
  Boolean(candidate.imageUrl) && !ensureImageState(candidate).resultFailed

const markQueryImageFailed = (candidate: ReidFeedbackCandidate) => {
  ensureImageState(candidate).queryFailed = true
}

const markResultImageFailed = (candidate: ReidFeedbackCandidate) => {
  ensureImageState(candidate).resultFailed = true
}

const isSubmitting = (candidate: ReidFeedbackCandidate) =>
  props.submittingFeedbackKey === candidate.feedbackKey
</script>

<template>
  <view v-if="loading && !candidates.length" class="inline-state">
    <text class="inline-state__title">待纠偏候选加载中...</text>
    <text class="inline-state__desc">正在整理最近一批可人工纠偏的候选结果。</text>
  </view>
  <view v-else-if="!candidates.length" class="inline-state">
    <text class="inline-state__title">当前没有待处理候选</text>
    <text class="inline-state__desc">可以先回到图片检索页生成新的 ReID 结果，再回来继续人工纠偏。</text>
  </view>

  <view v-for="item in candidates" :key="item.key" class="candidate-card">
    <view class="candidate-card__top">
      <view class="candidate-card__summary">
        <text class="candidate-card__title">{{ item.playerName }}</text>
        <text class="candidate-card__meta">任务 {{ item.taskId }} / {{ item.taskTimeText }}</text>
        <text class="candidate-card__meta">图库图像 {{ item.imgId || '--' }} / 球员 ID {{ item.playerId || '--' }}</text>
      </view>
      <view class="candidate-card__badges">
        <text class="candidate-card__badge">{{ item.rankLabel }}</text>
        <view class="candidate-card__score">
          <text>{{ item.similarityText }}</text>
        </view>
      </view>
    </view>

    <view class="candidate-card__gallery">
      <view class="candidate-image-card" @tap="$emit('preview-query', item)">
        <text class="candidate-image-card__label">查询原图</text>
        <image v-if="showQueryImage(item)" class="candidate-image-card__image" :src="item.queryImgUrl" mode="aspectFill" @error="markQueryImageFailed(item)" />
        <view v-else class="candidate-image-card__empty">暂无原图</view>
      </view>
      <view class="candidate-image-card" @tap="$emit('preview-result', item)">
        <text class="candidate-image-card__label">匹配结果</text>
        <image v-if="showResultImage(item)" class="candidate-image-card__image" :src="item.imageUrl" mode="aspectFill" @error="markResultImageFailed(item)" />
        <view v-else class="candidate-image-card__empty">暂无图库图</view>
      </view>
    </view>

    <view class="candidate-card__actions">
      <view
        class="candidate-card__action candidate-card__action--ghost"
        :class="{ 'candidate-card__action--disabled': !item.playerId }"
        @tap="item.playerId ? $emit('open-player', item.playerId) : undefined"
      >
        <text>查看球员</text>
      </view>
      <view
        class="candidate-card__action candidate-card__action--primary"
        :class="{ 'candidate-card__action--disabled': isSubmitting(item) }"
        @tap="!isSubmitting(item) && $emit('confirm', item)"
      >
        <text>{{ isSubmitting(item) ? '提交中...' : '确认正确' }}</text>
      </view>
      <view
        class="candidate-card__action candidate-card__action--warning"
        @tap="isCorrectionActive(item) ? $emit('cancel-correction') : $emit('start-correction', item)"
      >
        <text>{{ isCorrectionActive(item) ? '收起纠偏' : '启动纠偏' }}</text>
      </view>
    </view>

    <ReidFeedbackCorrectionPanel
      v-if="isCorrectionActive(item)"
      :candidate="item"
      :correction-keyword="correctionKeyword"
      :player-search-performed="playerSearchPerformed"
      :player-options="playerOptions"
      :selected-player="selectedPlayer"
      :searching-players="searchingPlayers"
      :submitting="isSubmitting(item)"
      @cancel="$emit('cancel-correction')"
      @update-keyword="$emit('update-keyword', $event)"
      @search-players="$emit('search-players')"
      @select-player="$emit('select-player', $event)"
      @submit-incorrect="$emit('submit-incorrect', $event)"
    />
  </view>
</template>

<style scoped lang="scss">
.candidate-card,
.inline-state {
  margin-bottom: 18rpx;
  padding: 28rpx;
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.96);
  border: 2rpx solid rgba(15, 23, 42, 0.06);
  box-shadow: 0 14rpx 30rpx rgba(15, 23, 42, 0.05);
}

.inline-state {
  background: linear-gradient(180deg, rgba(8, 70, 237, 0.04), rgba(255, 255, 255, 0.96));
}

.candidate-card__top,
.candidate-card__badges,
.candidate-card__actions {
  display: flex;
}

.candidate-card__top {
  gap: 18rpx;
  align-items: flex-start;
  justify-content: space-between;
}

.candidate-card__summary {
  flex: 1;
  min-width: 0;
}

.inline-state__title,
.inline-state__desc,
.candidate-card__title,
.candidate-card__meta,
.candidate-image-card__label,
.candidate-image-card__empty {
  display: block;
}

.inline-state__title,
.candidate-card__title {
  font-size: 30rpx;
  font-weight: 800;
  color: #10223d;
}

.inline-state__desc,
.candidate-card__meta,
.candidate-image-card__empty {
  margin-top: 10rpx;
  font-size: 24rpx;
  line-height: 1.68;
  color: #52657f;
}

.candidate-card__badges {
  gap: 12rpx;
  align-items: flex-start;
}

.candidate-card__badge {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(251, 191, 36, 0.16);
  font-size: 21rpx;
  font-weight: 700;
  color: #92400e;
}

.candidate-card__score {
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

.candidate-card__score text {
  display: block;
  padding: 0 16rpx;
  font-size: 20rpx;
  font-weight: 800;
  line-height: 1.2;
  text-align: center;
  color: #1d4ed8;
}

.candidate-card__gallery {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;
  margin-top: 18rpx;
}

.candidate-image-card {
  overflow: hidden;
  border-radius: 24rpx;
  background: linear-gradient(180deg, rgba(241, 245, 249, 0.96), rgba(255, 255, 255, 0.98));
  border: 2rpx solid rgba(15, 23, 42, 0.05);
}

.candidate-image-card__label {
  padding: 16rpx 18rpx 0;
  font-size: 22rpx;
  font-weight: 700;
  color: #334155;
}

.candidate-image-card__image,
.candidate-image-card__empty {
  width: 100%;
  height: 220rpx;
  margin-top: 12rpx;
  background: #e2e8f0;
}

.candidate-image-card__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #94a3b8;
}

.candidate-card__actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12rpx;
  margin-top: 20rpx;
}

.candidate-card__action {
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

.candidate-card__action text {
  display: block;
  line-height: 1.2;
}

.candidate-card__action--ghost {
  color: #10223d;
  background: rgba(15, 23, 42, 0.06);
  border: 2rpx solid rgba(15, 23, 42, 0.04);
}

.candidate-card__action--primary {
  color: #ffffff;
  background: linear-gradient(135deg, #5b8cff, #8eb8ff);
  box-shadow: 0 12rpx 24rpx rgba(91, 140, 255, 0.2);
}

.candidate-card__action--warning {
  color: #92400e;
  background: rgba(251, 191, 36, 0.12);
  border: 2rpx solid rgba(245, 158, 11, 0.14);
}

.candidate-card__action--disabled {
  color: #94a3b8;
  background: rgba(148, 163, 184, 0.12);
  border: 2rpx solid rgba(148, 163, 184, 0.12);
  box-shadow: none;
}
</style>
