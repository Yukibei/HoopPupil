<script setup lang="ts">
import PoseOverlay from '../../../_components/PoseOverlay.vue'
import PoseLabIcon from '../../../_components/PoseLabIcon.vue'
import type { NormalizedPoseKeypoint } from '../../../../../utils/ai/pose.js'

defineProps<{
  selectedImagePath: string
  hasAnalysis: boolean
  hasKeypoints: boolean
  previewDescription: string
  previewBadge: string
  captureHints: string[]
  keypoints: NormalizedPoseKeypoint[]
  analyzing: boolean
}>()

defineEmits<{
  (event: 'choose-image'): void
  (event: 'submit-training'): void
}>()
</script>

<template>
  <view v-if="selectedImagePath" class="training-preview-card">
    <view class="training-preview-card__head">
      <view class="training-preview-card__copy">
        <text class="training-preview-card__title">训练截图预览</text>
        <text class="training-preview-card__desc">{{ previewDescription }}</text>
      </view>
      <text class="training-preview-card__badge">{{ previewBadge }}</text>
    </view>
    <view class="training-preview-card__media">
      <PoseOverlay v-if="hasAnalysis && hasKeypoints" :image-path="selectedImagePath" :keypoints="keypoints" />
      <image v-else class="training-preview-card__image" :src="selectedImagePath" mode="aspectFit" />
    </view>
  </view>
  <view v-else class="training-empty-card">
    <PoseLabIcon name="camera" class="training-empty-card__icon" />
    <text class="training-empty-card__title">等待上传训练截图</text>
    <text class="training-empty-card__desc">{{ previewDescription }}</text>
  </view>

  <view class="training-hint-grid">
    <view v-for="item in captureHints" :key="item" class="training-hint-card">
      <text class="training-hint-card__label">拍摄提示</text>
      <text class="training-hint-card__text">{{ item }}</text>
    </view>
  </view>

  <view class="training-action-row">
    <button class="training-action training-action--ghost" hover-class="none" @tap="$emit('choose-image')">
      {{ selectedImagePath ? '重新选择截图' : '上传训练截图' }}
    </button>
    <button
      class="training-action"
      hover-class="none"
      :loading="analyzing"
      :disabled="analyzing"
      @tap="$emit('submit-training')"
    >
      {{ analyzing ? '校验中...' : '开始训练校验' }}
    </button>
  </view>
</template>

<style scoped lang="scss">
@use '../../../../_components/mobile-ios.scss' as ios;

.training-preview-card,
.training-empty-card,
.training-hint-card {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 28rpx);
}

.training-preview-card,
.training-empty-card,
.training-hint-grid,
.training-action-row {
  margin-top: 18rpx;
}

.training-preview-card {
  padding: 24rpx;
  background: rgba(255, 255, 255, 0.96);
}

.training-preview-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
}

.training-preview-card__copy {
  flex: 1;
  min-width: 0;
}

.training-preview-card__title,
.training-preview-card__desc,
.training-preview-card__badge,
.training-empty-card__title,
.training-empty-card__desc,
.training-hint-card__label,
.training-hint-card__text {
  display: block;
}

.training-preview-card__title,
.training-empty-card__title {
  font-size: 28rpx;
  font-weight: 700;
  color: #10223d;
}

.training-preview-card__desc,
.training-empty-card__desc,
.training-hint-card__text {
  margin-top: 10rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: #64748b;
}

.training-preview-card__badge,
.training-hint-card__label {
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  text-transform: uppercase;
  color: #7d8ba5;
}

.training-preview-card__badge {
  flex: none;
  padding: 10rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(8, 70, 237, 0.08);
  color: #0d48ef;
}

.training-preview-card__media {
  overflow: hidden;
  margin-top: 18rpx;
  border-radius: 24rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.06);
  background: rgba(248, 250, 252, 0.9);
}

.training-preview-card__image {
  display: block;
  width: 100%;
  height: 560rpx;
  background: rgba(248, 250, 252, 0.9);
}

.training-empty-card {
  padding: 26rpx 24rpx;
  background: rgba(248, 250, 252, 0.9);
  text-align: left;
}

.training-empty-card__icon {
  font-size: 28rpx;
  color: #2453ff;
}

.training-empty-card__title {
  margin-top: 14rpx;
}

.training-hint-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14rpx;
}

.training-hint-card {
  padding: 20rpx;
  background: rgba(248, 250, 252, 0.92);
  box-shadow: none;
}

.training-action-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;
  width: 100%;
  max-width: 620rpx;
  margin-right: auto;
  margin-left: auto;
}

.training-action {
  @include ios.press-feedback();

  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 86rpx;
  padding: 0 24rpx;
  border-radius: 999rpx;
  border: 2rpx solid transparent;
  background: linear-gradient(135deg, #0d48ef, #236dff);
  color: #ffffff;
  font-size: 24rpx;
  font-weight: 700;
  text-align: center;
  box-shadow: 0 12rpx 24rpx rgba(36, 83, 255, 0.16);
}

.training-action::after {
  border: none;
}

.training-action--ghost {
  border-color: rgba(8, 70, 237, 0.12);
  background: rgba(8, 70, 237, 0.08);
  color: #0d48ef;
  box-shadow: none;
}

.training-action[disabled] {
  opacity: 0.44;
  box-shadow: none;
}
</style>
