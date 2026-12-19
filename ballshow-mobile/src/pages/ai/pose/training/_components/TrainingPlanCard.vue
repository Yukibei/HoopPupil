<script setup lang="ts">
defineProps<{
  planTitle: string
  planDescription: string
  targetActionLabel: string
  durationMinutes: number
  passScore: number
  prepChecklist: string[]
  focusPoints: string[]
}>()
</script>

<template>
  <view class="plan-callout">
    <text class="plan-callout__eyebrow">本轮安排</text>
    <text class="plan-callout__title">{{ planTitle }}</text>
    <text class="plan-callout__desc">{{ planDescription }}</text>
  </view>

  <view class="metric-grid">
    <view class="metric-item">
      <text class="metric-item__label">目标动作</text>
      <text class="metric-item__value">{{ targetActionLabel }}</text>
    </view>
    <view class="metric-item">
      <text class="metric-item__label">建议时长</text>
      <text class="metric-item__value">{{ durationMinutes }} 分钟</text>
    </view>
    <view class="metric-item metric-item--accent">
      <text class="metric-item__label">通过线</text>
      <text class="metric-item__value">{{ passScore }} 分</text>
    </view>
  </view>

  <view class="list-grid">
    <view class="list-card">
      <text class="list-card__title">开始前检查</text>
      <view v-for="item in prepChecklist" :key="item" class="list-card__item">
        <text class="list-card__dot" />
        <text class="list-card__text">{{ item }}</text>
      </view>
    </view>

    <view class="list-card list-card--accent">
      <text class="list-card__title">本轮关注点</text>
      <view v-for="item in focusPoints" :key="item" class="list-card__item">
        <text class="list-card__dot" />
        <text class="list-card__text">{{ item }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../../../_components/mobile-ios.scss' as ios;

.plan-callout,
.metric-item,
.list-card {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 28rpx);
}

.plan-callout,
.metric-grid,
.list-grid {
  margin-top: 18rpx;
}

.plan-callout {
  padding: 26rpx 24rpx;
  background:
    linear-gradient(145deg, rgba(8, 70, 237, 0.12), rgba(109, 170, 255, 0.08) 58%, rgba(255, 255, 255, 0.96));
}

.plan-callout__eyebrow,
.plan-callout__title,
.plan-callout__desc,
.metric-item__label,
.metric-item__value,
.list-card__title,
.list-card__text {
  display: block;
}

.plan-callout__eyebrow,
.metric-item__label {
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  text-transform: uppercase;
  color: #7d8ba5;
}

.plan-callout__title,
.metric-item__value,
.list-card__title {
  margin-top: 12rpx;
  font-size: 28rpx;
  font-weight: 700;
  color: #10223d;
}

.plan-callout__desc,
.list-card__text {
  margin-top: 12rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: #64748b;
}

.metric-grid,
.list-grid {
  display: grid;
  gap: 16rpx;
}

.metric-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.metric-item {
  padding: 22rpx;
  background: rgba(248, 250, 252, 0.9);
  box-shadow: none;
}

.metric-item--accent {
  border-color: rgba(8, 70, 237, 0.14);
  background: rgba(8, 70, 237, 0.08);
}

.list-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.list-card {
  padding: 24rpx 22rpx;
  background: rgba(255, 255, 255, 0.96);
}

.list-card--accent {
  background: linear-gradient(180deg, rgba(8, 70, 237, 0.06), rgba(121, 223, 255, 0.08));
}

.list-card__item {
  display: flex;
  align-items: flex-start;
  gap: 12rpx;
  margin-top: 14rpx;
}

.list-card__dot {
  flex: none;
  width: 10rpx;
  height: 10rpx;
  margin-top: 12rpx;
  border-radius: 999rpx;
  background: #2453ff;
}
</style>
