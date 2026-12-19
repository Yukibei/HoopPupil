<script setup lang="ts">
import MobileMetricStrip from '../../../_components/MobileMetricStrip.vue'
import type {
  MobileDashboardMatchCard,
  MobileDashboardMetricItem
} from '../mobile-dashboard-types.js'

defineProps<{
  summaryItems: MobileDashboardMetricItem[]
  matches: MobileDashboardMatchCard[]
}>()

defineEmits<{
  select: [matchId: string]
}>()
</script>

<template>
  <view>
    <MobileMetricStrip :items="summaryItems" />

    <view class="schedule-list">
      <view
        v-for="item in matches"
        :key="item.matchId"
        class="schedule-card"
        @tap="$emit('select', item.matchId)"
      >
        <view class="schedule-card__top">
          <view>
            <text class="schedule-card__matchup">{{ item.matchup }}</text>
            <text class="schedule-card__meta">{{ item.league }} / {{ item.venue }}</text>
          </view>
          <text class="schedule-card__status" :class="`schedule-card__status--${item.statusTone}`">
            {{ item.statusLabel }}
          </text>
        </view>

        <text class="schedule-card__line">开球时间 {{ item.kickoff }}</text>
        <text class="schedule-card__line">{{ item.focus }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.schedule-list {
  display: grid;
  gap: 16rpx;
  margin-top: 18rpx;
}

.schedule-card {
  padding: 24rpx;
  border-radius: 24rpx;
  background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
  border: 2rpx solid rgba(148, 163, 184, 0.12);
}

.schedule-card__top {
  display: flex;
  justify-content: space-between;
  gap: 16rpx;
}

.schedule-card__matchup,
.schedule-card__meta,
.schedule-card__line,
.schedule-card__status {
  display: block;
}

.schedule-card__matchup {
  font-size: 28rpx;
  font-weight: 700;
  color: #0f172a;
}

.schedule-card__meta,
.schedule-card__line {
  margin-top: 8rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: #64748b;
}

.schedule-card__status {
  flex-shrink: 0;
  padding: 8rpx 16rpx;
  height: fit-content;
  border-radius: 999rpx;
  font-size: 20rpx;
  font-weight: 700;
}

.schedule-card__status--live {
  background: rgba(16, 185, 129, 0.14);
  color: #059669;
}

.schedule-card__status--upcoming {
  background: rgba(29, 78, 216, 0.12);
  color: #1d4ed8;
}

.schedule-card__status--done {
  background: rgba(245, 158, 11, 0.14);
  color: #d97706;
}
</style>
