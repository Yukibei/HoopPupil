<script setup lang="ts">
import { computed } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import BasketballPkPlayerPairPanel from '../../_components/BasketballPkPlayerPairPanel.vue'
import BasketballPkMetricTable from '../../_components/BasketballPkMetricTable.vue'
import BasketballPkTrendChart from '../../_components/BasketballPkTrendChart.vue'
import BasketballPkHeroBoard from '../_components/BasketballPkHeroBoard.vue'
import { useAuthStore } from '../../../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../../../utils/auth'
import { BASKETBALL_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import { basketballPkPageCopy } from './page-copy'
import { usePkPage } from './usePkPage'

const authStore = useAuthStore()
const { players, selectedPlayerIdA, selectedPlayerIdB, trendMetric, trendMetricOptions, viewModel, heroMetrics, coverageNotes, hasComparablePair, hasPkSnapshot, loading, loadingPk, errorMessage, selectPlayerA, selectPlayerB, selectTrendMetric, loadPage } =
  usePkPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const hasPlayers = computed(() => players.value.length > 0)
const playerALabel = computed(() => viewModel.value.playerCards[0]?.playerName || basketballPkPageCopy.toolbarWaitingPlayerA)
const playerBLabel = computed(() => viewModel.value.playerCards[1]?.playerName || basketballPkPageCopy.toolbarWaitingPlayerB)
const trendMetricLabel = computed(
  () => trendMetricOptions.find((item) => item.key === trendMetric.value)?.label || basketballPkPageCopy.toolbarWaitingMetric
)
const heroFootnote = computed(() => coverageNotes.value[0] || basketballPkPageCopy.heroFootnote)

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })
const openCenter = () => uni.reLaunch({ url: BASKETBALL_PAGE_ROUTES.center })

const openPlayerDetail = (playerId: string) => {
  if (!/^\d+$/.test(String(playerId || '').trim())) {
    return
  }
  uni.navigateTo({ url: `${BASKETBALL_PAGE_ROUTES.playerDetail}?playerId=${playerId}` })
}

const refreshPage = async () => {
  authStore.bootstrap()
  authStore.setActiveTab('home')
  if (!authStore.isLoggedIn) {
    return
  }
  await loadPage()
}

onShow(() => {
  void refreshPage()
})

