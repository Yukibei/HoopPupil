<script setup lang="ts">
import { computed } from 'vue'

interface ComparisonRow {
  label: string
  homeValue: string
  awayValue: string
  homePct: string
  awayPct: string
}

const props = defineProps<{
  comparisonRows: ComparisonRow[]
  paceValue: string
  maxLeadValue: string
  avgGapValue: string
  homeTeamLabel: string
  awayTeamLabel: string
  loading: boolean
  hasReliableLiveStats: boolean
}>()

const emit = defineEmits<{
  (event: 'open-stats'): void
}>()

const summaryCards = computed(() => [
  { label: '总得分', value: props.paceValue, hint: '实时比分同步' },
  { label: '当前分差', value: props.maxLeadValue, hint: '按当前比分计算' },
  { label: '同步球员', value: props.avgGapValue, hint: 'boxscore 覆盖' }
])

const liveStatsStateTitle = computed(() => {
  if (props.loading) {
    return '统计同步中'
  }

  return props.hasReliableLiveStats ? '实时统计已接入' : '等待实时统计源'
})

const liveStatsStateDesc = computed(() => {
  if (props.loading) {
    return '正在刷新比分、球员箱分与讨论数据，请稍候。'
  }

  if (props.hasReliableLiveStats) {
    return `当前页已按 ${props.homeTeamLabel} vs ${props.awayTeamLabel} 的实时比分与 boxscore 刷新，下方保留真实同步到的关键统计对比。`
  }

  return '分节概览和比赛走势需要后端提供真实逐节/逐回合同步数据；在真实数据接入前，这里不再展示前端推导结果。'
})
</script>

<template>
  <view class="match-stats-page">
    <view class="match-stats-overview">
      <view class="match-stats-overview__head">
        <view class="match-stats-overview__copy">
          <text class="match-stats-page__title">统计</text>
          <text class="match-stats-page__meta">Game Data Hub</text>
        </view>
        <button class="match-stats-overview__action" @tap="emit('open-stats')">联赛数据</button>
      </view>

      <view class="match-stats-overview__cards">
        <view v-for="item in summaryCards" :key="item.label" class="match-stats-summary">
          <text class="match-stats-summary__label">{{ item.label }}</text>
          <text class="match-stats-summary__value">{{ item.value }}</text>
          <text class="match-stats-summary__hint">{{ item.hint }}</text>
        </view>
      </view>
    </view>

    <view class="match-stats-card">
      <view class="match-stats-card__head">
        <view>
          <text class="match-stats-card__title">实时统计状态</text>
          <text class="match-stats-card__meta">Live Sync Status</text>
        </view>
      </view>

      <view class="match-stats-state-card">
        <text class="match-stats-state-card__title">{{ liveStatsStateTitle }}</text>
        <text class="match-stats-state-card__desc">{{ liveStatsStateDesc }}</text>
      </view>
    </view>

    <view class="match-stats-card">
      <view class="match-stats-card__head">
        <view>
          <text class="match-stats-card__title">关键统计对比</text>
          <text class="match-stats-card__meta">{{ `${props.homeTeamLabel} vs ${props.awayTeamLabel}` }}</text>
        </view>
      </view>

      <view class="match-compare-card">
        <view v-for="item in comparisonRows" :key="item.label" class="match-compare-row">
          <view class="match-compare-row__top">
            <text class="match-compare-row__value">{{ item.homeValue }}</text>
            <text class="match-compare-row__label">{{ item.label }}</text>
            <text class="match-compare-row__value match-compare-row__value--away">{{ item.awayValue }}</text>
          </view>
          <view class="match-compare-row__bars">
            <view class="match-compare-row__bar-shell">
              <view class="match-compare-row__bar match-compare-row__bar--home" :style="{ width: item.homePct }" />
            </view>
            <view class="match-compare-row__divider" />
            <view class="match-compare-row__bar-shell match-compare-row__bar-shell--away">
              <view class="match-compare-row__bar match-compare-row__bar--away" :style="{ width: item.awayPct }" />
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.match-stats-page,
.match-stats-overview__head,
.match-stats-overview__cards,
.match-stats-card__head,
.match-compare-row__top,
.match-compare-row__bars {
  display: flex;
}

