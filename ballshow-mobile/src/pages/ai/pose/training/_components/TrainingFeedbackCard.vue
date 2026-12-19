<script setup lang="ts">
interface TrainingEvaluation {
  badge: string
  tone: 'neutral' | 'warning' | 'success'
  detail: string
  scoreText: string
}

interface TrainingStageRow {
  key: string
  title: string
  userScoreText: string
  standardScoreText: string
  gapText: string
  suggestion: string
}

interface TrainingNextAction {
  label: string
  detail: string
}

defineProps<{
  evaluation: TrainingEvaluation
  actionSteps: string[]
  stageRows: TrainingStageRow[]
  diagnosisNotes: string[]
  coachTips: string[]
  nextAction: TrainingNextAction
}>()
</script>

<template>
  <view class="feedback-overview">
    <view class="feedback-result-card" :class="`feedback-result-card--${evaluation.tone}`">
      <text class="feedback-result-card__eyebrow">本轮反馈</text>
      <text class="feedback-result-card__title">{{ evaluation.badge }}</text>
      <text class="feedback-result-card__score">当前得分 {{ evaluation.scoreText }}</text>
      <text class="feedback-result-card__desc">{{ evaluation.detail }}</text>
    </view>

    <view class="feedback-next-card">
      <text class="feedback-next-card__eyebrow">下一步</text>
      <text class="feedback-next-card__title">{{ nextAction.label }}</text>
      <text class="feedback-next-card__desc">{{ nextAction.detail }}</text>
    </view>
  </view>
  <view v-if="actionSteps.length" class="feedback-card">
    <text class="feedback-card__title">识别动作步骤</text>
    <view class="feedback-step-list">
      <view v-for="(item, index) in actionSteps" :key="`${item}-${index}`" class="feedback-step-item">
        <text class="feedback-step-item__index">{{ String(index + 1).padStart(2, '0') }}</text>
        <text class="feedback-step-item__text">{{ item }}</text>
      </view>
    </view>
  </view>

  <view v-if="stageRows.length" class="feedback-card">
    <text class="feedback-card__title">阶段对比</text>
    <view class="feedback-stage-list">
      <view v-for="item in stageRows" :key="item.key" class="feedback-stage-card">
        <view class="feedback-stage-card__top">
          <text class="feedback-stage-card__title">{{ item.title }}</text>
          <text
            class="feedback-stage-card__gap"
            :class="{
              'feedback-stage-card__gap--positive': item.gapText.startsWith('+'),
              'feedback-stage-card__gap--negative':
                !item.gapText.startsWith('+') && item.gapText !== '0'
            }"
          >
            {{ item.gapText }}
          </text>
        </view>
        <text class="feedback-stage-card__meta">
          你的得分 {{ item.userScoreText }} · 参考 {{ item.standardScoreText }}
        </text>
        <text class="feedback-stage-card__desc">{{ item.suggestion }}</text>
      </view>
    </view>
  </view>
  <view v-if="diagnosisNotes.length" class="feedback-card">
    <text class="feedback-card__title">安全提醒</text>
    <view class="feedback-note-list">
      <view v-for="item in diagnosisNotes" :key="item" class="feedback-note-item">
        <text class="feedback-note-item__dot" />
        <text class="feedback-note-item__text">{{ item }}</text>
      </view>
    </view>
  </view>
  <view v-if="coachTips.length" class="feedback-card feedback-card--accent">
    <text class="feedback-card__title">训练建议</text>
    <view class="feedback-tip-list">
      <view v-for="(item, index) in coachTips" :key="item" class="feedback-tip-item">
        <text class="feedback-tip-item__index">{{ String(index + 1).padStart(2, '0') }}</text>
        <text class="feedback-tip-item__text">{{ item }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../../../_components/mobile-ios.scss' as ios;

.feedback-overview {
  display: grid;
  gap: 16rpx;
  margin-top: 18rpx;
}

.feedback-result-card,
.feedback-next-card,
.feedback-card {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 28rpx);

  padding: 24rpx;
}

.feedback-result-card {
  background:
    linear-gradient(150deg, rgba(8, 70, 237, 0.14), rgba(109, 170, 255, 0.1) 54%, rgba(255, 255, 255, 0.96));
}

