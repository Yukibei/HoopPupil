<script setup lang="ts">
import PoseLabIcon from '../../../_components/PoseLabIcon.vue'

defineProps<{
  hasResult: boolean
  trainingLabel: string
}>()

defineEmits<{
  (event: 'open-report'): void
  (event: 'open-analyze'): void
  (event: 'open-training'): void
}>()
</script>

<template>
  <view class="match-actions-grid">
    <button class="match-action-card" @tap="$emit('open-analyze')">
      <view class="match-action-card__copy">
        <view class="match-action-card__icon-wrap match-action-card__icon-wrap--soft">
          <PoseLabIcon name="arrow" class="match-action-card__icon" />
        </view>
        <view class="match-action-card__meta">
          <text class="match-action-card__title">返回姿态分析</text>
          <text class="match-action-card__desc">Back to Analysis</text>
        </view>
      </view>
    </button>

    <button class="match-action-card match-action-card--primary" :disabled="!hasResult" @tap="$emit('open-report')">
      <view class="match-action-card__copy">
        <view class="match-action-card__icon-wrap">
          <PoseLabIcon name="report" class="match-action-card__icon" />
        </view>
        <view class="match-action-card__meta">
          <text class="match-action-card__title">查看完整分析</text>
          <text class="match-action-card__desc">Full Analysis Report</text>
        </view>
      </view>
    </button>


    <button class="match-action-card" @tap="$emit('open-training')">
      <view class="match-action-card__copy">
        <view class="match-action-card__icon-wrap match-action-card__icon-wrap--soft">
          <PoseLabIcon name="train" class="match-action-card__icon" />
        </view>
        <view class="match-action-card__meta">
          <text class="match-action-card__title">{{ `进入${trainingLabel}` }}</text>
          <text class="match-action-card__desc">Correction Training</text>
        </view>
      </view>
    </button>
  </view>
</template>

<style scoped lang="scss">
@use '../../../../_components/mobile-ios.scss' as ios;

.match-actions-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  align-items: stretch;
  gap: 12rpx;
  margin-top: 16rpx;
}

.match-action-card {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 28rpx);
  @include ios.press-feedback();

  display: flex;
  width: 100%;
  min-width: 0;
  min-height: 168rpx;
  height: 100%;
  box-sizing: border-box;
  align-items: stretch;
  justify-content: center;
  padding: 18rpx 16rpx;
  background: rgba(255, 255, 255, 0.96);
  text-align: left;
}

.match-action-card::after {
  border: none;
}

.match-action-card--primary {
  background: linear-gradient(135deg, #3251c5 0%, #5c79e6 100%);
  color: #ffffff;
}

.match-action-card__copy {
  display: grid;
  grid-template-rows: 56rpx minmax(72rpx, 1fr);
  align-content: start;
  justify-items: center;
  width: 100%;
  height: 100%;
  gap: 12rpx;
}

.match-action-card__icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
  border-radius: 16rpx;
  background: rgba(255, 255, 255, 0.18);
  color: currentColor;
  flex: none;
}

.match-action-card__icon-wrap--soft {
  background: rgba(50, 81, 197, 0.08);
  color: #3251c5;
}

.match-action-card__icon {
  font-size: 24rpx;
}

.match-action-card__meta {
  display: flex;
  min-height: 72rpx;
  width: 100%;
  flex-direction: column;
  justify-content: center;
  align-self: stretch;
}

.match-action-card__title,
.match-action-card__desc {
  display: block;
}

.match-action-card__title {
  font-size: 18rpx;
  line-height: 1.35;
  font-weight: 800;
  text-align: center;
  color: inherit;
}

.match-action-card__desc {
  margin-top: 4rpx;
  font-size: 14rpx;
  line-height: 1.4;
  letter-spacing: 1rpx;
  text-transform: uppercase;
  text-align: center;
  color: rgba(89, 92, 93, 0.8);
}

.match-action-card--primary .match-action-card__desc {
  color: rgba(255, 255, 255, 0.72);
}

.match-action-card[disabled] {
  opacity: 0.44;
  box-shadow: none;
}

@media (max-width: 720rpx) {
  .match-actions-grid {
    grid-template-columns: 1fr;
  }

  .match-action-card {
    min-height: 132rpx;
  }

  .match-action-card__copy {
    grid-template-columns: 56rpx minmax(0, 1fr);
    grid-template-rows: none;
    align-items: center;
    justify-items: start;
  }

  .match-action-card__meta {
    min-height: 0;
  }

  .match-action-card__title,
  .match-action-card__desc {
    text-align: left;
  }
}
</style>