.match-stats-page {
  margin-top: 30rpx;
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.match-stats-page__title,
.match-stats-page__meta,
.match-stats-summary__label,
.match-stats-summary__value,
.match-stats-summary__hint,
.match-stats-card__title,
.match-stats-card__meta,
.match-stats-state-card__title,
.match-stats-state-card__desc,
.match-compare-row__value,
.match-compare-row__label {
  display: block;
}

.match-stats-overview,
.match-stats-card {
  padding: 24rpx;
  border-radius: 32rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 34rpx rgba(0, 47, 167, 0.05);
}

.match-stats-overview {
  background: linear-gradient(180deg, #ffffff, #f8fbff);
}

.match-stats-overview__head,
.match-stats-card__head,
.match-compare-row__top {
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
}

.match-stats-page__title,
.match-stats-card__title {
  font-size: 28rpx;
  font-weight: 900;
  color: #20242d;
}

.match-stats-page__meta,
.match-stats-card__meta {
  margin-top: 6rpx;
  font-size: 14rpx;
  color: #98a1b3;
}

.match-stats-overview__copy {
  flex: 1;
  min-width: 0;
}

.match-stats-overview__action {
  margin-left: auto;
  min-width: 124rpx;
  min-height: 58rpx;
  padding: 0 22rpx;
  border: none;
  border-radius: 999rpx;
  background: #5a73d8;
  color: #ffffff;
  font-size: 17rpx;
  font-weight: 900;
  display: flex;
  align-items: center;
  justify-content: center;
}

.match-stats-overview__action::after {
  border: none;
}

.match-stats-overview__cards {
  gap: 12rpx;
  margin-top: 18rpx;
}

.match-stats-summary {
  flex: 1;
  min-width: 0;
  padding: 18rpx;
  border-radius: 24rpx;
  background: linear-gradient(180deg, #f5f8ff, #edf2ff);
}

.match-stats-summary__label {
  font-size: 14rpx;
  color: #7d8a9b;
}

.match-stats-summary__value {
  margin-top: 10rpx;
  font-size: 28rpx;
  font-weight: 900;
  color: #182032;
}

.match-stats-summary__hint {
  margin-top: 8rpx;
  font-size: 14rpx;
  color: #5a73d8;
}

.match-stats-state-card,
.match-compare-card {
  margin-top: 16rpx;
  padding: 20rpx;
  border-radius: 28rpx;
  background: linear-gradient(180deg, #f8fafc, #f1f5fb);
}

.match-stats-state-card__title {
  font-size: 24rpx;
  font-weight: 900;
  color: #20242d;
}

.match-stats-state-card__desc {
  margin-top: 10rpx;
  font-size: 16rpx;
  line-height: 1.7;
  color: #6d778a;
}

.match-compare-row + .match-compare-row {
  margin-top: 18rpx;
}

.match-compare-row__value {
  width: 72rpx;
  font-size: 20rpx;
  font-weight: 900;
  color: #20242d;
}

.match-compare-row__value--away {
  text-align: right;
}

.match-compare-row__label {
  flex: 1;
  text-align: center;
  font-size: 16rpx;
  font-weight: 700;
  color: #677182;
}

.match-compare-row__bars {
  align-items: center;
  gap: 8rpx;
  margin-top: 10rpx;
}

.match-compare-row__bar-shell {
  flex: 1;
  height: 10rpx;
  border-radius: 999rpx;
  background: #e5ebf3;
  overflow: hidden;
}

.match-compare-row__bar-shell--away {
  display: flex;
  justify-content: flex-end;
}

.match-compare-row__bar {
  height: 100%;
  border-radius: 999rpx;
}

.match-compare-row__bar--home {
  background: #5a73d8;
}

.match-compare-row__bar--away {
  background: #d95f3f;
}

.match-compare-row__divider {
  width: 2rpx;
  height: 18rpx;
  border-radius: 999rpx;
  background: #d6dbe5;
}
</style>
