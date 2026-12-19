<script setup lang="ts">
import { computed } from 'vue'
import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app'
import MobileWorkbenchPageShell from '../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../_components/MobileWorkbenchSectionCard.vue'
import { buildPageUrl } from '../../../utils/auth'
import { BASKETBALL_PAGE_ROUTES } from '../../../utils/pageRoutes'
import MobileDashboardDistributionBoard from './_components/MobileDashboardDistributionBoard.vue'
import MobileDashboardFocusPanel from './_components/MobileDashboardFocusPanel.vue'
import MobileDashboardKpiActionPanel from './_components/MobileDashboardKpiActionPanel.vue'
import MobileDashboardScheduleBoard from './_components/MobileDashboardScheduleBoard.vue'
import MobileDashboardTrendBoard from './_components/MobileDashboardTrendBoard.vue'
import { useMobileDashboardPage } from './useMobileDashboardPage.js'

const { range, snapshotTime, pageModel, hydrate, selectRange, refreshPage } = useMobileDashboardPage()

const rangeLabel = computed(
  () => pageModel.value.rangeOptions.find((item) => item.key === range.value)?.label || '7 日'
)

const openUrl = (url: string) => {
  uni.navigateTo({ url })
}

const openPlayerDetail = (playerId: string) => {
  uni.navigateTo({
    url: buildPageUrl(BASKETBALL_PAGE_ROUTES.playerDetail, { playerId })
  })
}

const openMatchDetail = (matchId: string) => {
  uni.navigateTo({
    url: buildPageUrl(BASKETBALL_PAGE_ROUTES.matchDetail, { matchId })
  })
}

onLoad(async (options) => {
  await hydrate(options || {})
})

onPullDownRefresh(async () => {
  await refreshPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <MobileWorkbenchPageShell
    class="dashboard-page"
    eyebrow="数据指挥舱"
    title="移动端数据指挥舱"
    description="把真正用于判断的关键指标、趋势、赛程和热点聚合到一页里，先把移动端的信息骨架立稳。"
    :metrics="pageModel.heroMetrics"
    footnote="先稳住移动端判断层和导航层，重图表的深度分析后续继续由独立子页承接。"
  >
    <template #heroFooter>
      <view class="hero-command-grid">
        <view
          v-for="item in pageModel.heroSignals"
          :key="item.label"
          class="hero-command-card"
          :class="`hero-command-card--${item.tone}`"
        >
          <text class="hero-command-card__label">{{ item.label }}</text>
          <text class="hero-command-card__value">{{ item.value }}</text>
        </view>
      </view>

      <view class="hero-meta-row">
        <text class="hero-meta-row__snapshot">快照时间 {{ snapshotTime }}</text>
        <text class="hero-meta-row__window">观察窗 {{ rangeLabel }}</text>
      </view>
    </template>

    <MobileWorkbenchSectionCard
      class="dashboard-section dashboard-section--kpi"
      step="指标"
      title="关键指标"
      description="关键指标看全局，快捷入口负责回到各模块完成动作。"
    >
      <MobileDashboardKpiActionPanel
        :kpi-cards="pageModel.kpiCards"
        :quick-actions="pageModel.quickActions"
        @select-action="openUrl"
      />
    </MobileWorkbenchSectionCard>

    <MobileWorkbenchSectionCard
      class="dashboard-section dashboard-section--trend"
      step="趋势"
      title="趋势雷达"
      description="移动端只保留真正影响判断的两类趋势：ReID 命中与交易热度。"
    >
      <view class="range-tabs">
        <text
          v-for="item in pageModel.rangeOptions"
          :key="item.key"
          class="range-tabs__item"
          :class="{ 'range-tabs__item--active': range === item.key }"
          @tap="selectRange(item.key)"
        >
          {{ item.label }}
        </text>
      </view>

      <MobileDashboardTrendBoard :board="pageModel.reidTrendBoard" />
      <MobileDashboardTrendBoard :board="pageModel.tradeTrendBoard" />
    </MobileWorkbenchSectionCard>

    <MobileWorkbenchSectionCard
      class="dashboard-section dashboard-section--schedule"
      step="赛程"
      title="赛程状态"
      description="把比赛进行态、待开赛和场馆可用性放在同一个视角里，避免用户在多个页面来回切。"
    >
      <MobileDashboardScheduleBoard
        :summary-items="pageModel.scheduleSummary"
        :matches="pageModel.matches"
        @select="openMatchDetail"
      />
    </MobileWorkbenchSectionCard>

    <MobileWorkbenchSectionCard
      class="dashboard-section dashboard-section--focus"
      step="热点"
      title="热点聚焦"
      description="热门球员负责把人和训练价值拎出来，最近动态负责告诉你下一步优先去哪个模块处理。"
    >
      <MobileDashboardFocusPanel
        :hot-players="pageModel.hotPlayers"
        :recent-activities="pageModel.recentActivities"
        @select-player="openPlayerDetail"
      />
    </MobileWorkbenchSectionCard>

    <MobileWorkbenchSectionCard
      class="dashboard-section dashboard-section--distribution"
      step="分布"
      title="活跃分布"
      description="地域和话题分布先用移动端可读的条形结构表达，后续再考虑更重的图表化承载。"
    >
      <MobileDashboardDistributionBoard
        title="地域热度"
        :items="pageModel.regionDistribution"
        tone="blue"
      />
      <MobileDashboardDistributionBoard
        title="球队 / 球鞋话题"
        :items="pageModel.teamDistribution"
        tone="orange"
      />
    </MobileWorkbenchSectionCard>
  </MobileWorkbenchPageShell>
</template>

<style scoped src="./index.scss" lang="scss"></style>
