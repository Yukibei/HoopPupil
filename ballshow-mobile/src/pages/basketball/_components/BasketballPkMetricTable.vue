<script setup lang="ts">
import type { BasketballPkMetricRow } from '../../../utils/basketball/pk.js'

const props = defineProps<{
  rows: BasketballPkMetricRow[]
  playerAName: string
  playerBName: string
}>()

const parseDisplayNumber = (value: string) => {
  const numericValue = Number(String(value).replace('%', ''))
  return Number.isFinite(numericValue) ? numericValue : 0
}

const resolveBarWidth = (currentText: string, otherText: string) => {
  const currentValue = parseDisplayNumber(currentText)
  const otherValue = parseDisplayNumber(otherText)
  const maxValue = Math.max(currentValue, otherValue, 0)
  const ratio = maxValue > 0 ? currentValue / maxValue : 0
  return `${Math.max(Math.round(ratio * 100), currentValue > 0 ? 28 : 12)}%`
}

const resolveDiffText = (row: BasketballPkMetricRow) => {
  if (row.winner === 'tie') {
    return '双方持平'
  }

  return `${row.winner === 'playerA' ? props.playerAName : props.playerBName} ${row.diffText}`
}
</script>

<template>
  <view v-if="rows.length" class="metric-board">
    <view
      v-for="row in rows"
      :key="row.key"
      class="metric-row"
      :class="`metric-row--${row.winner}`"
    >
      <view class="metric-row__top">
        <text class="metric-row__label">{{ row.label }}</text>
        <text
          class="metric-row__diff"
          :class="{
            'metric-row__diff--a': row.winner === 'playerA',
            'metric-row__diff--b': row.winner === 'playerB',
            'metric-row__diff--tie': row.winner === 'tie'
          }"
        >
          {{ resolveDiffText(row) }}
        </text>
      </view>

      <view class="metric-row__duel">
        <view class="metric-side metric-side--player-a">
          <view class="metric-side__meta">
            <text class="metric-side__name">{{ playerAName }}</text>
            <text class="metric-side__value">{{ row.aText }}</text>
          </view>
          <view class="metric-side__track">
            <view
              class="metric-side__fill metric-side__fill--player-a"
              :style="{ width: resolveBarWidth(row.aText, row.bText) }"
            />
          </view>
        </view>

        <view class="metric-side metric-side--player-b">
          <view class="metric-side__meta">
            <text class="metric-side__name">{{ playerBName }}</text>
            <text class="metric-side__value">{{ row.bText }}</text>
          </view>
          <view class="metric-side__track">
            <view
              class="metric-side__fill metric-side__fill--player-b"
              :style="{ width: resolveBarWidth(row.bText, row.aText) }"
            />
          </view>
        </view>
      </view>
    </view>
  </view>

  <view v-else class="table-empty">
    <text class="table-empty__text">暂无可用对比指标</text>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.metric-board,
.table-empty {
  width: 100%;
  max-width: 100%;
  margin-top: 18rpx;
  box-sizing: border-box;
}

.metric-row,
.table-empty {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 24rpx);

  width: 100%;
  max-width: 100%;
  padding: 22rpx;
  background: var(--surface-card-strong, rgba(255, 255, 255, 0.94));
  box-sizing: border-box;
}

.metric-row + .metric-row {
  margin-top: 14rpx;
}

.metric-row__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12rpx;
}

.metric-row__label,
.metric-row__diff,
.metric-side__name,
.metric-side__value,
.table-empty__text {
  display: block;
}

.metric-row__label {
  min-width: 0;
  flex: 1;
  font-size: 25rpx;
  font-weight: 800;
  color: var(--shell-text-strong, #111827);
}

.metric-row__diff {
  flex: none;
  max-width: 46%;
  padding: 8rpx 14rpx;
  border-radius: 999rpx;
  font-size: 20rpx;
  font-weight: 700;
  text-align: right;
}

.metric-row__diff--a {
  background: rgba(52, 120, 246, 0.12);
  color: var(--shell-accent, #3478f6);
}

.metric-row__diff--b {
  background: rgba(15, 23, 42, 0.07);
  color: var(--shell-text-body, #475569);
}

.metric-row__diff--tie {
  background: rgba(15, 23, 42, 0.05);
  color: var(--shell-text-muted, #6b7280);
}

.metric-row__duel {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14rpx;
  margin-top: 18rpx;
}

.metric-side {
  min-width: 0;
}

.metric-side__meta {
  display: flex;
  justify-content: space-between;
  gap: 10rpx;
  align-items: baseline;
}

.metric-side__name {
  min-width: 0;
  flex: 1;
  font-size: 20rpx;
  color: var(--shell-text-muted, #6b7280);
}

.metric-side__value {
  flex-shrink: 0;
  font-size: 26rpx;
  font-weight: 800;
  color: var(--shell-text-strong, #111827);
}

.metric-side__track {
  height: 16rpx;
  margin-top: 12rpx;
  border-radius: 999rpx;
  background: rgba(15, 23, 42, 0.06);
  overflow: hidden;
}

.metric-side__fill {
  height: 100%;
  border-radius: inherit;
}

.metric-side__fill--player-a {
  background: linear-gradient(90deg, rgba(52, 120, 246, 0.48), rgba(52, 120, 246, 0.96));
}

.metric-side__fill--player-b {
  background: linear-gradient(90deg, rgba(71, 85, 105, 0.4), rgba(71, 85, 105, 0.92));
}

.metric-row--playerA {
  border-color: rgba(52, 120, 246, 0.14);
  background: rgba(52, 120, 246, 0.06);
}

.metric-row--playerB {
  background: var(--surface-card-soft, rgba(248, 250, 252, 0.84));
  box-shadow: none;
}

.table-empty__text {
  font-size: 23rpx;
  line-height: 1.7;
  color: var(--shell-text-body, #475569);
}

@media (min-width: 720rpx) {
  .metric-row__duel {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
