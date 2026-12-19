<script setup lang="ts">
import { computed } from 'vue'
import type { BasketballShotChartZoneRow } from '../../../utils/basketball/shot-chart.js'

const props = defineProps<{
  zones: BasketballShotChartZoneRow[]
}>()

const zoneListCopy = {
  toneHot: '\u9ad8\u6548',
  toneWarm: '\u7a33\u5b9a',
  toneCold: '\u5f85\u63d0\u5347',
  madeLabel: '\u547d\u4e2d',
  attemptedLabel: '\u51fa\u624b',
  volumeLabel: '\u51fa\u624b\u70ed\u5ea6',
  attemptsUnit: '\u6b21',
  madeUnit: '\u7403',
  emptyText: '\u6682\u65e0\u70ed\u533a\u6570\u636e'
} as const

const maxAttempts = computed(() =>
  props.zones.reduce((maxValue, item) => Math.max(maxValue, item.attemptsValue), 0)
)

const resolveAttemptWidth = (attemptsValue: number) => {
  const ratio = maxAttempts.value > 0 ? attemptsValue / maxAttempts.value : 0
  return `${Math.max(Math.round(ratio * 100), attemptsValue > 0 ? 24 : 10)}%`
}

const resolveToneLabel = (tone: BasketballShotChartZoneRow['tone']) => {
  if (tone === 'hot') {
    return zoneListCopy.toneHot
  }

  if (tone === 'warm') {
    return zoneListCopy.toneWarm
  }

  return zoneListCopy.toneCold
}
</script>

<template>
  <view v-if="zones.length" class="zone-list">
    <view
      v-for="(zone, index) in zones"
      :key="zone.zoneCode"
      class="zone-item"
      :class="`zone-item--${zone.tone}`"
    >
      <view class="zone-item__head">
        <text class="zone-item__rank">{{ String(index + 1).padStart(2, '0') }}</text>
        <view class="zone-item__copy">
          <text class="zone-item__title">{{ zone.zoneName }}</text>
          <text class="zone-item__desc">{{ zoneListCopy.madeLabel }} {{ zone.fgMade }} / {{ zoneListCopy.attemptedLabel }} {{ zone.fgAttempted }}</text>
        </view>
        <view class="zone-item__value-wrap">
          <text class="zone-item__value">{{ zone.fgPct }}</text>
          <text class="zone-item__tag">{{ resolveToneLabel(zone.tone) }}</text>
        </view>
      </view>

      <view class="zone-item__rail">
        <view class="zone-item__rail-fill" :style="{ width: resolveAttemptWidth(zone.attemptsValue) }" />
      </view>

      <view class="zone-item__foot">
        <text class="zone-item__foot-text">{{ zoneListCopy.volumeLabel }} {{ zone.fgAttempted }} {{ zoneListCopy.attemptsUnit }}</text>
        <text class="zone-item__foot-text">{{ zoneListCopy.madeLabel }} {{ zone.fgMade }} {{ zoneListCopy.madeUnit }}</text>
      </view>
    </view>
  </view>

  <view v-else class="zone-empty">
    <text class="zone-empty__text">{{ zoneListCopy.emptyText }}</text>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.zone-list,
.zone-empty {
  margin-top: 18rpx;
}

.zone-item,
.zone-empty {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 26rpx);

  padding: 24rpx;
  background: var(--surface-card-strong, rgba(255, 255, 255, 0.94));
}

.zone-item + .zone-item {
  margin-top: 16rpx;
}

.zone-item__head {
  display: grid;
  grid-template-columns: 56rpx minmax(0, 1fr) auto;
  gap: 16rpx;
  align-items: center;
}

.zone-item__rank,
.zone-item__title,
.zone-item__desc,
.zone-item__value,
.zone-item__tag,
.zone-item__foot-text,
.zone-empty__text {
  display: block;
}

.zone-item__rank {
  width: 56rpx;
  height: 56rpx;
  border-radius: 18rpx;
  background: rgba(15, 23, 42, 0.05);
  font-size: 22rpx;
  font-weight: 800;
  line-height: 56rpx;
  text-align: center;
  color: var(--shell-text-muted, #6b7280);
}

.zone-item__copy {
  min-width: 0;
}

.zone-item__title {
  font-size: 30rpx;
  font-weight: 800;
  color: var(--shell-text-strong, #111827);
}

.zone-item__desc,
.zone-item__foot-text,
.zone-empty__text {
  margin-top: 8rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: var(--shell-text-body, #475569);
}

.zone-item__value-wrap {
  text-align: right;
}

.zone-item__value {
  font-size: 34rpx;
  font-weight: 800;
  line-height: 1.1;
}

.zone-item__tag {
  margin-top: 8rpx;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  font-size: 20rpx;
  font-weight: 700;
}

.zone-item__rail {
  position: relative;
  height: 16rpx;
  margin-top: 20rpx;
  border-radius: 999rpx;
  background: rgba(15, 23, 42, 0.06);
  overflow: hidden;
}

.zone-item__rail-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, rgba(52, 120, 246, 0.52), rgba(52, 120, 246, 0.96));
}

.zone-item__foot {
  display: flex;
  justify-content: space-between;
  gap: 12rpx;
  margin-top: 14rpx;
}

.zone-item__foot-text {
  margin-top: 0;
}

.zone-item--hot {
  border-color: rgba(52, 120, 246, 0.16);
  background: rgba(52, 120, 246, 0.08);
}

.zone-item--hot .zone-item__value,
.zone-item--hot .zone-item__rank {
  color: var(--shell-accent, #3478f6);
}

.zone-item--hot .zone-item__tag {
  background: rgba(52, 120, 246, 0.12);
  color: var(--shell-accent, #3478f6);
}

.zone-item--warm {
  background: var(--surface-card-soft, rgba(248, 250, 252, 0.84));
  box-shadow: none;
}

.zone-item--warm .zone-item__tag {
  background: rgba(15, 23, 42, 0.06);
  color: var(--shell-text-body, #475569);
}

.zone-item--cold {
  box-shadow: none;
}

.zone-item--cold .zone-item__value {
  color: var(--shell-text-muted, #6b7280);
}

.zone-item--cold .zone-item__tag {
  background: rgba(15, 23, 42, 0.05);
  color: var(--shell-text-muted, #6b7280);
}
</style>
