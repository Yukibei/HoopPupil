<script setup lang="ts">
import type {
  MobileDashboardActivity,
  MobileDashboardHotPlayer
} from '../mobile-dashboard-types.js'

defineProps<{
  hotPlayers: MobileDashboardHotPlayer[]
  recentActivities: MobileDashboardActivity[]
}>()

defineEmits<{
  selectPlayer: [playerId: string]
}>()
</script>

<template>
  <view>
    <text class="subsection__title">热门球员</text>
    <view class="player-list">
      <view
        v-for="item in hotPlayers"
        :key="item.playerId"
        class="player-card"
        @tap="$emit('selectPlayer', item.playerId)"
      >
        <view class="player-card__top">
          <view>
            <text class="player-card__name">{{ item.name }}</text>
            <text class="player-card__meta">{{ item.position }} / {{ item.team }}</text>
          </view>
          <text class="player-card__heat">热度 {{ item.heat }}</text>
        </view>
        <text class="player-card__insight">{{ item.insight }}</text>
        <view class="tag-row">
          <text v-for="tag in item.tags" :key="tag" class="tag-row__item">{{ tag }}</text>
        </view>
      </view>
    </view>

    <view class="subsection">
      <text class="subsection__title">最近动态</text>
      <view class="activity-list">
        <view v-for="item in recentActivities" :key="item.id" class="activity-item">
          <text class="activity-item__dot" :class="`activity-item__dot--${item.tone}`" />
          <view class="activity-item__body">
            <text class="activity-item__title">{{ item.title }}</text>
            <text class="activity-item__summary">{{ item.summary }}</text>
            <text class="activity-item__time">{{ item.time }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.player-list,
.tag-row,
.activity-item {
  display: flex;
}

.subsection { margin-top: 22rpx; }
.subsection__title,
.player-card__name,
.player-card__meta,
.player-card__heat,
.player-card__insight,
.tag-row__item,
.activity-item__title,
.activity-item__summary,
.activity-item__time {
  display: block;
}

.subsection__title { font-size: 26rpx; font-weight: 700; color: #0f172a; }

.player-list {
  flex-direction: column;
  gap: 16rpx;
  margin-top: 18rpx;
}

.player-card {
  padding: 22rpx;
  border-radius: 24rpx;
  background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
  border: 2rpx solid rgba(148, 163, 184, 0.12);
}

.player-card__top { display: flex; justify-content: space-between; gap: 16rpx; }
.player-card__name { font-size: 28rpx; font-weight: 700; color: #0f172a; }
.player-card__meta,
.player-card__insight,
.activity-item__summary,
.activity-item__time { margin-top: 8rpx; font-size: 22rpx; line-height: 1.7; color: #64748b; }

.player-card__heat {
  flex-shrink: 0;
  padding: 8rpx 16rpx;
  height: fit-content;
  border-radius: 999rpx;
  background: rgba(29, 78, 216, 0.1);
  font-size: 20rpx;
  font-weight: 700;
  color: #1d4ed8;
}

.tag-row {
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 16rpx;
}

.tag-row__item {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: #eff6ff;
  font-size: 20rpx;
  color: #1d4ed8;
}

.activity-list {
  flex-direction: column;
  gap: 16rpx;
  margin-top: 18rpx;
}

.activity-item { align-items: flex-start; gap: 14rpx; }

.activity-item__dot {
  flex-shrink: 0;
  width: 16rpx;
  height: 16rpx;
  margin-top: 10rpx;
  border-radius: 999rpx;
}

.activity-item__dot--primary { background: #1d4ed8; }
.activity-item__dot--neutral { background: #64748b; }
.activity-item__dot--warn { background: #d97706; }

.activity-item__body {
  flex: 1;
  padding: 20rpx 22rpx;
  border-radius: 22rpx;
  background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
  border: 2rpx solid rgba(148, 163, 184, 0.12);
}

.activity-item__title { font-size: 25rpx; font-weight: 700; color: #0f172a; }
</style>