onPullDownRefresh(async () => {
  await refreshPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="basketball-pk-page">
    <AppPageHeader subtitle="数据PK" :back-url="BASKETBALL_PAGE_ROUTES.center">
      <view class="basketball-pk-header__action" @tap="openCenter">
        <text class="basketball-pk-header__action-text">返回中心</text>
      </view>
    </AppPageHeader>

    <view class="basketball-pk-page__shell">
      <MobileWorkbenchPageShell
        :eyebrow="basketballPkPageCopy.heroEyebrow"
        :title="viewModel.heroTitle"
        :description="viewModel.heroDescription"
        :metrics="heroMetrics"
        :footnote="heroFootnote"
      >
        <template #toolbar>
          <view class="basketball-pk-hero__toolbar">
            <view class="basketball-pk-hero__badge">
              <text>{{ playerALabel }}</text>
            </view>
            <view class="basketball-pk-hero__badge basketball-pk-hero__badge--ghost">
              <text>{{ playerBLabel }}</text>
            </view>
            <view class="basketball-pk-hero__badge basketball-pk-hero__badge--ghost">
              <text>{{ trendMetricLabel }}</text>
            </view>
          </view>
        </template>

        <template #heroFooter>
          <view class="basketball-pk-hero">
            <BasketballPkHeroBoard
              v-if="isLoggedIn && hasPlayers"
              :player-cards="viewModel.playerCards"
              :summary-cards="viewModel.summaryCards"
              :has-comparable-pair="hasComparablePair"
            />
          </view>
        </template>

        <view v-if="!isLoggedIn" class="basketball-pk-state-wrap">
          <MobileStateCard
            :title="basketballPkPageCopy.loginTitle"
            :message="basketballPkPageCopy.loginMessage"
            :button-text="basketballPkPageCopy.loginButton"
            @action="openLogin"
          />
        </view>
        <template v-else>
          <view v-if="errorMessage" class="basketball-pk-state-wrap">
            <MobileStateCard :title="basketballPkPageCopy.errorTitle" :message="errorMessage" tone="error" />
          </view>

          <view v-if="loading && !hasPlayers" class="basketball-pk-state-wrap">
            <MobileStateCard :title="basketballPkPageCopy.loadingTitle" :message="basketballPkPageCopy.loadingMessage" />
          </view>

          <template v-else-if="hasPlayers">
            <MobileWorkbenchSectionCard :step="basketballPkPageCopy.sections.pair.step" :title="basketballPkPageCopy.sections.pair.title" :description="basketballPkPageCopy.sections.pair.description">
              <BasketballPkPlayerPairPanel
                :players="players"
                :selected-player-id-a="selectedPlayerIdA"
                :selected-player-id-b="selectedPlayerIdB"
                :player-cards="viewModel.playerCards"
                :has-comparable-pair="hasComparablePair"
                @select-player-a="selectPlayerA"
                @select-player-b="selectPlayerB"
                @open-player="openPlayerDetail"
              />
            </MobileWorkbenchSectionCard>

            <view v-if="loadingPk && !hasPkSnapshot" class="basketball-pk-state-wrap">
              <MobileStateCard :title="basketballPkPageCopy.loadingPkTitle" :message="basketballPkPageCopy.loadingPkMessage" />
            </view>

            <template v-else-if="hasComparablePair && hasPkSnapshot">
              <MobileWorkbenchSectionCard :step="basketballPkPageCopy.sections.compare.step" :title="basketballPkPageCopy.sections.compare.title" :description="basketballPkPageCopy.sections.compare.description">
                <BasketballPkMetricTable
                  :rows="viewModel.metricRows"
                  :player-a-name="viewModel.playerCards[0].playerName"
                  :player-b-name="viewModel.playerCards[1].playerName"
                />
              </MobileWorkbenchSectionCard>

              <MobileWorkbenchSectionCard :step="basketballPkPageCopy.sections.trend.step" :title="viewModel.trendTitle" :description="basketballPkPageCopy.sections.trend.description">
                <view class="basketball-pk-metric-tabs">
                  <view
                    v-for="item in trendMetricOptions"
                    :key="item.key"
                    class="basketball-pk-metric-tab"
                    :class="{ 'basketball-pk-metric-tab--active': trendMetric === item.key }"
                    @tap="selectTrendMetric(item.key)"
                  >
                    <text class="basketball-pk-metric-tab__title">{{ item.label }}</text>
                  </view>
                </view>

                <view v-if="loadingPk" class="basketball-pk-inline-state">
                  <text class="basketball-pk-inline-state__text">{{ basketballPkPageCopy.loadingPkMessage }}</text>
                </view>

                <BasketballPkTrendChart
                  v-else
                  :player-a-name="viewModel.playerCards[0].playerName"
                  :player-b-name="viewModel.playerCards[1].playerName"
                  :player-a-columns="viewModel.trendColumns.playerA"
                  :player-b-columns="viewModel.trendColumns.playerB"
                />
              </MobileWorkbenchSectionCard>
            </template>

            <view v-else class="basketball-pk-state-wrap">
              <MobileStateCard :title="basketballPkPageCopy.pairEmptyTitle" :message="basketballPkPageCopy.pairEmptyMessage" />
            </view>
          </template>

          <view v-else class="basketball-pk-state-wrap">
            <MobileStateCard :title="basketballPkPageCopy.playerEmptyTitle" :message="basketballPkPageCopy.playerEmptyMessage" />
          </view>
        </template>
      </MobileWorkbenchPageShell>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
