<script setup lang="ts">
import type {
  NormalizedMarketVerifyCandidate,
  NormalizedMarketVerifyFeature,
  NormalizedMarketVerifyResult
} from '../../../../utils/market/types'

interface InsightGroup {
  key: string
  title: string
  tone: 'safe' | 'info' | 'danger'
  items: string[]
}

defineProps<{
  result: NormalizedMarketVerifyResult
  resultFacts: Array<{ label: string; value: string }>
  featureBars: NormalizedMarketVerifyFeature[]
  candidateCards: NormalizedMarketVerifyCandidate[]
  insightGroups: InsightGroup[]
}>()
</script>

<template>
  <section class="verify-result">
    <view class="verify-result__card" :class="`verify-result__card--${result.verdictTone}`">
      <view class="verify-result__head">
        <view class="verify-result__copy">
          <text class="verify-result__eyebrow">鉴定结果</text>
          <text class="verify-result__title">{{ result.verdictLabel }}</text>
          <text class="verify-result__desc">{{ result.authenticitySummary }}</text>
          <text class="verify-result__meta">{{ result.brand }} · {{ result.series }} · {{ result.styleCode }}</text>
        </view>
        <view class="verify-result__score">
          <text class="verify-result__score-value">{{ result.confidenceText }}</text>
          <text class="verify-result__score-label">可信度</text>
        </view>
      </view>

      <view class="verify-result__facts">
        <view v-for="item in resultFacts" :key="item.label" class="verify-result__fact">
          <text class="verify-result__fact-label">{{ item.label }}</text>
          <text class="verify-result__fact-value">{{ item.value }}</text>
        </view>
      </view>

      <view v-if="featureBars.length" class="verify-result__bars">
        <view v-for="item in featureBars" :key="item.name" class="verify-result__bar-item">
          <view class="verify-result__bar-copy">
            <text>{{ item.name }}</text>
            <text>{{ item.scoreText }}</text>
          </view>
          <view class="verify-result__bar-track">
            <view class="verify-result__bar-fill" :style="{ width: item.scoreText }" />
          </view>
        </view>
      </view>
    </view>

    <view v-if="insightGroups.length" class="verify-insight-grid">
      <view v-for="group in insightGroups" :key="group.key" class="verify-insight-card" :class="`verify-insight-card--${group.tone}`">
        <text class="verify-insight-card__title">{{ group.title }}</text>
        <text v-for="item in group.items" :key="item" class="verify-insight-card__item">{{ item }}</text>
      </view>
    </view>

    <view v-if="candidateCards.length" class="verify-candidate-row">
      <view v-for="(item, index) in candidateCards" :key="`${item.brand}-${item.styleName}-${index}`" class="verify-candidate-card">
        <text class="verify-candidate-card__rank">Top {{ index + 1 }}</text>
        <text class="verify-candidate-card__name">{{ item.styleName }}</text>
        <text class="verify-candidate-card__brand">{{ item.brand }}</text>
        <text class="verify-candidate-card__label">{{ item.label }}</text>
      </view>
    </view>
  </section>
</template>

<style scoped lang="scss">
.verify-result,
.verify-result__head,
.verify-result__facts,
.verify-result__bar-copy {
  display: flex;
}

.verify-result {
  margin-top: 24rpx;
}

.verify-result__eyebrow,
.verify-result__title,
.verify-result__desc,
.verify-result__meta,
.verify-result__score-value,
.verify-result__score-label,
.verify-result__fact-label,
.verify-result__fact-value,
.verify-insight-card__title,
.verify-insight-card__item,
.verify-candidate-card__rank,
.verify-candidate-card__name,
.verify-candidate-card__brand,
.verify-candidate-card__label {
  display: block;
}

.verify-result__eyebrow {
  font-family: var(--app-display-font, 'Space Grotesk', sans-serif);
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 5rpx;
  color: #3251c5;
}

