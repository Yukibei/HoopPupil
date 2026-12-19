<script setup lang="ts">
import { computed } from 'vue'

type MediaKind = 'image' | 'video'

const props = withDefaults(defineProps<{
  src: string
  kind?: MediaKind
  title?: string
  description?: string
  imageMode?: string
  videoObjectFit?: 'contain' | 'cover' | 'fill'
  flush?: boolean
}>(), {
  kind: 'image',
  title: '',
  description: '',
  imageMode: 'aspectFill',
  videoObjectFit: 'contain',
  flush: false
})

const emit = defineEmits<{
  (event: 'tap'): void
}>()

const hasHeading = computed(() => Boolean(props.title || props.description))

const handleTap = () => {
  emit('tap')
}
</script>

<template>
  <view class="ai-media-card" :class="{ 'ai-media-card--flush': flush }" @tap="handleTap">
    <template v-if="hasHeading">
      <text v-if="title" class="ai-media-card__title">{{ title }}</text>
      <text v-if="description" class="ai-media-card__desc">{{ description }}</text>
    </template>

    <image
      v-if="kind === 'image'"
      class="ai-media-card__media ai-media-card__media--image"
      :src="src"
      :mode="imageMode"
    />
    <video
      v-else
      class="ai-media-card__media ai-media-card__media--video"
      :src="src"
      controls
      :object-fit="videoObjectFit"
    />
  </view>
</template>

<style scoped lang="scss">
.ai-media-card {
  margin-top: 18rpx;
  padding: 28rpx;
  border-radius: 24rpx;
  background: #ffffff;
  border: 2rpx solid rgba(148, 163, 184, 0.12);
  box-shadow: 0 10rpx 24rpx rgba(15, 23, 42, 0.06);
}

.ai-media-card--flush {
  padding: 0;
  overflow: hidden;
}

.ai-media-card__title,
.ai-media-card__desc {
  display: block;
}

.ai-media-card__title {
  font-size: 30rpx;
  font-weight: 700;
  color: #0f172a;
}

.ai-media-card__desc {
  margin-top: 12rpx;
  font-size: 24rpx;
  line-height: 1.7;
  color: #475569;
}

.ai-media-card__media {
  width: 100%;
  border-radius: 22rpx;
}

.ai-media-card__media--image {
  height: 360rpx;
}

.ai-media-card__media--video {
  margin-top: 16rpx;
  background: #0f172a;
}

.ai-media-card--flush .ai-media-card__media {
  border-radius: 22rpx;
}

.ai-media-card--flush .ai-media-card__media--video,
.ai-media-card--flush .ai-media-card__media--image {
  margin-top: 0;
}
</style>
