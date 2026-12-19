<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import BasketballHubIcon from '../../_components/BasketballHubIcon.vue'
import type { BasketballShotChartZoneTone } from '../../../../utils/basketball/shot-chart'
import { useAuthStore } from '../../../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../../../utils/auth'
import { BASKETBALL_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import { useShotChartPage } from '../useShotChartPage'

const authStore = useAuthStore()
const {
  players,
  selectedPlayerId,
  currentPlayer,
  heatmap,
  viewModel,
  coverageNotes,
  loading,
  loadingHeatmap,
  errorMessage,
  selectPlayer,
  loadPage
} = useShotChartPage()
const playerAvatarFailed = ref(false)

const isLoggedIn = computed(() => authStore.isLoggedIn)
const playerOptions = computed(() => players.value.slice(0, 6))
const playerStats = computed(() => viewModel.value.summaryCards.slice(0, 3))
const zoneMap = computed(() =>
  viewModel.value.zoneRows.reduce<Record<string, (typeof viewModel.value.zoneRows)[number]>>((map, item) => {
    map[item.zoneCode] = item
    return map
  }, {})
)
const statusText = computed(() => {
  if (errorMessage.value) {
    return '加载异常'
  }

  if (loading.value || loadingHeatmap.value) {
    return '热图同步中'
  }

  return currentPlayer.value ? '样本已就绪' : '等待样本'
})
const playerAvatarUrl = computed(() =>
  !playerAvatarFailed.value && currentPlayer.value?.avatarUrl
    ? currentPlayer.value.avatarUrl
    : ''
)
const tableRows = computed(() => {
  if (viewModel.value.zoneRows.length) {
    return viewModel.value.zoneRows
  }

  return [
    { zoneName: '三秒区内', fgAttempted: heatmap.value.summary.totalAttempted, fgMade: heatmap.value.summary.totalMade, fgPct: heatmap.value.summary.paintPct, zoneCode: 'paint' },
    { zoneName: '中距离', fgAttempted: '0', fgMade: '0', fgPct: heatmap.value.summary.midPct, zoneCode: 'mid' },
    { zoneName: '三分线外', fgAttempted: '0', fgMade: '0', fgPct: heatmap.value.summary.threePct, zoneCode: 'three' }
  ]
})
const playerHeadline = computed(() => {
  if (!currentPlayer.value) {
    return '等待同步球员'
  }

  return [currentPlayer.value.teamName, currentPlayer.value.positionLabel]
    .filter(Boolean)
    .join(' · ') || '球队待同步'
})
const footerTips = computed(() => {
  const lines = [
    coverageNotes.value[0] || '',
    viewModel.value.coverageText,
    currentPlayer.value?.remark || ''
  ]
  return Array.from(new Set(lines.filter(Boolean))).slice(0, 3)
})
const resolveZone = (key: 'paint' | 'mid' | 'three') => zoneMap.value[key] || null
const resolvePct = (key: 'paint' | 'mid' | 'three') =>
  resolveZone(key)?.fgPct || heatmap.value.summary[`${key}Pct`]
const resolveTone = (key: 'paint' | 'mid' | 'three'): BasketballShotChartZoneTone =>
  resolveZone(key)?.tone || 'warm'

const courtHotspots = computed(() => [
  { key: 'left-corner', label: '左底角', value: resolvePct('three'), tone: resolveTone('three') },
  { key: 'paint', label: '篮下', value: resolvePct('paint'), tone: resolveTone('paint') },
  { key: 'right-corner', label: '右底角', value: resolvePct('three'), tone: resolveTone('three') },
  { key: 'left-mid', label: '中左', value: resolvePct('mid'), tone: resolveTone('mid') },
  { key: 'right-mid', label: '中右', value: resolvePct('mid'), tone: resolveTone('mid') },
  { key: 'top', label: '弧顶', value: resolvePct('three'), tone: resolveTone('three') }
])

const openLogin = () => {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

const openPlayerDetail = () => {
  if (!currentPlayer.value?.playerId) {
    return
  }

  uni.navigateTo({ url: `${BASKETBALL_PAGE_ROUTES.playerDetail}?playerId=${currentPlayer.value.playerId}` })
}

const openStatsPage = () => {
  uni.navigateTo({ url: BASKETBALL_PAGE_ROUTES.statsLeaderboard })
}

const openPkPage = () => {
  uni.navigateTo({ url: BASKETBALL_PAGE_ROUTES.pk })
}

const openCenterPage = () => {
  uni.reLaunch({ url: BASKETBALL_PAGE_ROUTES.center })
}

const markPlayerAvatarFailed = () => {
  playerAvatarFailed.value = true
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

watch(
  () => currentPlayer.value?.playerId,
  () => {
    playerAvatarFailed.value = false
  }
)

onPullDownRefresh(async () => {
  await refreshPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="basketball-shot-chart-page">
    <AppPageHeader subtitle="投篮热图" />

    <view class="basketball-shot-chart-page__body">
      <view v-if="!isLoggedIn" class="basketball-shot-chart-state">
        <MobileStateCard
          title="登录后查看投篮热图"
          message="登录后可按球员切换样本，查看半场热区、分区明细和后续 PK 链路。"
          button-text="去登录"
          @action="openLogin"
        />
      </view>

      <template v-else>
        <view v-if="errorMessage" class="basketball-shot-chart-state">
          <MobileStateCard title="投篮热图加载失败" :message="errorMessage" tone="error" />
        </view>

        <template v-else>
          <view class="basketball-shot-player-card">
            <view class="basketball-shot-player-card__avatar-shell">
              <view class="basketball-shot-player-card__avatar">
                <image
                  v-if="playerAvatarUrl"
                  class="basketball-shot-player-card__avatar-image"
                  :src="playerAvatarUrl"
                  mode="aspectFill"
                  @error="markPlayerAvatarFailed"
                />
                <text v-else class="basketball-shot-player-card__avatar-text">{{ currentPlayer?.playerName?.slice(0, 1) || '球' }}</text>
                <text class="basketball-shot-player-card__badge">{{ currentPlayer?.positionLabel || '--' }}</text>
              </view>
            </view>

            <view class="basketball-shot-player-card__body">
              <view class="basketball-shot-player-card__head">
                <view class="basketball-shot-player-card__identity">
                  <text class="basketball-shot-player-card__name">{{ currentPlayer?.playerName || '等待同步球员' }}</text>
                  <text class="basketball-shot-player-card__team">{{ playerHeadline }}</text>
                </view>
                <view class="basketball-shot-player-card__status">
                  <text>{{ statusText }}</text>
                </view>
              </view>

              <view class="basketball-shot-player-card__stats">
                <view v-for="item in playerStats" :key="item.key" class="basketball-shot-player-card__stat">
                  <text class="basketball-shot-player-card__stat-value">{{ item.value }}</text>
                  <text class="basketball-shot-player-card__stat-label">{{ item.label }}</text>
                </view>
              </view>
            </view>
          </view>

          <view class="basketball-shot-player-switch">
            <button
              v-for="item in playerOptions"
              :key="item.playerId"
              class="basketball-shot-player-switch__chip"
              :class="{ 'basketball-shot-player-switch__chip--active': selectedPlayerId === item.playerId }"
              @tap="selectPlayer(item.playerId)"
            >
              {{ item.playerName }}
            </button>
          </view>

          <view class="basketball-shot-chart-section">
            <view class="basketball-shot-chart-section__head">
              <view class="basketball-shot-chart-section__title-wrap">
                <text class="basketball-shot-chart-section__bar" />
                <text class="basketball-shot-chart-section__title">投篮热图</text>
              </view>
              <view class="basketball-shot-chart-section__season">
                <text>{{ currentPlayer?.teamName || statusText }}</text>
              </view>
            </view>

            <view class="basketball-shot-chart-card">
              <svg class="basketball-shot-chart-card__svg" viewBox="0 0 150 140" fill="none">
                <rect x="0" y="0" width="150" height="140" class="court-line court-line--frame" />
                <path d="M 9,0 L 9,30 A 66 66 0 0 0 141,30 L 141,0" class="court-line" />
                <rect x="50.5" y="0" width="49" height="58" class="court-line" />
                <circle cx="75" cy="58" r="18" class="court-line" />
                <path d="M 62.5,15.75 A 12.5 12.5 0 0 0 87.5,15.75" class="court-line court-line--soft" />
                <line x1="66" y1="12" x2="84" y2="12" class="court-line court-line--backboard" />
                <circle cx="75" cy="15.75" r="3.5" class="court-line court-line--rim" />
                <path d="M 57,140 A 18 18 0 0 1 93,140" class="court-line court-line--soft" />
              </svg>

              <view
                v-for="item in courtHotspots"
                :key="item.key"
                class="basketball-shot-chart-card__spot"
                :class="[`basketball-shot-chart-card__spot--${item.key}`, `basketball-shot-chart-card__spot--${item.tone}`]"
              />

              <view
                v-for="item in courtHotspots"
                :key="`${item.key}-label`"
                class="basketball-shot-chart-card__label"
                :class="[`basketball-shot-chart-card__label--${item.key}`, `basketball-shot-chart-card__label--${item.tone}`]"
              >
                <text class="basketball-shot-chart-card__label-name">{{ item.label }}</text>
                <text class="basketball-shot-chart-card__label-value">{{ item.value }}</text>
              </view>
            </view>
          </view>

          <view class="basketball-shot-table">
            <view class="basketball-shot-table__head">
              <text>区域</text>
              <text>出手</text>
              <text>命中</text>
              <text>命中率</text>
            </view>

            <view v-for="item in tableRows" :key="item.zoneCode" class="basketball-shot-table__row">
              <text class="basketball-shot-table__zone">{{ item.zoneName }}</text>
              <text class="basketball-shot-table__num">{{ item.fgAttempted }}</text>
              <text class="basketball-shot-table__num">{{ item.fgMade }}</text>
              <text class="basketball-shot-table__pct">{{ item.fgPct }}</text>
            </view>
          </view>

          <view class="basketball-shot-actions">
            <view class="basketball-shot-actions__card" @tap="openStatsPage">
              <BasketballHubIcon name="stats" class="basketball-shot-actions__icon" />
              <text class="basketball-shot-actions__title">数据榜单</text>
            </view>
            <view class="basketball-shot-actions__card" @tap="openPkPage">
              <BasketballHubIcon name="arrow" class="basketball-shot-actions__icon" />
              <text class="basketball-shot-actions__title">球员 PK</text>
            </view>
            <view class="basketball-shot-actions__card" @tap="openPlayerDetail">
              <BasketballHubIcon name="ranking" class="basketball-shot-actions__icon" />
              <text class="basketball-shot-actions__title">球员档案</text>
            </view>
            <view class="basketball-shot-actions__card" @tap="openCenterPage">
              <BasketballHubIcon name="court" class="basketball-shot-actions__icon" />
              <text class="basketball-shot-actions__title">篮球中心</text>
            </view>
          </view>

          <view class="basketball-shot-footer">
            <text v-for="item in footerTips" :key="item" class="basketball-shot-footer__text">{{ item }}</text>
          </view>
        </template>
      </template>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
