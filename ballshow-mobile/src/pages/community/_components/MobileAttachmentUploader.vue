<script setup lang="ts">
import type { NormalizedAttachment } from '../../../utils/content'
import { useAttachmentUploader } from './useAttachmentUploader'

const props = withDefaults(
  defineProps<{
    modelValue?: NormalizedAttachment[]
    type?: 'image' | 'video'
    disabled?: boolean
  }>(),
  {
    modelValue: () => [],
    type: 'image',
    disabled: false
  }
)

const emit = defineEmits<{
  'update:modelValue': [NormalizedAttachment[]]
}>()

const { attachmentList, uploading, isImageMode, uploadTip, pickAttachment, removeAttachment } =
  useAttachmentUploader(props, emit)
</script>

<template>
  <view class="uploader">
    <view class="picker-card" :class="{ 'picker-card--disabled': disabled || uploading }" @tap="pickAttachment">
      <text class="picker-card__title">{{ isImageMode ? '选择图片' : '选择视频' }}</text>
      <text class="picker-card__desc">{{ uploading ? '附件上传中...' : uploadTip }}</text>
    </view>

    <view v-if="isImageMode && attachmentList.length" class="image-grid">
      <view v-for="(item, index) in attachmentList" :key="item.url" class="image-item">
        <image class="image-item__thumb" :src="item.thumbnailUrl || item.url" mode="aspectFill" />
        <text class="image-item__name">{{ item.name }}</text>
        <text class="image-item__remove" @tap="removeAttachment(index)">删除</text>
      </view>
    </view>

    <view v-if="!isImageMode && attachmentList[0]" class="video-card">
      <video class="video-card__player" :src="attachmentList[0].url" controls preload="metadata" />
      <view class="video-card__footer">
        <text class="video-card__name">{{ attachmentList[0].name }}</text>
        <text class="video-card__remove" @tap="removeAttachment(0)">删除</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.uploader {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.picker-card {
  padding: 24rpx;
  border: 2rpx dashed #cbd5e1;
  border-radius: 24rpx;
  background: #f8fafc;
}

.picker-card--disabled {
  opacity: 0.7;
}

.picker-card__title {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  color: #0f172a;
}

.picker-card__desc {
  display: block;
  margin-top: 12rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: #64748b;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16rpx;
}

.image-item,
.video-card {
  padding: 16rpx;
  border-radius: 22rpx;
  background: #f8fafc;
}

.image-item__thumb {
  width: 100%;
  height: 180rpx;
  border-radius: 18rpx;
  background: #e2e8f0;
}

.image-item__name,
.video-card__name {
  display: block;
  margin-top: 12rpx;
  font-size: 22rpx;
  line-height: 1.5;
  color: #334155;
  word-break: break-all;
}

.image-item__remove,
.video-card__remove {
  display: inline-block;
  margin-top: 10rpx;
  color: #dc2626;
  font-size: 22rpx;
  font-weight: 600;
}

.video-card__player {
  width: 100%;
  height: 360rpx;
  border-radius: 18rpx;
  background: #000000;
}

.video-card__footer {
  display: flex;
  justify-content: space-between;
  gap: 16rpx;
  align-items: center;
}
</style>
