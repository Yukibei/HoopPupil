<script setup lang="ts">
import type { AvatarStyleOption } from '../../../utils/ai/avatar'

defineProps<{
  options: AvatarStyleOption[]
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [string]
}>()

const selectStyle = (value: string) => {
  emit('update:modelValue', value)
}

const resolveToneClass = (value: string) => {
  switch (value) {
    case 'slam_dunk':
      return 'style-selector__card--slam-dunk'
    case 'kuroko':
      return 'style-selector__card--kuroko'
    case 'youth':
      return 'style-selector__card--youth'
    case 'nba_2k':
      return 'style-selector__card--nba-2k'
    case 'chibi':
      return 'style-selector__card--chibi'
    default:
      return 'style-selector__card--default'
  }
}
</script>

<template>
  <scroll-view class="style-selector" scroll-x>
    <view class="style-selector__track">
      <view
        v-for="item in options"
        :key="item.value"
        class="style-selector__card"
        :class="[
          resolveToneClass(item.value),
          { 'style-selector__card--active': modelValue === item.value }
        ]"
        @tap="selectStyle(item.value)"
      >
        <view class="style-selector__poster">
          <view class="style-selector__orb style-selector__orb--one" />
          <view class="style-selector__orb style-selector__orb--two" />
          <text class="style-selector__badge">{{ modelValue === item.value ? '已选' : '推荐' }}</text>
          <view class="style-selector__overlay">
            <text class="style-selector__title">{{ item.label }}</text>
            <text class="style-selector__desc">{{ item.description }}</text>
          </view>
        </view>
      </view>
    </view>
  </scroll-view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.style-selector {
  display: block;
  overflow: hidden;
}

.style-selector__track {
  display: flex;
  gap: 16rpx;
  padding-bottom: 10rpx;
}

.style-selector__card {
  position: relative;
  flex: none;
  width: 198rpx;
  border-radius: 32rpx;
  border: 2rpx solid rgba(148, 163, 184, 0.12);
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 16rpx 34rpx rgba(15, 23, 42, 0.08);
  overflow: hidden;
  transition:
    transform 160ms ease,
    box-shadow 160ms ease,
    border-color 160ms ease;
  @include ios.press-feedback();
}

.style-selector__card--active {
  border-color: rgba(8, 70, 237, 0.24);
  box-shadow: 0 20rpx 40rpx rgba(8, 70, 237, 0.16);
  transform: translateY(-4rpx);
}

.style-selector__poster {
  position: relative;
  height: 302rpx;
  overflow: hidden;
}

.style-selector__poster::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(0, 0, 0, 0.42)),
    radial-gradient(circle at 18% 18%, rgba(255, 255, 255, 0.26), transparent 28%);
  z-index: 1;
}

.style-selector__badge,
.style-selector__orb {
  position: absolute;
  z-index: 2;
}

.style-selector__badge {
  left: 16rpx;
  top: 16rpx;
  padding: 8rpx 12rpx;
  border-radius: 999rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.16);
  font-size: 16rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  color: #ffffff;
}

.style-selector__overlay {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 2;
  padding: 72rpx 18rpx 18rpx;
  background: linear-gradient(180deg, rgba(10, 15, 31, 0.02), rgba(10, 15, 31, 0.82));
}

.style-selector__orb {
  border-radius: 999rpx;
  filter: blur(2rpx);
  opacity: 0.92;
}

.style-selector__orb--one {
  right: -10rpx;
  top: 32rpx;
  width: 120rpx;
  height: 120rpx;
}

.style-selector__orb--two {
  right: 34rpx;
  bottom: 20rpx;
  width: 46rpx;
  height: 46rpx;
  opacity: 0.76;
}

.style-selector__title,
.style-selector__desc {
  display: block;
}

.style-selector__title {
  font-size: 28rpx;
  font-weight: 800;
  line-height: 1.24;
  color: #ffffff;
}

.style-selector__desc {
  margin-top: 10rpx;
  font-size: 20rpx;
  line-height: 1.58;
  color: rgba(255, 255, 255, 0.76);
}

.style-selector__card--slam-dunk .style-selector__poster {
  background:
    radial-gradient(circle at 24% 20%, rgba(255, 255, 255, 0.36), transparent 28%),
    linear-gradient(180deg, #ff7a59 0%, #be185d 100%);
}

.style-selector__card--slam-dunk .style-selector__orb--one {
  background: rgba(255, 255, 255, 0.18);
}

.style-selector__card--slam-dunk .style-selector__orb--two {
  background: rgba(255, 255, 255, 0.12);
}

.style-selector__card--kuroko .style-selector__poster {
  background:
    radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.34), transparent 30%),
    linear-gradient(180deg, #0ea5e9 0%, #1d4ed8 100%);
}

.style-selector__card--kuroko .style-selector__orb--one {
  background: rgba(255, 255, 255, 0.18);
}

.style-selector__card--kuroko .style-selector__orb--two {
  background: rgba(255, 255, 255, 0.1);
}

.style-selector__card--youth .style-selector__poster {
  background:
    radial-gradient(circle at 28% 18%, rgba(255, 255, 255, 0.32), transparent 30%),
    linear-gradient(180deg, #f59e0b 0%, #16a34a 100%);
}

.style-selector__card--youth .style-selector__orb--one {
  background: rgba(255, 255, 255, 0.18);
}

.style-selector__card--youth .style-selector__orb--two {
  background: rgba(255, 255, 255, 0.1);
}

.style-selector__card--nba-2k .style-selector__poster {
  background:
    radial-gradient(circle at 30% 18%, rgba(255, 255, 255, 0.28), transparent 30%),
    linear-gradient(180deg, #0f172a 0%, #1f3c88 100%);
}

.style-selector__card--nba-2k .style-selector__orb--one {
  background: rgba(251, 191, 36, 0.24);
}

.style-selector__card--nba-2k .style-selector__orb--two {
  background: rgba(255, 255, 255, 0.16);
}

.style-selector__card--chibi .style-selector__poster {
  background:
    radial-gradient(circle at 30% 18%, rgba(255, 255, 255, 0.3), transparent 30%),
    linear-gradient(180deg, #ec4899 0%, #8b5cf6 100%);
}

.style-selector__card--chibi .style-selector__orb--one {
  background: rgba(255, 255, 255, 0.18);
}

.style-selector__card--chibi .style-selector__orb--two {
  background: rgba(255, 255, 255, 0.12);
}

.style-selector__card--default .style-selector__poster {
  background:
    radial-gradient(circle at 30% 18%, rgba(255, 255, 255, 0.26), transparent 30%),
    linear-gradient(180deg, #475569 0%, #334155 100%);
}

.style-selector__card--default .style-selector__orb--one {
  background: rgba(255, 255, 255, 0.16);
}

.style-selector__card--default .style-selector__orb--two {
  background: rgba(255, 255, 255, 0.1);
}
</style>
