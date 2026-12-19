<script setup lang="ts">
import type { AvatarJerseyStyleId, AvatarJerseyStyleOption } from '../avatar-jersey-directory.js'

interface InputEventLike {
  detail?: {
    value?: string
  }
}

defineProps<{
  styleOptions: AvatarJerseyStyleOption[]
  selectedStyleId: AvatarJerseyStyleId
  playerName: string
  jerseyNumber: string
  numberPresets: string[]
}>()

const emit = defineEmits<{
  (event: 'select-style', styleId: AvatarJerseyStyleId): void
  (event: 'select-number', value: string): void
  (event: 'change-number', delta: number): void
  (event: 'update-player-name', value: string): void
}>()

const handlePlayerNameInput = (event: Event) => {
  const nextValue = (event as unknown as InputEventLike).detail?.value || ''
  emit('update-player-name', nextValue)
}
</script>

<template>
  <view class="style-grid">
    <view
      v-for="item in styleOptions"
      :key="item.styleId"
      class="style-card"
      :class="[`style-card--${item.styleId}`, { 'style-card--active': item.styleId === selectedStyleId }]"
      @tap="emit('select-style', item.styleId)"
    >
      <view class="style-card__visual">
        <view class="style-card__glow" />
        <view class="style-card__pattern" />
        <view class="style-card__badge-row">
          <text class="style-card__badge">{{ item.badgeText }}</text>
          <text class="style-card__chip">{{ item.styleId === selectedStyleId ? '当前' : '风格' }}</text>
        </view>
        <text class="style-card__title">{{ item.label }}</text>
        <text class="style-card__desc">{{ item.description }}</text>
      </view>
    </view>
  </view>

  <view class="editor-card">
    <view class="editor-card__row">
      <text class="editor-card__label">球衣印字</text>
      <input
        class="name-input"
        :value="playerName"
        maxlength="12"
        placeholder="输入背后印字"
        @input="handlePlayerNameInput"
      />
    </view>

    <view class="editor-card__row editor-card__row--number">
      <view class="editor-card__number-group">
        <text class="editor-card__label">球衣号码</text>
        <view class="number-bar">
          <text class="number-step" @tap="emit('change-number', -1)">-</text>
          <text class="number-value">{{ jerseyNumber }}</text>
          <text class="number-step" @tap="emit('change-number', 1)">+</text>
        </view>
      </view>
    </view>

    <view class="chip-row">
      <text
        v-for="item in numberPresets"
        :key="item"
        class="chip"
        :class="{ 'chip--active': item === jerseyNumber }"
        @tap="emit('select-number', item)"
      >
        {{ item }}
      </text>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../../../_components/mobile-ios.scss' as ios;

.style-grid {
  display: grid;
  gap: 16rpx;
}

.style-card,
.editor-card {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 24rpx);

  overflow: hidden;
  padding: 24rpx;
  background: var(--surface-card-strong, rgba(255, 255, 255, 0.94));
}

.style-card {
  position: relative;
  min-height: 188rpx;
  color: #ffffff;
}

.style-card__visual {
  position: relative;
  z-index: 1;
}

.style-card__glow,
.style-card__pattern {
  position: absolute;
  pointer-events: none;
}

.style-card__glow {
  top: -36rpx;
  right: -28rpx;
  width: 180rpx;
  height: 180rpx;
  border-radius: 999rpx;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.28), transparent 62%);
}

.style-card__pattern {
  right: 16rpx;
  bottom: 16rpx;
  width: 132rpx;
  height: 132rpx;
  opacity: 0.22;
}

.style-card__badge-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.style-card__badge,
.style-card__chip,
.style-card__title,
.style-card__desc,
.editor-card__label {
  display: block;
}

.style-card__badge,
.style-card__chip {
  width: fit-content;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  font-size: 20rpx;
  font-weight: 700;
}

.style-card__badge {
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
}

.style-card__chip {
  background: rgba(10, 26, 78, 0.18);
  color: rgba(255, 255, 255, 0.86);
}

.style-card__title {
  margin-top: 18rpx;
  font-size: 32rpx;
  font-weight: 800;
  line-height: 1.3;
}

.style-card__desc {
  margin-top: 10rpx;
  font-size: 23rpx;
  line-height: 1.62;
  color: rgba(255, 255, 255, 0.84);
}

.style-card--active {
  box-shadow: 0 18rpx 36rpx rgba(52, 120, 246, 0.16);
  transform: translateY(-2rpx);
}

.style-card--game-home {
  background: linear-gradient(135deg, #1d4ed8 0%, #2563eb 42%, #60a5fa 100%);
}

.style-card--game-home .style-card__pattern {
  border-radius: 28rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.28);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0));
  transform: rotate(14deg);
}

.style-card--city-night {
  background: linear-gradient(135deg, #4c1d95 0%, #7c3aed 44%, #ec4899 100%);
}

.style-card--city-night .style-card__pattern {
  border-radius: 999rpx;
  background:
    radial-gradient(circle at center, rgba(255, 255, 255, 0.32) 0, rgba(255, 255, 255, 0) 54%),
    repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.2) 0 10rpx, transparent 10rpx 20rpx);
}

.style-card--retro-classic {
  background: linear-gradient(135deg, #7c2d12 0%, #b45309 46%, #f59e0b 100%);
}

.style-card--retro-classic .style-card__pattern {
  border-radius: 20rpx;
  background:
    linear-gradient(90deg, rgba(255, 244, 214, 0.26) 0 16%, transparent 16% 32%, rgba(255, 244, 214, 0.18) 32% 48%, transparent 48% 64%, rgba(255, 244, 214, 0.22) 64% 80%, transparent 80%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(120, 53, 15, 0));
}

.editor-card {
  margin-top: 18rpx;
}

.editor-card__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
}

.editor-card__row--number {
  justify-content: flex-start;
}

.editor-card__number-group {
  display: flex;
  align-items: center;
  gap: 18rpx;
  flex-wrap: wrap;
}

.editor-card__row + .editor-card__row {
  margin-top: 18rpx;
}

.editor-card__label {
  font-size: 24rpx;
  font-weight: 600;
  color: var(--shell-text-strong, #111827);
}

.name-input,
.number-bar {
  border-radius: 999rpx;
}

.name-input {
  flex: 1;
  min-width: 0;
  height: 76rpx;
  padding: 0 24rpx;
  border: 2rpx solid var(--surface-card-border, rgba(15, 23, 42, 0.08));
  background: var(--surface-card-soft, rgba(248, 250, 252, 0.84));
  font-size: 24rpx;
  color: var(--shell-text-strong, #111827);
}

.number-bar,
.chip-row {
  display: flex;
  align-items: center;
}

.number-bar {
  gap: 22rpx;
}

.number-step,
.number-value,
.chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 64rpx;
  border-radius: 999rpx;
  font-weight: 700;
}

.number-step,
.chip {
  padding: 0 24rpx;
  border: 2rpx solid rgba(52, 120, 246, 0.12);
  background: var(--surface-card-tint, rgba(52, 120, 246, 0.08));
  color: var(--shell-accent, #3478f6);
}

.number-value {
  min-width: 92rpx;
  padding: 0 20rpx;
  background: var(--shell-accent, #3478f6);
  color: #ffffff;
}

.chip-row {
  gap: 14rpx;
  margin-top: 18rpx;
  flex-wrap: wrap;
}

.chip--active {
  border-color: transparent;
  background: var(--shell-accent, #3478f6);
  color: #ffffff;
}
</style>
