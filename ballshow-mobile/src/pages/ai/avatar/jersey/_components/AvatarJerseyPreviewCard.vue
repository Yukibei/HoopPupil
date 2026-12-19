<script setup lang="ts">
import type {
  AvatarJerseyPreviewModel,
  AvatarJerseySource
} from '../avatar-jersey-directory.js'

defineProps<{
  preview: AvatarJerseyPreviewModel
  source: AvatarJerseySource
}>()
</script>

<template>
  <view class="preview-card">
    <view
      class="preview-card__stage"
      :style="{ background: preview.surfaceGradient, boxShadow: `0 24rpx 48rpx ${preview.shadowColor}` }"
    >
      <view class="preview-card__head">
        <text class="preview-card__badge">{{ preview.heroBadge }}</text>
        <text class="preview-card__style">{{ preview.styleLabel }}</text>
      </view>

      <view class="preview-card__source">
        <image v-if="source.previewImage" class="preview-card__source-image" :src="source.previewImage" mode="aspectFill" />
        <view v-else class="preview-card__source-fallback">{{ preview.fallbackMonogram }}</view>

        <view class="preview-card__source-meta">
          <text class="preview-card__source-title">{{ source.sourceTitle }}</text>
          <text class="preview-card__source-line">{{ preview.sourceLine }}</text>
        </view>
      </view>

      <view class="preview-card__jersey">
        <text class="preview-card__number" :style="{ color: preview.trimColor }">{{ preview.jerseyNumber }}</text>
        <text class="preview-card__name" :style="{ color: preview.accentColor }">{{ preview.playerName }}</text>
        <text class="preview-card__team">{{ preview.teamName }}</text>
      </view>
    </view>

    <view class="summary-grid">
      <view v-for="item in preview.summaryCards" :key="item.label" class="summary-card">
        <text class="summary-card__value">{{ item.value }}</text>
        <text class="summary-card__label">{{ item.label }}</text>
        <text class="summary-card__hint">{{ item.hint }}</text>
      </view>
    </view>

    <view class="palette-row">
      <view v-for="item in preview.paletteCards" :key="item.label" class="palette-card">
        <text class="palette-card__swatch" :style="{ background: item.color }" />
        <view class="palette-card__meta">
          <text class="palette-card__label">{{ item.label }}</text>
          <text class="palette-card__value">{{ item.value }}</text>
        </view>
      </view>
    </view>

    <view class="story-card">
      <text class="story-card__title">成片说明</text>
      <text v-for="item in preview.storyline" :key="item" class="story-card__line">{{ item }}</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../../../_components/mobile-ios.scss' as ios;

.preview-card__stage,
.summary-card,
.palette-card,
.story-card {
  border-radius: 24rpx;
}

.preview-card__stage {
  padding: 26rpx;
  color: #f8fafc;
}

.preview-card__head,
.preview-card__source,
.palette-card {
  display: flex;
  align-items: center;
}

.preview-card__head {
  justify-content: space-between;
  gap: 16rpx;
}

.preview-card__badge,
.preview-card__style,
.preview-card__source-title,
.preview-card__source-line,
.preview-card__name,
.preview-card__team,
.summary-card__value,
.summary-card__label,
.summary-card__hint,
.palette-card__label,
.palette-card__value,
.story-card__title,
.story-card__line {
  display: block;
}

.preview-card__badge,
.preview-card__style {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(248, 250, 252, 0.14);
  font-size: 20rpx;
  font-weight: 700;
}

.preview-card__source {
  gap: 18rpx;
  margin-top: 24rpx;
}

.preview-card__source-image,
.preview-card__source-fallback {
  width: 96rpx;
  height: 96rpx;
  border-radius: 26rpx;
  flex-shrink: 0;
}

.preview-card__source-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.14);
  font-size: 30rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
}

.preview-card__source-title {
  font-size: 28rpx;
  font-weight: 700;
}

.preview-card__source-line {
  margin-top: 10rpx;
  font-size: 22rpx;
  line-height: 1.6;
  opacity: 0.8;
}

.preview-card__jersey {
  margin-top: 28rpx;
  padding: 24rpx;
  border-radius: 28rpx;
  background: rgba(15, 23, 42, 0.2);
  border: 2rpx solid rgba(255, 255, 255, 0.12);
  text-align: center;
}

.preview-card__number {
  font-family: 'DIN Alternate', 'Arial Narrow', sans-serif;
  font-size: 92rpx;
  font-weight: 800;
  line-height: 1;
  text-shadow: 0 8rpx 24rpx rgba(15, 23, 42, 0.18);
}

.preview-card__name {
  margin-top: 12rpx;
  font-size: 34rpx;
  font-weight: 800;
  letter-spacing: 4rpx;
}

.preview-card__team {
  margin-top: 10rpx;
  font-size: 23rpx;
  letter-spacing: 2rpx;
  opacity: 0.8;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14rpx;
  margin-top: 18rpx;
}

.summary-card {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 24rpx);

  padding: 20rpx 18rpx;
  background: var(--surface-card-strong, rgba(255, 255, 255, 0.94));
}

.summary-card__value {
  font-size: 30rpx;
  font-weight: 700;
  color: var(--shell-text-strong, #111827);
}

.summary-card__label {
  margin-top: 8rpx;
  font-size: 21rpx;
  color: var(--shell-text-body, #475569);
}

.summary-card__hint {
  margin-top: 8rpx;
  font-size: 20rpx;
  line-height: 1.5;
  color: var(--shell-text-muted, #6b7280);
}

.palette-row {
  display: grid;
  gap: 14rpx;
  margin-top: 18rpx;
}

.palette-card {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 24rpx);

  gap: 18rpx;
  padding: 22rpx 20rpx;
  background: var(--surface-card-strong, rgba(255, 255, 255, 0.94));
}

.palette-card__swatch {
  width: 28rpx;
  height: 28rpx;
  border-radius: 999rpx;
  flex-shrink: 0;
}

.palette-card__value {
  margin-top: 6rpx;
  font-size: 23rpx;
  line-height: 1.5;
  color: var(--shell-text-body, #475569);
}

.palette-card__label,
.story-card__title {
  font-size: 24rpx;
  font-weight: 600;
  color: var(--shell-text-strong, #111827);
}

.story-card {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 24rpx);

  margin-top: 18rpx;
  padding: 24rpx;
  background: var(--surface-card-strong, rgba(255, 255, 255, 0.94));
}

.story-card__line {
  margin-top: 12rpx;
  font-size: 23rpx;
  line-height: 1.7;
  color: var(--shell-text-body, #475569);
}
</style>
