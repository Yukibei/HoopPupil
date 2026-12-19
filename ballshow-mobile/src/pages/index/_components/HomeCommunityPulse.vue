<script setup lang="ts">
import type { HomeCommunityPulseEntry } from '../content'
import MobileStateCard from '../../_components/MobileStateCard.vue'
import HomeVisualFrame from './HomeVisualFrame.vue'

defineProps<{
  entries: HomeCommunityPulseEntry[]
  loading: boolean
  errorMessage: string
  isLoggedIn: boolean
}>()

defineEmits<{
  openFeed: []
  openItem: [entry: HomeCommunityPulseEntry]
  retry: []
}>()
</script>

<template>
  <view class="pulse-card">
    <view class="pulse-card__head">
      <text class="pulse-card__title">社区动态</text>
    </view>

    <MobileStateCard
      v-if="errorMessage"
      title="社区动态暂不可用"
      :message="errorMessage"
      button-text="重新加载"
      tone="warning"
      @action="$emit('retry')"
    />

    <view v-else-if="loading && !entries.length" class="pulse-card__empty" role="status">
      <text class="pulse-card__empty-title">正在加载社区动态</text>
    </view>

    <view v-else-if="entries.length" class="pulse-card__list">
      <view
        v-for="entry in entries"
        :key="entry.key"
        class="pulse-card__item"
        @tap="$emit('openItem', entry)"
      >
        <view class="pulse-card__thumb">
          <HomeVisualFrame
            variant="thumb"
            :src="entry.imageUrl"
            badge="动态"
            eyebrow="社区"
            :title="entry.title"
            :subtitle="entry.subtitle"
          />
        </view>

        <view class="pulse-card__copy">
          <text class="pulse-card__name">{{ entry.title }}</text>
          <text class="pulse-card__subtitle">{{ entry.subtitle }}</text>
        </view>

        <text class="pulse-card__bolt">+</text>
      </view>
    </view>

    <view v-else class="pulse-card__empty">
      <text class="pulse-card__empty-title">{{ isLoggedIn ? '还没有社区动态' : '登录后查看社区动态' }}</text>
      <text class="pulse-card__empty-copy">
        {{ isLoggedIn ? '分享训练记录，和球友交流练习心得。' : '浏览球友分享的训练记录与篮球生活。' }}
      </text>
    </view>

    <view class="pulse-card__footer" @tap="$emit('openFeed')">
      <text class="pulse-card__footer-label">进入社区</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../_components/mobile-ios.scss' as ios;

.pulse-card,
.pulse-card__head,
.pulse-card__item {
  display: flex;
}

.pulse-card {
  flex-direction: column;
  padding: 24rpx;
  border: 1rpx solid var(--app-line);
  border-radius: 16rpx;
  background: var(--app-card-strong);
}

.pulse-card__head {
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.pulse-card__title,
.pulse-card__name,
.pulse-card__subtitle,
.pulse-card__bolt,
.pulse-card__footer-label {
  display: block;
}

.pulse-card__title {
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 34rpx;
  font-weight: 900;
  color: var(--app-ink);
}

.pulse-card__list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.pulse-card__item {
  @include ios.press-feedback();

  align-items: center;
  gap: 18rpx;
}

.pulse-card__thumb {
  width: 128rpx;
  height: 128rpx;
  overflow: hidden;
  flex-shrink: 0;
  border-radius: 12rpx;
  background: var(--app-card-muted);
}

.pulse-card__copy {
  flex: 1;
  min-width: 0;
}

.pulse-card__name {
  font-size: 26rpx;
  font-weight: 800;
  color: var(--app-ink);
}

.pulse-card__subtitle {
  margin-top: 6rpx;
  font-size: 22rpx;
  line-height: 1.5;
  color: var(--app-muted);
}

.pulse-card__bolt {
  width: 44rpx;
  font-family: var(--app-display-font, 'Avenir Next', 'PingFang SC', sans-serif);
  font-size: 34rpx;
  font-weight: 900;
  text-align: center;
  color: #757778;
}

.pulse-card__footer {
  @include ios.press-feedback();

  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 64rpx;
  margin-top: 16rpx;
  border-top: 1rpx solid var(--app-line);
}

.pulse-card__footer-label {
  font-size: 20rpx;
  font-weight: 900;
  color: var(--app-blue);
}

.pulse-card__empty {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  padding: 18rpx 0 8rpx;
}

.pulse-card__empty-title {
  font-size: 24rpx;
  font-weight: 700;
  color: var(--app-ink);
}

.pulse-card__empty-copy {
  font-size: 20rpx;
  line-height: 1.5;
  color: var(--app-muted);
}
</style>
