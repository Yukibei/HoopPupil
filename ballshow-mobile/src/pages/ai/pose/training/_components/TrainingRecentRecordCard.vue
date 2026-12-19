<script setup lang="ts">
defineProps<{
  hasRecord: boolean
  createdText: string
  modeLabel: string
  difficultyLabel: string
  actionLabel: string
  scoreText: string
  evaluationBadge: string
  detail: string
  nextActionLabel: string
  nextActionDetail: string
  topSuggestion: string
}>()
</script>

<template>
  <view v-if="hasRecord" class="training-record-card">
    <view class="training-record-card__head">
      <view class="training-record-card__copy">
        <text class="training-record-card__eyebrow">最近记录</text>
        <text class="training-record-card__title">{{ modeLabel }} · {{ difficultyLabel }}</text>
        <text class="training-record-card__desc">{{ createdText }} 完成最近一次训练校验</text>
      </view>
      <view class="training-record-card__score">
        <text class="training-record-card__score-label">得分</text>
        <text class="training-record-card__score-value">{{ scoreText }}</text>
      </view>
    </view>

    <view class="training-record-card__meta">
      <text class="training-record-chip">{{ actionLabel }}</text>
      <text class="training-record-chip training-record-chip--accent">{{ evaluationBadge }}</text>
    </view>

    <view class="training-record-card__body">
      <view class="training-record-line">
        <text class="training-record-line__label">本轮判断</text>
        <text class="training-record-line__text">{{ detail }}</text>
      </view>
      <view class="training-record-line">
        <text class="training-record-line__label">下一步</text>
        <text class="training-record-line__text">{{ nextActionLabel }}，{{ nextActionDetail }}</text>
      </view>
      <view class="training-record-line">
        <text class="training-record-line__label">优先修正</text>
        <text class="training-record-line__text">{{ topSuggestion }}</text>
      </view>
    </view>
  </view>

  <view v-else class="training-record-card training-record-card--empty">
    <text class="training-record-card__eyebrow">最近记录</text>
    <text class="training-record-card__title">还没有训练档案</text>
    <text class="training-record-card__desc">完成第一次训练校验后，这里会保留当前模式的最近结果，方便继续练。</text>
  </view>
</template>

<style scoped lang="scss">
@use '../../../../_components/mobile-ios.scss' as ios;

.training-record-card {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 28rpx);

  margin-top: 18rpx;
  padding: 24rpx;
  background: rgba(255, 255, 255, 0.96);
}

.training-record-card--empty {
  background: linear-gradient(180deg, rgba(8, 70, 237, 0.05), rgba(121, 223, 255, 0.08));
}

.training-record-card__head,
.training-record-card__meta,
.training-record-line {
  display: flex;
}

.training-record-card__head {
  align-items: flex-start;
  justify-content: space-between;
  gap: 20rpx;
}

.training-record-card__copy,
.training-record-card__score,
.training-record-line__text {
  min-width: 0;
}

.training-record-card__eyebrow,
.training-record-card__title,
.training-record-card__desc,
.training-record-card__score-label,
.training-record-card__score-value,
.training-record-line__label,
.training-record-line__text {
  display: block;
}

.training-record-card__eyebrow,
.training-record-card__score-label,
.training-record-line__label {
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  text-transform: uppercase;
  color: #7d8ba5;
}

.training-record-card__title {
  margin-top: 12rpx;
  font-size: 28rpx;
  font-weight: 700;
  color: #10223d;
}

.training-record-card__desc,
.training-record-line__text {
  margin-top: 10rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: #64748b;
}

.training-record-card__score {
  flex: none;
  min-width: 144rpx;
  padding: 18rpx;
  border-radius: 24rpx;
  background: rgba(8, 70, 237, 0.08);
  text-align: center;
}

.training-record-card__score-value {
  margin-top: 12rpx;
  font-size: 44rpx;
  font-weight: 800;
  line-height: 1;
  color: #0d48ef;
}

.training-record-card__meta {
  gap: 12rpx;
  flex-wrap: wrap;
  margin-top: 18rpx;
}

.training-record-chip {
  padding: 10rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(15, 23, 42, 0.06);
  font-size: 20rpx;
  font-weight: 700;
  color: #475569;
}

.training-record-chip--accent {
  background: rgba(8, 70, 237, 0.1);
  color: #0d48ef;
}

.training-record-card__body {
  margin-top: 18rpx;
}

.training-record-line {
  gap: 18rpx;
  align-items: flex-start;
}

.training-record-line + .training-record-line {
  margin-top: 16rpx;
}

.training-record-line__label {
  flex: none;
  width: 96rpx;
}

.training-record-line__text {
  flex: 1;
  margin-top: 0;
  color: #10223d;
}
</style>
