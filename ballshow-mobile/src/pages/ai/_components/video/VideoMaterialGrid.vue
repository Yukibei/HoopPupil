<script setup lang="ts">
interface VideoMaterialCard {
  key: string
  title: string
  meta: string
  imageUrl: string
  selected: boolean
  playerId: string
}

defineProps<{
  items: VideoMaterialCard[]
}>()

const emit = defineEmits<{
  (event: 'select', playerId: string): void
}>()

const handleSelect = (playerId: string) => {
  if (!playerId) {
    return
  }

  emit('select', playerId)
}
</script>

<template>
  <view class="material-grid">
    <view
      v-for="item in items"
      :key="item.key"
      class="material-card"
      :class="{ 'material-card--selected': item.selected }"
      @tap="handleSelect(item.playerId)"
    >
      <image class="material-card__image" :src="item.imageUrl" mode="aspectFill" />
      <view class="material-card__overlay" />
      <view class="material-card__copy">
        <text class="material-card__title">{{ item.title }}</text>
        <text class="material-card__meta">{{ item.meta }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.material-grid {
  display: flex;
  gap: 16rpx;
  margin-top: 18rpx;
}

.material-card {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 226rpx;
  overflow: hidden;
  border-radius: 28rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.06);
  background: #ffffff;
  box-shadow: 0 14rpx 30rpx rgba(15, 23, 42, 0.05);
}

.material-card__image,
.material-card__overlay {
  position: absolute;
  inset: 0;
}

.material-card__image {
  width: 100%;
  height: 100%;
}

.material-card__overlay {
  background: linear-gradient(180deg, rgba(15, 23, 42, 0.02), rgba(15, 23, 42, 0.74));
}

.material-card__copy {
  position: absolute;
  left: 18rpx;
  right: 18rpx;
  bottom: 18rpx;
  z-index: 1;
}

.material-card__title,
.material-card__meta {
  display: block;
}

.material-card__title {
  font-size: 26rpx;
  font-weight: 800;
  color: #ffffff;
}

.material-card__meta {
  margin-top: 8rpx;
  font-size: 20rpx;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.78);
}

.material-card--selected {
  outline: 4rpx solid #2453ff;
}
</style>