.verify-result__card {
  overflow: hidden;
  padding: 30rpx;
  border-radius: 40rpx;
  background: #ffffff;
}

.verify-result__card--safe { border: 2rpx solid rgba(34, 197, 94, 0.14); }
.verify-result__card--warn { border: 2rpx solid rgba(245, 158, 11, 0.16); }
.verify-result__card--danger { border: 2rpx solid rgba(239, 68, 68, 0.16); }

.verify-result__head,
.verify-result__facts,
.verify-result__bar-copy {
  align-items: center;
  justify-content: space-between;
}

.verify-result__head {
  align-items: flex-start;
  gap: 20rpx;
  flex-direction: column;
}

.verify-result__copy,
.verify-result__score,
.verify-result__fact,
.verify-insight-card,
.verify-candidate-card {
  min-width: 0;
}

.verify-result__title { margin-top: 10rpx; font-size: 40rpx; line-height: 1.18; font-weight: 900; color: #10223d; }
.verify-result__desc,
.verify-insight-card__item,
.verify-candidate-card__label { margin-top: 8rpx; font-size: 20rpx; line-height: 1.58; color: #595c5d; }
.verify-result__meta { margin-top: 12rpx; font-size: 20rpx; line-height: 1.5; font-weight: 700; color: #3251c5; word-break: break-word; }
.verify-result__score {
  display: flex;
  align-items: baseline;
  gap: 12rpx;
  text-align: left;
}

.verify-result__score-value { font-family: var(--app-display-font, 'Space Grotesk', sans-serif); font-size: 42rpx; font-weight: 900; color: #3251c5; }
.verify-result__score-label,
.verify-result__fact-label,
.verify-candidate-card__rank { margin-top: 6rpx; font-size: 18rpx; font-weight: 700; color: #7a879a; }

.verify-result__facts {
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 22rpx;
}

.verify-result__fact,
.verify-insight-card,
.verify-candidate-card {
  background: #ffffff;
  box-shadow: 0 20rpx 40rpx rgba(0, 47, 167, 0.06);
}

.verify-result__fact {
  width: calc(50% - 6rpx);
  min-height: 120rpx;
  padding: 20rpx;
  border-radius: 24rpx;
  box-sizing: border-box;
}

.verify-result__fact-value,
.verify-insight-card__title,
.verify-candidate-card__name { margin-top: 8rpx; font-size: 22rpx; line-height: 1.45; font-weight: 800; color: #10223d; word-break: break-word; }

.verify-result__bars { margin-top: 22rpx; }
.verify-result__bar-item + .verify-result__bar-item { margin-top: 14rpx; }
.verify-result__bar-copy { font-size: 20rpx; font-weight: 700; color: #10223d; }
.verify-result__bar-track { height: 12rpx; margin-top: 8rpx; border-radius: 999rpx; background: #e6e8ea; overflow: hidden; }
.verify-result__bar-fill { height: 100%; border-radius: inherit; background: linear-gradient(135deg, #3251c5, #79dfff); }

.verify-insight-grid,
.verify-candidate-row {
  display: grid;
  gap: 16rpx;
}

.verify-insight-grid {
  grid-template-columns: minmax(0, 1fr);
  margin-top: 20rpx;
}

.verify-candidate-row {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-top: 16rpx;
}

.verify-insight-card,
.verify-candidate-card {
  padding: 22rpx;
  border-radius: 28rpx;
  box-sizing: border-box;
}

.verify-insight-card--safe { background: rgba(220, 252, 231, 0.88); }
.verify-insight-card--info { background: rgba(239, 246, 255, 0.96); }
.verify-insight-card--danger { background: rgba(254, 242, 242, 0.96); }
.verify-insight-card__item + .verify-insight-card__item { margin-top: 10rpx; }
.verify-candidate-card__brand { margin-top: 8rpx; font-size: 20rpx; line-height: 1.45; font-weight: 700; color: #3251c5; word-break: break-word; }
</style>
