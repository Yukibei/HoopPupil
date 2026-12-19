<script setup lang="ts">
import AppMaskIcon from '../../icon/AppMaskIcon.vue'

const props = withDefaults(defineProps<{
  answer: string
  visible: boolean
}>(), {
  answer: '',
  visible: false
})

const emit = defineEmits<{
  (event: 'expand'): void
  (event: 'voice'): void
}>()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const iconSrcMap = {
  volume: svgToDataUri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 9.5v5h3.2l4.8 4V5.5L8.2 9.5H5Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M16.1 9.1a4.2 4.2 0 0 1 0 5.8" stroke-width="1.8" stroke-linecap="round"/><path d="M18.6 6.8a7.5 7.5 0 0 1 0 10.4" stroke-width="1.8" stroke-linecap="round"/></svg>'),
  expand: svgToDataUri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8.5 5H5v3.5M15.5 5H19v3.5M19 15.5V19h-3.5M5 15.5V19h3.5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.7 5.7 10 10M18.3 5.7 14 10M18.3 18.3 14 14M5.7 18.3 10 14" stroke-width="1.8" stroke-linecap="round"/></svg>')
} as const
</script>

<template>
  <view v-if="props.visible" class="lobster-answer">
    <view class="lobster-answer__body">
      <text class="lobster-answer__eyebrow">小龙虾回复</text>
      <text class="lobster-answer__text">{{ props.answer }}</text>
    </view>
    <view class="lobster-answer__actions">
      <view class="lobster-answer__icon-button lobster-answer__icon-button--muted" @tap="emit('voice')">
        <AppMaskIcon class="lobster-answer__icon" :src="iconSrcMap.volume" />
      </view>
      <view class="lobster-answer__icon-button" @tap="emit('expand')">
        <AppMaskIcon class="lobster-answer__icon" :src="iconSrcMap.expand" />
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.lobster-answer,
.lobster-answer__actions,
.lobster-answer__icon-button {
  display: flex;
  align-items: center;
}

.lobster-answer {
  gap: 18rpx;
  margin-top: 20rpx;
  padding: 20rpx 20rpx 20rpx 22rpx;
  border: 2rpx solid rgba(8, 70, 237, 0.1);
  border-radius: 24rpx;
  background: linear-gradient(180deg, rgba(247, 250, 255, 0.98), rgba(238, 245, 255, 0.96));
}

.lobster-answer__body {
  flex: 1;
  min-width: 0;
}

.lobster-answer__eyebrow {
  display: block;
  color: #0846ed;
  font-size: 19rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  line-height: 1.2;
}

.lobster-answer__text {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 8rpx;
  color: var(--app-ink, #10223d);
  font-size: 25rpx;
  font-weight: 650;
  line-height: 36rpx;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.lobster-answer__actions {
  flex: 0 0 auto;
  gap: 10rpx;
}

.lobster-answer__icon-button {
  justify-content: center;
  width: 58rpx;
  height: 58rpx;
  border-radius: 999rpx;
  background: #0846ed;
  color: #ffffff;
}

.lobster-answer__icon-button--muted {
  background: rgba(8, 70, 237, 0.08);
  color: rgba(8, 70, 237, 0.58);
}

.lobster-answer__icon {
  width: 30rpx;
  height: 30rpx;
}
</style>
