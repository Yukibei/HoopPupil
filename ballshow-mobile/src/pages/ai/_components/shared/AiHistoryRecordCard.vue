<script setup lang="ts">
import { ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  title: string
  badge?: string
  lines?: string[]
  imageSrc?: string
  imageMode?: string
  imageSize?: 'sm' | 'md'
}>(), {
  badge: '',
  lines: () => [],
  imageSrc: '',
  imageMode: 'aspectFill',
  imageSize: 'md'
})

const imageFailed = ref(false)

watch(
  () => props.imageSrc,
  () => {
    imageFailed.value = false
  }
)

const handleImageError = () => {
  imageFailed.value = true
}
</script>

<template>
  <view class="history-record-card">
    <view
      class="history-record-card__media"
      :class="{ 'history-record-card__media--sm': imageSize === 'sm' }"
    >
      <image
        v-if="imageSrc && !imageFailed"
        class="history-record-card__image"
        :src="imageSrc"
        :mode="imageMode"
        @error="handleImageError"
      />
      <view v-else class="history-record-card__placeholder">
        <text>AI</text>
      </view>
    </view>

    <view class="history-record-card__body">
      <view class="history-record-card__head">
        <text class="history-record-card__title">{{ title }}</text>
        <text v-if="badge" class="history-record-card__badge">{{ badge }}</text>
      </view>

      <text
        v-for="(line, index) in lines"
        :key="`${line}-${index}`"
        class="history-record-card__line"
        :class="index === 0 ? 'history-record-card__line--primary' : 'history-record-card__line--secondary'"
      >
        {{ line }}
      </text>

      <view v-if="$slots.actions" class="history-record-card__actions">
        <slot name="actions" />
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.history-record-card {
  position: relative;
  display: flex;
  gap: 16rpx;
  align-items: stretch;
  overflow: hidden;
  padding: 18rpx;
  border-radius: 28rpx;
  border: 2rpx solid rgba(148, 163, 184, 0.12);
  background: #ffffff;
  box-shadow: 0 12rpx 26rpx rgba(15, 23, 42, 0.06);
}

.history-record-card__media {
  flex: none;
  width: 148rpx;
  height: 148rpx;
  overflow: hidden;
  border-radius: 22rpx;
  background: linear-gradient(180deg, #edf2f7, #dbe4f0);
}

.history-record-card__media--sm {
  width: 132rpx;
  height: 132rpx;
}

.history-record-card__image,
.history-record-card__placeholder {
  width: 100%;
  height: 100%;
}

.history-record-card__image {
  display: block;
}

.history-record-card__placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(circle at 30% 24%, rgba(255, 255, 255, 0.9), rgba(255, 255, 255, 0.18) 34%, transparent 35%),
    linear-gradient(135deg, rgba(8, 70, 237, 0.14), rgba(14, 165, 233, 0.16));
}

.history-record-card__placeholder text {
  font-size: 34rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: #0846ed;
}

.history-record-card__body {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  justify-content: center;
  padding-right: 2rpx;
}

.history-record-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12rpx;
}

.history-record-card__title,
.history-record-card__line {
  display: block;
}

.history-record-card__title {
  font-size: 28rpx;
  font-weight: 800;
  line-height: 1.28;
  color: #0f172a;
  word-break: break-word;
}

.history-record-card__badge {
  flex: none;
  padding: 6rpx 12rpx;
  border-radius: 999rpx;
  border: 2rpx solid rgba(8, 70, 237, 0.12);
  background: rgba(8, 70, 237, 0.08);
  font-size: 18rpx;
  font-weight: 800;
  line-height: 1;
  color: #0846ed;
  white-space: nowrap;
}

.history-record-card__line {
  margin-top: 8rpx;
  font-size: 20rpx;
  line-height: 1.5;
  word-break: break-word;
}

.history-record-card__line--primary {
  color: #51657f;
}

.history-record-card__line--secondary {
  color: #7a879a;
}

.history-record-card__actions {
  display: flex;
  gap: 8rpx;
  flex-wrap: wrap;
  margin-top: 12rpx;
}

.history-record-card__actions :deep(.history-record-card__action) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 56rpx;
  padding: 0 14rpx;
  border-radius: 18rpx;
  font-size: 18rpx;
  font-weight: 800;
  line-height: 1.2;
  box-sizing: border-box;
}

.history-record-card__actions :deep(.history-record-card__action--preview) {
  border-color: rgba(148, 163, 184, 0.12);
  background: rgba(241, 245, 249, 0.96);
  color: #475569;
}

.history-record-card__actions :deep(.history-record-card__action--primary) {
  border-color: rgba(8, 70, 237, 0.16);
  background: linear-gradient(135deg, #0846ed, #0b3ed1);
  color: #ffffff;
}

.history-record-card__actions :deep(.history-record-card__action--secondary) {
  border-color: rgba(8, 70, 237, 0.08);
  background: rgba(8, 70, 237, 0.08);
  color: #0846ed;
}

.history-record-card__actions :deep(.history-record-card__action--disabled) {
  border-color: rgba(148, 163, 184, 0.18);
  background: rgba(241, 245, 249, 0.94);
  opacity: 1;
  color: #94a3b8;
}
</style>
