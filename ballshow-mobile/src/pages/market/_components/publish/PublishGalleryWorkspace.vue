<script setup lang="ts">
import MobileActionButton from '../../../_components/MobileActionButton.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'

interface UploadedImage {
  url: string
}

defineProps<{
  firstImage: string
  shoeName: string
  currentBrandLabel: string
  currentConditionLabel: string
  priceText: string
  uploadedImages: UploadedImage[]
  remainingImageCount: number
  uploading: boolean
}>()

defineEmits<{
  (event: 'choose'): void
  (event: 'remove', url: string): void
}>()
</script>

<template>
  <MobileWorkbenchSectionCard
    step="MEDIA"
    title="商品图工作区"
    description="主图、大图预览、缩略图和上传入口放在同一块，避免图片区只剩一排小格子。"
  >
    <view class="gallery-stage">
      <view class="gallery-stage__preview" :class="{ 'gallery-stage__preview--empty': !firstImage }">
        <image v-if="firstImage" class="gallery-stage__image" :src="firstImage" mode="aspectFill" />
        <view v-else class="gallery-stage__empty">
          <text class="gallery-stage__empty-mark">MAIN</text>
          <text class="gallery-stage__empty-text">等待上传商品主图</text>
        </view>
        <view class="gallery-stage__overlay">
          <text class="gallery-stage__eyebrow">Cover Preview</text>
          <text class="gallery-stage__title">{{ shoeName || '未填写商品名称' }}</text>
          <text class="gallery-stage__desc">
            {{ uploadedImages.length ? `当前已上传 ${uploadedImages.length} 张，还可补 ${remainingImageCount} 张` : '建议先上传一张主图，再补细节图、鞋底图和磨损图。' }}
          </text>
        </view>
      </view>

      <view class="gallery-stage__summary">
        <view class="summary-card">
          <text class="summary-card__label">当前品牌</text>
          <text class="summary-card__value">{{ currentBrandLabel }}</text>
        </view>
        <view class="summary-card">
          <text class="summary-card__label">成色状态</text>
          <text class="summary-card__value">{{ currentConditionLabel }}</text>
        </view>
        <view class="summary-card">
          <text class="summary-card__label">上架售价</text>
          <text class="summary-card__value">{{ priceText }}</text>
        </view>
      </view>
    </view>

    <view class="image-grid">
      <view v-for="item in uploadedImages" :key="item.url" class="image-card">
        <image class="image-card__img" :src="item.url" mode="aspectFill" />
        <text class="image-card__remove" @tap="$emit('remove', item.url)">移除</text>
      </view>
      <view v-for="index in remainingImageCount" :key="`empty-${index}`" class="image-card image-card--ghost">
        <text class="image-card__ghost-title">展示位 {{ uploadedImages.length + index }}</text>
        <text class="image-card__ghost-desc">可放主图、细节图、鞋底图或磨损图</text>
      </view>
    </view>

    <view class="section-action-row">
      <MobileActionButton compact variant="ghost" :disabled="uploading || remainingImageCount <= 0" @tap="$emit('choose')">
        {{ uploading ? '上传中...' : remainingImageCount > 0 ? '上传商品图片' : '图片已满' }}
      </MobileActionButton>
    </view>
  </MobileWorkbenchSectionCard>
</template>

<style scoped lang="scss">
@use '../../../_components/mobile-ios.scss' as ios;

.gallery-stage,
.gallery-stage__summary,
.section-action-row {
  display: flex;
}

.gallery-stage {
  gap: 18rpx;
}

.gallery-stage__preview {
  position: relative;
  width: 296rpx;
  height: 320rpx;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 32rpx;
  background: #dbeafe;
}

.gallery-stage__preview--empty {
  background: linear-gradient(145deg, rgba(8, 70, 237, 0.08), rgba(121, 223, 255, 0.16));
}

.gallery-stage__image,
.image-card__img {
  width: 100%;
  height: 100%;
}

.gallery-stage__empty {
  display: flex;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14rpx;
}

.gallery-stage__empty-mark {
  font-size: 42rpx;
  font-weight: 800;
  letter-spacing: 4rpx;
  color: rgba(8, 70, 237, 0.72);
}

.gallery-stage__empty-text {
  font-size: 22rpx;
  color: rgba(16, 34, 61, 0.72);
}

.gallery-stage__overlay {
  position: absolute;
  inset: auto 0 0;
  padding: 20rpx;
  background: linear-gradient(180deg, rgba(15, 23, 42, 0) 0%, rgba(15, 23, 42, 0.76) 100%);
}

.gallery-stage__eyebrow {
  display: block;
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  text-transform: uppercase;
  color: #0846ed;
}

.gallery-stage__title,
.summary-card__value,
.image-card__ghost-title {
  display: block;
  font-weight: 800;
  color: #10223d;
}

.gallery-stage__title {
  margin-top: 10rpx;
  font-size: 28rpx;
  color: #ffffff;
}

.gallery-stage__desc,
.summary-card__label,
.image-card__ghost-desc {
  display: block;
  font-size: 22rpx;
  line-height: 1.58;
}

.gallery-stage__desc {
  margin-top: 10rpx;
  color: rgba(255, 255, 255, 0.84);
}

.gallery-stage__summary {
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 14rpx;
}

.summary-card {
  padding: 20rpx;
  @include ios.surface-card();
}

.summary-card__label {
  color: #52657f;
}

.summary-card__value {
  margin-top: 10rpx;
  font-size: 28rpx;
}

.image-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
  margin-top: 18rpx;
}

.image-card {
  position: relative;
  width: calc(50% - 7rpx);
  height: 180rpx;
  overflow: hidden;
  border-radius: 24rpx;
  background: rgba(241, 245, 249, 0.9);
}

.image-card__remove {
  position: absolute;
  right: 12rpx;
  bottom: 12rpx;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.9);
  font-size: 20rpx;
  font-weight: 700;
  color: #10223d;
}

.image-card--ghost {
  padding: 22rpx;
  border: 2rpx dashed rgba(148, 163, 184, 0.28);
  background: rgba(248, 250, 252, 0.94);
}

.image-card__ghost-desc {
  margin-top: 10rpx;
  color: #64748b;
}

.section-action-row {
  justify-content: center;
  margin-top: 18rpx;
}

.section-action-row :deep(.action-button) {
  width: 286rpx;
  margin-top: 0;
}
</style>
