<script setup lang="ts">
import type { BasketballPkPlayerCard, BasketballPkSummaryCard } from '../../../../utils/basketball/pk.js'

defineProps<{
  playerCards: [BasketballPkPlayerCard, BasketballPkPlayerCard]
  summaryCards: BasketballPkSummaryCard[]
  hasComparablePair: boolean
}>()

const resolveInitial = (name: string) => name.slice(0, 1) || '球'
</script>

<template>
  <view class="pk-hero-board" :class="{ 'pk-hero-board--empty': !hasComparablePair }">
    <template v-if="hasComparablePair">
      <view class="pk-hero-board__stage">
        <view
          v-for="card in playerCards"
          :key="card.key"
          class="pk-hero-board__player"
          :class="`pk-hero-board__player--${card.key}`"
        >
          <view class="pk-hero-board__player-head">
            <view class="pk-hero-board__avatar">
              <image
                v-if="card.avatarUrl"
                class="pk-hero-board__avatar-image"
                :src="card.avatarUrl"
                mode="aspectFill"
              />
              <text v-else class="pk-hero-board__avatar-text">{{ resolveInitial(card.playerName) }}</text>
            </view>

            <view class="pk-hero-board__copy">
              <text class="pk-hero-board__eyebrow">{{ card.key === 'playerA' ? '球员 A' : '球员 B' }}</text>
              <text class="pk-hero-board__name">{{ card.playerName }}</text>
              <text class="pk-hero-board__meta">{{ card.teamName }} / {{ card.positionLabel }}</text>
            </view>
          </view>

          <view class="pk-hero-board__content">
            <text class="pk-hero-board__headline">{{ card.headlineText }}</text>
            <text class="pk-hero-board__subline">{{ card.metaText }}</text>
          </view>
        </view>

        <view class="pk-hero-board__vs">
          <view class="pk-hero-board__vs-ring">
            <text class="pk-hero-board__vs-label">VS</text>
          </view>
        </view>
      </view>

      <view class="pk-hero-board__summary">
        <view
          v-for="item in summaryCards"
          :key="item.key"
          class="pk-hero-board__summary-card"
          :class="`pk-hero-board__summary-card--${item.key}`"
        >
          <text class="pk-hero-board__summary-label">{{ item.label }}</text>
          <text class="pk-hero-board__summary-value">{{ item.value }}</text>
          <text class="pk-hero-board__summary-detail">{{ item.detail }}</text>
        </view>
      </view>
    </template>

    <view v-else class="pk-hero-board__placeholder">
      <text class="pk-hero-board__placeholder-title">先选出两名球员</text>
      <text class="pk-hero-board__placeholder-copy">
        这一页会优先给出对位胜负感和关键差值，不做复杂雷达图堆叠。
      </text>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../../_components/mobile-ios.scss' as ios;

.pk-hero-board,
.pk-hero-board__summary-card,
.pk-hero-board__placeholder {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 28rpx);
}

.pk-hero-board {
  width: 100%;
  max-width: 100%;
  overflow: hidden;
  box-sizing: border-box;
  padding: 24rpx;
  background:
    radial-gradient(circle at top center, rgba(52, 120, 246, 0.14), transparent 42%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.94), rgba(245, 248, 255, 0.9));
}

.pk-hero-board--empty {
  padding: 0;
  background: transparent;
  border: 0;
  box-shadow: none;
}

.pk-hero-board__stage {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18rpx;
}

.pk-hero-board__player {
  position: relative;
  min-width: 0;
  min-height: 280rpx;
  padding: 24rpx 22rpx;
  border-radius: 24rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.42);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.1)),
    rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(18rpx) saturate(150%);
  -webkit-backdrop-filter: blur(18rpx) saturate(150%);
  box-shadow:
    inset 0 2rpx 0 rgba(255, 255, 255, 0.18),
    0 14rpx 28rpx rgba(15, 23, 42, 0.12);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.pk-hero-board__player--playerA {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.1)),
    rgba(255, 255, 255, 0.16);
}

