<script setup lang="ts">
import MobileActionButton from '../../../_components/MobileActionButton.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'

interface VerifyGuide {
  key: string
  label: string
  hint: string
  ready: boolean
}

interface VerifyImage {
  path: string
  name: string
}

defineProps<{
  firstImage: string
  pickedImages: VerifyImage[]
  remainingCount: number
  verifying: boolean
  sampleGuides: VerifyGuide[]
  emptyGuides: VerifyGuide[]
}>()

defineEmits<{
  (event: 'choose'): void
  (event: 'remove', path: string): void
}>()
</script>

<template>
  <MobileWorkbenchSectionCard
    step="UPLOAD"
    title="鉴定样本工作区"
    description="先用主预览承接样本，再把多角度缩略图、关键角度提示和补图动作稳定排在同一块。"
  >
    <view class="sample-stage">
      <view class="sample-stage__preview" :class="{ 'sample-stage__preview--empty': !firstImage }">
        <image v-if="firstImage" class="sample-stage__image" :src="firstImage" mode="aspectFill" />
        <view v-else class="sample-stage__empty">
          <text class="sample-stage__empty-mark">KICKS</text>
          <text class="sample-stage__empty-text">等待上传首张样本</text>
        </view>
        <view class="sample-stage__overlay">
          <text class="sample-stage__eyebrow">Main Sample</text>
          <text class="sample-stage__title">{{ pickedImages[0]?.name || '还没有主样本图片' }}</text>
          <text class="sample-stage__desc">
            {{ pickedImages.length ? `已选 ${pickedImages.length} 张，可再补 ${remainingCount} 张` : '先上传鞋侧图，再逐步补充鞋底与后跟，结果会更稳定。' }}
          </text>
        </view>
      </view>

      <view class="sample-guide-grid">
        <view
          v-for="item in sampleGuides"
          :key="item.key"
          class="sample-guide-card"
          :class="{ 'sample-guide-card--ready': item.ready }"
        >
          <text class="sample-guide-card__label">{{ item.label }}</text>
          <text class="sample-guide-card__hint">{{ item.hint }}</text>
        </view>
      </view>
    </view>

    <view class="thumb-grid">
      <view v-for="item in pickedImages" :key="item.path" class="thumb-card">
        <image class="thumb-card__image" :src="item.path" mode="aspectFill" />
        <text class="thumb-card__remove" @tap="$emit('remove', item.path)">移除</text>
      </view>
      <view v-for="item in emptyGuides" :key="item.key" class="thumb-card thumb-card--ghost">
        <text class="thumb-card__ghost-label">{{ item.label }}</text>
        <text class="thumb-card__ghost-hint">{{ item.hint }}</text>
      </view>
    </view>

    <view class="section-action-row">
      <MobileActionButton compact variant="ghost" :disabled="remainingCount <= 0 || verifying" @tap="$emit('choose')">
        {{ remainingCount > 0 ? '上传更多角度' : '样本已齐' }}
      </MobileActionButton>
    </view>
  </MobileWorkbenchSectionCard>
</template>

<style scoped lang="scss">
@use '../../../_components/mobile-ios.scss' as ios;

.sample-stage,
.sample-guide-grid,
.section-action-row {
  display: flex;
}

.sample-stage {
  gap: 18rpx;
}

.sample-stage__preview {
  position: relative;
  width: 296rpx;
  height: 320rpx;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 32rpx;
  background: #dbeafe;
}

.sample-stage__preview--empty {
  background: linear-gradient(145deg, rgba(8, 70, 237, 0.08), rgba(121, 223, 255, 0.16));
}

.sample-stage__image,
.thumb-card__image {
  width: 100%;
  height: 100%;
}

.sample-stage__empty {
  display: flex;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14rpx;
}

.sample-stage__empty-mark {
  font-size: 42rpx;
  font-weight: 800;
  letter-spacing: 4rpx;
  color: rgba(8, 70, 237, 0.72);
}

.sample-stage__empty-text {
  font-size: 22rpx;
  color: rgba(16, 34, 61, 0.72);
}

.sample-stage__overlay {
  position: absolute;
  inset: auto 0 0;
  padding: 20rpx;
  background: linear-gradient(180deg, rgba(15, 23, 42, 0) 0%, rgba(15, 23, 42, 0.76) 100%);
}

.sample-stage__eyebrow {
  display: block;
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  text-transform: uppercase;
  color: #0846ed;
}

.sample-stage__title,
.sample-guide-card__label,
.thumb-card__ghost-label {
  display: block;
  font-weight: 800;
  color: #10223d;
}

.sample-stage__title {
  margin-top: 10rpx;
  font-size: 28rpx;
  color: #ffffff;
}

.sample-stage__desc,
.sample-guide-card__hint,
.thumb-card__ghost-hint {
  display: block;
  font-size: 22rpx;
  line-height: 1.58;
  color: #64748b;
}

.sample-stage__desc {
  margin-top: 10rpx;
  color: rgba(255, 255, 255, 0.84);
}

.sample-guide-grid {
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 14rpx;
}

.sample-guide-card {
  min-height: 96rpx;
  padding: 18rpx;
  @include ios.surface-card(rgba(248, 250, 252, 0.96));
}

.sample-guide-card--ready {
  background: linear-gradient(180deg, rgba(220, 252, 231, 0.96), rgba(255, 255, 255, 0.96));
  border-color: rgba(34, 197, 94, 0.12);
}

.thumb-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14rpx;
  margin-top: 18rpx;
}

.thumb-card {
  position: relative;
  height: 180rpx;
  overflow: hidden;
  border-radius: 24rpx;
  background: rgba(241, 245, 249, 0.9);
}

.thumb-card--ghost {
  padding: 22rpx;
  border: 2rpx dashed rgba(148, 163, 184, 0.28);
  background: rgba(248, 250, 252, 0.94);
}

.thumb-card__remove {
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

.thumb-card__ghost-hint {
  margin-top: 10rpx;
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
