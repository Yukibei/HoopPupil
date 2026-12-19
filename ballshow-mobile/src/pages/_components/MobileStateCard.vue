<script setup lang="ts">
withDefaults(defineProps<{
  title?: string
  message: string
  buttonText?: string
  tone?: 'default' | 'warning' | 'error'
}>(), {
  title: '',
  buttonText: '',
  tone: 'default'
})

defineEmits<{
  (event: 'action'): void
}>()
</script>

<template>
  <view
    class="state-card"
    :class="{
      'state-card--warning': tone === 'warning',
      'state-card--error': tone === 'error'
    }"
  >
    <text v-if="title" class="state-card__title">{{ title }}</text>
    <view class="state-card__message-row">
      <view class="state-card__dot" />
      <text class="state-card__message">{{ message }}</text>
    </view>
    <button v-if="buttonText" class="state-card__button" @tap="$emit('action')">{{ buttonText }}</button>
  </view>
</template>

<style scoped lang="scss">
@use './mobile-ios.scss' as ios;

.state-card {
  position: relative;
  padding: 28rpx;
  @include ios.surface-card();
}

.state-card::after {
  content: none;
}

.state-card__title,
.state-card__message-row,
.state-card__message {
  position: relative;
  z-index: 1;
}

.state-card__title {
  display: block;
  padding-left: 22rpx;
  @include ios.heading(30rpx);
}

.state-card__message-row {
  display: flex;
  align-items: flex-start;
  gap: 10rpx;
  margin-top: 12rpx;
  padding-left: 22rpx;
}

.state-card__dot {
  flex: none;
  width: 12rpx;
  height: 12rpx;
  margin-top: 13rpx;
  border-radius: 999rpx;
  background: var(--shell-accent, #3478f6);
  opacity: 0.18;
}

.state-card__message {
  display: block;
  flex: 1;
  min-width: 0;
  @include ios.body();
}

.state-card__button {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 18rpx;
  margin-right: auto;
  margin-left: auto;
  min-height: 84rpx;
  width: 320rpx;
  padding: 0 30rpx;
  border-radius: var(--radius-pill, 999rpx);
  border: none;
  background: var(--shell-accent, #3478f6);
  color: #ffffff;
  font-size: 24rpx;
  font-weight: 600;
  box-shadow: 0 10rpx 24rpx rgba(52, 120, 246, 0.18);
  position: relative;
  z-index: 1;
  @include ios.press-feedback();
}

.state-card__button::after {
  border: none;
}

.state-card--warning {
  background: rgba(255, 251, 235, 0.96);
  border-color: rgba(245, 158, 11, 0.22);
}

.state-card--warning .state-card__title,
.state-card--warning .state-card__message {
  color: #9a6700;
}

.state-card--warning .state-card__dot {
  background: #f59e0b;
  opacity: 0.24;
}

.state-card--error {
  background: rgba(255, 244, 244, 0.94);
  border-color: rgba(248, 113, 113, 0.22);
}

.state-card--error .state-card__title,
.state-card--error .state-card__message {
  color: #b91c1c;
}

.state-card--error .state-card__dot {
  background: #dc2626;
  opacity: 0.2;
}
</style>
