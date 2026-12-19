<script setup lang="ts">
import MessageInlineIcon from './MessageInlineIcon.vue'

defineProps<{
  visible: boolean
  avatar: string
  initial: string
  title: string
  statusText: string
  allowCall: boolean
  muted: boolean
  pinned: boolean
}>()

const emit = defineEmits<{
  (event: 'close'): void
  (event: 'search'): void
  (event: 'mute-change', payload: Event): void
  (event: 'pin-change', payload: Event): void
  (event: 'clear'): void
  (event: 'call', type: 'voice' | 'video'): void
}>()
</script>

<template>
  <view v-if="visible" class="chat-side-mask" @tap="emit('close')" />

  <view class="chat-side-panel" :class="{ 'chat-side-panel--visible': visible }">
    <view class="chat-side-panel__header">
      <text class="chat-side-panel__title">聊天信息</text>
      <view class="chat-side-panel__close" @tap="emit('close')">
        <MessageInlineIcon name="close" />
      </view>
    </view>

    <view class="chat-side-panel__profile">
      <image v-if="avatar" class="chat-side-panel__avatar" :src="avatar" mode="aspectFill" />
      <view v-else class="chat-side-panel__avatar chat-side-panel__avatar--placeholder">
        <text class="chat-side-panel__avatar-text">{{ initial }}</text>
      </view>
      <text class="chat-side-panel__name">{{ title }}</text>
      <text class="chat-side-panel__meta">{{ statusText }}</text>
    </view>

    <view v-if="allowCall" class="chat-side-panel__quick">
      <view class="chat-side-panel__quick-item" @tap="emit('call', 'voice')">
        <text class="chat-side-panel__quick-title">语音通话</text>
        <text class="chat-side-panel__quick-desc">像微信一样直接拨打</text>
      </view>
      <view class="chat-side-panel__quick-item" @tap="emit('call', 'video')">
        <text class="chat-side-panel__quick-title">视频通话</text>
        <text class="chat-side-panel__quick-desc">进入面对面沟通</text>
      </view>
    </view>

    <view class="chat-side-panel__list">
      <view class="chat-side-panel__item" @tap="emit('search')">
        <view>
          <text class="chat-side-panel__item-title">查找聊天内容</text>
          <text class="chat-side-panel__item-desc">按关键词回看历史消息</text>
        </view>
        <MessageInlineIcon name="arrow" class="chat-side-panel__arrow" />
      </view>

      <view class="chat-side-panel__item">
        <view>
          <text class="chat-side-panel__item-title">消息免打扰</text>
          <text class="chat-side-panel__item-desc">关闭此联系人提醒推送</text>
        </view>
        <switch :checked="muted" color="#3251c5" @change="(event: Event) => emit('mute-change', event)" />
      </view>

      <view class="chat-side-panel__item">
        <view>
          <text class="chat-side-panel__item-title">置顶聊天</text>
          <text class="chat-side-panel__item-desc">把该会话固定在列表前面</text>
        </view>
        <switch :checked="pinned" color="#3251c5" @change="(event: Event) => emit('pin-change', event)" />
      </view>
    </view>

    <view class="chat-side-panel__danger" @tap="emit('clear')">
      <text class="chat-side-panel__danger-text">清空聊天记录</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
$primary: #3251c5;
$surface-container-low: #eff1f2;
$on-surface: #2c2f30;
$on-surface-variant: #595c5d;
$outline: #757778;

.chat-side-mask {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(15, 23, 42, 0.2);
  backdrop-filter: blur(6rpx);
}

.chat-side-panel {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 90;
  display: flex;
  flex-direction: column;
  width: 540rpx;
  max-width: 82vw;
  padding: calc(24rpx + var(--app-overlay-safe-top-space, var(--app-safe-top-space, 0px))) 24rpx calc(env(safe-area-inset-bottom) + 24rpx);
  background: rgba(255, 255, 255, 0.96);
  box-shadow: -24rpx 0 80rpx rgba(15, 23, 42, 0.14);
  transform: translateX(100%);
  transition: transform 220ms ease;
}

.chat-side-panel--visible {
  transform: translateX(0);
}

.chat-side-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.chat-side-panel__title {
  font-size: 30rpx;
  font-weight: 800;
  color: $on-surface;
}

.chat-side-panel__close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64rpx;
  height: 64rpx;
  border-radius: 999rpx;
  background: rgba(50, 81, 197, 0.08);
}

.chat-side-panel__close :deep(.message-inline-icon) {
  width: 32rpx;
  height: 32rpx;
  color: $primary;
}

.chat-side-panel__profile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10rpx;
  margin-top: 28rpx;
  padding: 28rpx 24rpx;
  border-radius: 32rpx;
  background: linear-gradient(180deg, rgba(50, 81, 197, 0.08), rgba(50, 81, 197, 0.02));
}

.chat-side-panel__avatar {
  width: 112rpx;
  height: 112rpx;
  border-radius: 28rpx;
  border: 4rpx solid rgba($primary, 0.18);
  background: $surface-container-low;
}

.chat-side-panel__avatar--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
}

.chat-side-panel__avatar-text {
  font-size: 34rpx;
  font-weight: 800;
  color: $primary;
}

.chat-side-panel__name {
  font-size: 30rpx;
  font-weight: 800;
  color: $on-surface;
}

.chat-side-panel__meta {
  font-size: 22rpx;
  font-weight: 600;
  color: $primary;
}

.chat-side-panel__quick {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;
  margin-top: 20rpx;
}

.chat-side-panel__quick-item {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  padding: 24rpx 20rpx;
  border-radius: 28rpx;
  background: $surface-container-low;
}

.chat-side-panel__quick-title {
  font-size: 24rpx;
  font-weight: 800;
  color: $on-surface;
}

.chat-side-panel__quick-desc {
  font-size: 20rpx;
  line-height: 1.5;
  color: $on-surface-variant;
}

.chat-side-panel__list {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  margin-top: 20rpx;
}

.chat-side-panel__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  padding: 24rpx 20rpx;
  border-radius: 28rpx;
  background: #ffffff;
  box-shadow: 0 12rpx 28rpx rgba(15, 23, 42, 0.06);
}

.chat-side-panel__item-title {
  display: block;
  font-size: 24rpx;
  font-weight: 800;
  color: $on-surface;
}

.chat-side-panel__item-desc {
  display: block;
  margin-top: 6rpx;
  font-size: 20rpx;
  line-height: 1.5;
  color: $on-surface-variant;
}

.chat-side-panel__arrow {
  width: 26rpx;
  height: 26rpx;
  color: $outline;
}

.chat-side-panel__danger {
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 88rpx;
  border-radius: 28rpx;
  background: rgba(239, 68, 68, 0.08);
}

.chat-side-panel__danger-text {
  font-size: 24rpx;
  font-weight: 800;
  color: #ef4444;
}
</style>