.feedback-result-card--success {
  background:
    linear-gradient(150deg, rgba(8, 70, 237, 0.14), rgba(34, 197, 94, 0.1) 54%, rgba(255, 255, 255, 0.96));
}

.feedback-result-card--warning {
  background:
    linear-gradient(150deg, rgba(8, 70, 237, 0.14), rgba(245, 158, 11, 0.12) 54%, rgba(255, 255, 255, 0.96));
}

.feedback-next-card {
  background: rgba(248, 250, 252, 0.92);
}

.feedback-card {
  margin-top: 18rpx;
  background: rgba(255, 255, 255, 0.96);
}
.feedback-card--accent {
  background: linear-gradient(180deg, rgba(8, 70, 237, 0.06), rgba(121, 223, 255, 0.08));
}

.feedback-result-card__eyebrow,
.feedback-result-card__title,
.feedback-result-card__score,
.feedback-result-card__desc,
.feedback-next-card__eyebrow,
.feedback-next-card__title,
.feedback-next-card__desc,
.feedback-card__title,
.feedback-step-item__index,
.feedback-step-item__text,
.feedback-stage-card__title,
.feedback-stage-card__gap,
.feedback-stage-card__meta,
.feedback-stage-card__desc,
.feedback-note-item__text,
.feedback-tip-item__index,
.feedback-tip-item__text {
  display: block;
}

.feedback-result-card__eyebrow,
.feedback-next-card__eyebrow,
.feedback-step-item__index {
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  text-transform: uppercase;
  color: #7d8ba5;
}

.feedback-result-card__title,
.feedback-next-card__title,
.feedback-card__title,
.feedback-stage-card__title {
  margin-top: 12rpx;
  font-size: 30rpx;
  font-weight: 700;
  color: #10223d;
}

.feedback-result-card__score {
  margin-top: 12rpx;
  font-size: 26rpx;
  font-weight: 800;
  color: #0d48ef;
}

.feedback-result-card__desc,
.feedback-next-card__desc,
.feedback-stage-card__meta,
.feedback-stage-card__desc,
.feedback-note-item__text,
.feedback-tip-item__text {
  margin-top: 12rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: #64748b;
}

.feedback-step-list,
.feedback-stage-list,
.feedback-note-list,
.feedback-tip-list {
  display: grid;
  gap: 14rpx;
  margin-top: 16rpx;
}

.feedback-step-item {
  display: flex;
  gap: 16rpx;
  align-items: flex-start;
  padding: 20rpx;
  border-radius: 24rpx;
  background: rgba(248, 250, 252, 0.92);
}

.feedback-step-item__index {
  color: #2453ff;
}

.feedback-step-item__text {
  flex: 1;
  min-width: 0;
  font-size: 22rpx;
  line-height: 1.68;
  color: #10223d;
}

.feedback-stage-card {
  padding: 22rpx;
  border-radius: 24rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.06);
  background: rgba(248, 250, 252, 0.9);
}

.feedback-stage-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.feedback-stage-card__gap {
  flex: none;
  min-width: 90rpx;
  padding: 10rpx 14rpx;
  border-radius: 999rpx;
  background: rgba(148, 163, 184, 0.16);
  font-size: 22rpx;
  font-weight: 800;
  text-align: center;
  color: #64748b;
}

.feedback-stage-card__gap--positive {
  background: rgba(14, 165, 233, 0.12);
  color: #0284c7;
}

.feedback-stage-card__gap--negative {
  background: rgba(239, 68, 68, 0.12);
  color: #dc2626;
}

.feedback-note-item,
.feedback-tip-item {
  display: flex;
  align-items: flex-start;
  gap: 14rpx;
}

.feedback-note-item__dot {
  flex: none;
  width: 10rpx;
  height: 10rpx;
  margin-top: 12rpx;
  border-radius: 999rpx;
  background: #2453ff;
}

.feedback-tip-item__index {
  flex: none;
  min-width: 44rpx;
  color: #2453ff;
}

.feedback-tip-item__text {
  flex: 1;
  min-width: 0;
  color: #10223d;
}
</style>