.pk-hero-board__player-head {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.pk-hero-board__avatar {
  width: 88rpx;
  height: 88rpx;
  border-radius: 24rpx;
  overflow: hidden;
  border: 2rpx solid rgba(52, 120, 246, 0.12);
  background: rgba(52, 120, 246, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.pk-hero-board__avatar-image {
  width: 100%;
  height: 100%;
}

.pk-hero-board__avatar-text,
.pk-hero-board__eyebrow,
.pk-hero-board__name,
.pk-hero-board__meta,
.pk-hero-board__headline,
.pk-hero-board__subline,
.pk-hero-board__vs-label,
.pk-hero-board__vs-copy,
.pk-hero-board__summary-label,
.pk-hero-board__summary-value,
.pk-hero-board__summary-detail,
.pk-hero-board__placeholder-title,
.pk-hero-board__placeholder-copy {
  display: block;
}

.pk-hero-board__avatar-text {
  font-size: 36rpx;
  font-weight: 800;
  color: var(--shell-accent, #3478f6);
}

.pk-hero-board__copy {
  min-width: 0;
  flex: 1;
}

.pk-hero-board__eyebrow {
  font-size: 20rpx;
  font-weight: 700;
  color: var(--shell-text-muted, #6b7280);
}

.pk-hero-board__name {
  margin-top: 8rpx;
  font-size: 30rpx;
  font-weight: 800;
  line-height: 1.2;
  color: var(--shell-text-strong, #111827);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pk-hero-board__meta,
.pk-hero-board__summary-detail,
.pk-hero-board__placeholder-copy {
  margin-top: 8rpx;
  font-size: 21rpx;
  line-height: 1.7;
  color: var(--shell-text-body, #475569);
}

.pk-hero-board__meta {
  min-height: 72rpx;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.pk-hero-board__content {
  display: flex;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  justify-content: flex-end;
}

.pk-hero-board__headline,
.pk-hero-board__summary-value {
  margin-top: 18rpx;
  font-size: 40rpx;
  font-weight: 800;
  line-height: 1.1;
  color: var(--shell-text-strong, #111827);
}

.pk-hero-board__headline {
  min-height: 88rpx;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.pk-hero-board__subline {
  margin-top: 10rpx;
  min-height: 72rpx;
  font-size: 21rpx;
  line-height: 1.7;
  color: var(--shell-text-body, #475569);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.pk-hero-board__vs {
  display: none;
}

.pk-hero-board__vs-ring {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100rpx;
  height: 100rpx;
  border-radius: 999rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.32);
  background:
    linear-gradient(135deg, rgba(15, 23, 42, 0.22), rgba(15, 23, 42, 0.1)),
    rgba(255, 255, 255, 0.08);
  box-shadow:
    inset 0 2rpx 0 rgba(255, 255, 255, 0.18),
    0 18rpx 34rpx rgba(15, 23, 42, 0.18);
  backdrop-filter: blur(22rpx) saturate(160%);
  -webkit-backdrop-filter: blur(22rpx) saturate(160%);
}

.pk-hero-board__vs-label {
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: rgba(255, 255, 255, 0.96);
  text-shadow: 0 4rpx 16rpx rgba(15, 23, 42, 0.38);
}

.pk-hero-board__vs-copy {
  margin-top: 10rpx;
  font-size: 18rpx;
  line-height: 1.4;
  color: rgba(15, 23, 42, 0.72);
  text-align: center;
}

.pk-hero-board__summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12rpx;
  margin-top: 16rpx;
}

.pk-hero-board__summary-card {
  min-width: 0;
  padding: 20rpx 18rpx;
  background: rgba(255, 255, 255, 0.82);
  box-sizing: border-box;
}

.pk-hero-board__summary-card--trend {
  background: rgba(15, 23, 42, 0.9);
  border-color: rgba(15, 23, 42, 0.9);
}

.pk-hero-board__summary-card--trend .pk-hero-board__summary-label,
.pk-hero-board__summary-card--trend .pk-hero-board__summary-value,
.pk-hero-board__summary-card--trend .pk-hero-board__summary-detail {
  color: #ffffff;
}

.pk-hero-board__summary-label {
  font-size: 20rpx;
  color: var(--shell-text-muted, #6b7280);
}

.pk-hero-board__placeholder {
  padding: 24rpx;
  background: rgba(255, 255, 255, 0.9);
}

.pk-hero-board__placeholder-title {
  font-size: 28rpx;
  font-weight: 800;
  color: var(--shell-text-strong, #111827);
}

@media (min-width: 720rpx) {
  .pk-hero-board__stage {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .pk-hero-board__vs {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: center;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
  }

  .pk-hero-board__summary {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>

