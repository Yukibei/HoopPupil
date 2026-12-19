<script setup lang="ts">
import type {
  MobileDashboardKpiCard,
  MobileDashboardQuickAction
} from '../mobile-dashboard-types.js'

defineProps<{
  kpiCards: MobileDashboardKpiCard[]
  quickActions: MobileDashboardQuickAction[]
}>()

defineEmits<{
  selectAction: [url: string]
}>()
</script>

<template>
  <view>
    <view class="kpi-grid">
      <view
        v-for="item in kpiCards"
        :key="item.key"
        class="kpi-card"
        :class="`kpi-card--${item.tone}`"
      >
        <text class="kpi-card__label">{{ item.label }}</text>
        <text class="kpi-card__value">{{ item.value }}</text>
        <text class="kpi-card__delta">{{ item.delta }}</text>
        <text class="kpi-card__note">{{ item.note }}</text>
      </view>
    </view>

    <view class="subsection">
      <text class="subsection__title">快捷动作</text>
      <view class="action-grid">
        <view
          v-for="item in quickActions"
          :key="item.key"
          class="action-card"
          @tap="$emit('selectAction', item.url)"
        >
          <text class="action-card__title">{{ item.title }}</text>
          <text class="action-card__desc">{{ item.desc }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.kpi-grid,
.action-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-top: 18rpx;
}

.kpi-card,
.action-card {
  border-radius: 24rpx;
  background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
  border: 2rpx solid rgba(148, 163, 184, 0.12);
}

.kpi-card,
.action-card {
  width: calc(50% - 8rpx);
  padding: 22rpx;
}

.kpi-card__label,
.kpi-card__value,
.kpi-card__delta,
.kpi-card__note,
.subsection__title,
.action-card__title,
.action-card__desc {
  display: block;
}

.kpi-card__label { font-size: 22rpx; color: #64748b; }
.kpi-card__value { margin-top: 10rpx; font-size: 34rpx; font-weight: 800; color: #0f172a; }
.kpi-card__delta { margin-top: 10rpx; font-size: 22rpx; font-weight: 700; }
.kpi-card__note,
.action-card__desc { margin-top: 10rpx; font-size: 21rpx; line-height: 1.7; color: #64748b; }
.kpi-card--blue .kpi-card__delta { color: #1d4ed8; }
.kpi-card--amber .kpi-card__delta { color: #d97706; }
.kpi-card--rose .kpi-card__delta { color: #e11d48; }
.kpi-card--emerald .kpi-card__delta { color: #059669; }

.subsection { margin-top: 22rpx; }
.subsection__title,
.action-card__title { font-size: 26rpx; font-weight: 700; color: #0f172a; }
</style>
