<script setup lang="ts">
import type { NormalizedBasketballPlayer } from '../../../utils/basketball/types.js'
import type { BasketballPkPlayerCard } from '../../../utils/basketball/pk.js'
import BasketballPlayerPicker from './BasketballPlayerPicker.vue'

defineProps<{
  players: NormalizedBasketballPlayer[]
  selectedPlayerIdA: string
  selectedPlayerIdB: string
  playerCards: [BasketballPkPlayerCard, BasketballPkPlayerCard]
  hasComparablePair: boolean
}>()

defineEmits<{
  (event: 'select-player-a', playerId: string): void
  (event: 'select-player-b', playerId: string): void
  (event: 'open-player', playerId: string): void
}>()

const resolveInitial = (name: string) => name.slice(0, 1) || '球'
</script>

<template>
  <view class="pair-stack">
    <view class="selector-card selector-card--player-a">
      <view class="selector-card__head">
        <text class="selector-card__eyebrow">球员 A</text>
        <text class="selector-card__title">{{ playerCards[0].playerName }}</text>
        <text class="selector-card__meta">{{ playerCards[0].teamName }} / {{ playerCards[0].positionLabel }}</text>
      </view>

      <BasketballPlayerPicker
        :players="players"
        :active-player-id="selectedPlayerIdA"
        @select="$emit('select-player-a', $event)"
      />
    </view>

    <view class="selector-card selector-card--player-b">
      <view class="selector-card__head">
        <text class="selector-card__eyebrow">球员 B</text>
        <text class="selector-card__title">{{ playerCards[1].playerName }}</text>
        <text class="selector-card__meta">{{ playerCards[1].teamName }} / {{ playerCards[1].positionLabel }}</text>
      </view>

      <BasketballPlayerPicker
        :players="players"
        :active-player-id="selectedPlayerIdB"
        @select="$emit('select-player-b', $event)"
      />
    </view>
  </view>

  <view v-if="hasComparablePair" class="duel-stage">
    <view
      v-for="card in playerCards"
      :key="card.key"
      class="duel-stage__player"
      :class="`duel-stage__player--${card.key}`"
      @tap="$emit('open-player', card.playerId)"
    >
      <view class="duel-stage__player-head">
        <view class="duel-stage__avatar">
          <image
            v-if="card.avatarUrl"
            class="duel-stage__avatar-image"
            :src="card.avatarUrl"
            mode="aspectFill"
          />
          <text v-else class="duel-stage__avatar-text">{{ resolveInitial(card.playerName) }}</text>
        </view>

        <view class="duel-stage__copy">
          <text class="duel-stage__eyebrow">{{ card.key === 'playerA' ? 'A 面' : 'B 面' }}</text>
          <text class="duel-stage__title">{{ card.playerName }}</text>
          <text class="duel-stage__meta">{{ card.teamName }} / {{ card.positionLabel }}</text>
        </view>
      </view>

      <text class="duel-stage__headline">{{ card.headlineText }}</text>
      <text class="duel-stage__subline">{{ card.metaText }}</text>
      <text class="duel-stage__link">查看球员详情 -&gt;</text>
    </view>

    <view class="duel-stage__vs">
      <view class="duel-stage__vs-ring">
        <text class="duel-stage__vs-label">VS</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.pair-stack,
.duel-stage {
  margin-top: 18rpx;
}

.selector-card,
.duel-stage__player {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 26rpx);

  padding: 24rpx;
  background: var(--surface-card-strong, rgba(255, 255, 255, 0.94));
}

.selector-card + .selector-card {
  margin-top: 16rpx;
}

.selector-card--player-a {
  background: rgba(52, 120, 246, 0.06);
}

.selector-card--player-b {
  background: var(--surface-card-soft, rgba(248, 250, 252, 0.84));
  box-shadow: none;
}

.selector-card__eyebrow,
.selector-card__title,
.selector-card__meta,
.duel-stage__avatar-text,
.duel-stage__eyebrow,
.duel-stage__title,
.duel-stage__meta,
.duel-stage__headline,
.duel-stage__subline,
.duel-stage__link,
.duel-stage__vs-label,
.duel-stage__vs-copy {
  display: block;
}

.selector-card__eyebrow,
.duel-stage__eyebrow {
  @include ios.pill();
}

.selector-card__title,
.duel-stage__title {
  margin-top: 12rpx;
  font-size: 32rpx;
  font-weight: 800;
  line-height: 1.2;
  color: var(--shell-text-strong, #111827);
}

.selector-card__meta,
.duel-stage__meta,
.duel-stage__subline {
  margin-top: 8rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: var(--shell-text-body, #475569);
}

.duel-stage {
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18rpx;
}

.duel-stage__player {
  @include ios.press-feedback();

  position: relative;
  overflow: hidden;
}

.duel-stage__player--playerA {
  background: rgba(52, 120, 246, 0.08);
}

.duel-stage__player--playerB {
  background: rgba(15, 23, 42, 0.04);
  box-shadow: none;
}

.duel-stage__player-head {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.duel-stage__avatar {
  width: 86rpx;
  height: 86rpx;
  border-radius: 22rpx;
  overflow: hidden;
  border: 2rpx solid rgba(52, 120, 246, 0.12);
  background: rgba(52, 120, 246, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.duel-stage__avatar-image {
  width: 100%;
  height: 100%;
}

.duel-stage__avatar-text {
  font-size: 34rpx;
  font-weight: 800;
  color: var(--shell-accent, #3478f6);
}

.duel-stage__copy {
  min-width: 0;
}

.duel-stage__headline {
  margin-top: 18rpx;
  font-size: 40rpx;
  font-weight: 900;
  line-height: 1.08;
  color: var(--shell-text-strong, #111827);
}

.duel-stage__link {
  margin-top: 14rpx;
  font-size: 22rpx;
  font-weight: 700;
  color: var(--shell-accent, #3478f6);
}

.duel-stage__vs {
  position: absolute;
  left: 50%;
  top: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  transform: translate(-50%, -50%);
}

.duel-stage__vs-ring {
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

.duel-stage__vs-label {
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: rgba(255, 255, 255, 0.96);
  text-shadow: 0 4rpx 16rpx rgba(15, 23, 42, 0.38);
}
</style>
