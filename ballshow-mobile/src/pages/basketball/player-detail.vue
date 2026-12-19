<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { onLoad, onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../_components/AppPageHeader.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import BasketballShotZoneList from './_components/BasketballShotZoneList.vue'
import BasketballHubIcon from './_components/BasketballHubIcon.vue'
import { useAuthStore } from '../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { BASKETBALL_PAGE_ROUTES } from '../../utils/pageRoutes'
import { playerDetailPageCopy } from './player-detail/page-copy'
import { usePlayerDetailPage } from './player-detail/usePlayerDetailPage'
import { usePlayerDetailView } from './player-detail/usePlayerDetailView'

const authStore = useAuthStore()
const {
  currentPlayer,
  currentTeam,
  seasonAverages,
  heatmap,
  dataFreshnessSummary,
  realtimeWarning,
  sourceNotes,
  loading,
  errorMessage,
  setPlayerId,
  loadPlayerDetail
} = usePlayerDetailPage()
const playerAvatarLoadFailed = ref(false)

const isLoggedIn = computed(() => authStore.isLoggedIn)
const hasTeamDetail = computed(() => Boolean(currentTeam.value?.teamId || currentPlayer.value?.teamId))
const {
  heroTitle,
  heroTeam,
  heroIdentity,
  heroMetaItems,
  heroPrimaryStats,
  heroRemark,
  playerInitial,
  defaultSeasonStats,
  seasonHeadline,
  profileCards,
  teamSummaryLines,
  shotViewModel,
  storyParagraphs
} = usePlayerDetailView({ currentPlayer, currentTeam, seasonAverages, heatmap })
const resolvedPlayerAvatar = computed(() =>
  !playerAvatarLoadFailed.value && currentPlayer.value?.avatarUrl
    ? currentPlayer.value.avatarUrl
    : ''
)
const mergedStoryParagraphs = computed(() => {
  const paragraphs = [...storyParagraphs.value]
  sourceNotes.value
    .slice()
    .reverse()
    .forEach((note) => {
      if (note) {
        paragraphs.unshift(note)
      }
    })
  const realtimeNote = realtimeWarning.value || dataFreshnessSummary.value
  if (realtimeNote) {
    paragraphs.unshift(realtimeNote)
  }
  return paragraphs
})

const actionCards = computed(() => [
  {
    key: 'stats',
    title: playerDetailPageCopy.statsButton,
    desc: '看实时榜单',
    icon: 'stats' as const,
    disabled: false,
    action: openStatsPage
  },
  {
    key: 'shot',
    title: playerDetailPageCopy.shotChartButton,
    desc: '看投篮热区',
    icon: 'court' as const,
    disabled: false,
    action: openShotChartPage
  },
  {
    key: 'team',
    title: playerDetailPageCopy.teamButton,
    desc: hasTeamDetail.value ? '查看球队阵容' : '球队信息待补全',
    icon: 'grid' as const,
    disabled: !hasTeamDetail.value,
    action: openTeamDetail
  }
])

function openLogin() {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

function openTeamDetail() {
  const teamId = currentTeam.value?.teamId || currentPlayer.value?.teamId
  if (!teamId) {
    return
  }
  uni.navigateTo({ url: `${BASKETBALL_PAGE_ROUTES.teamDetail}?teamId=${teamId}` })
}

function openStatsPage() {
  uni.navigateTo({ url: BASKETBALL_PAGE_ROUTES.statsLeaderboard })
}

function openShotChartPage() {
  uni.navigateTo({ url: BASKETBALL_PAGE_ROUTES.shotChart })
}

function markPlayerAvatarFailed() {
  playerAvatarLoadFailed.value = true
}

const refreshPage = async () => {
  authStore.bootstrap()
  authStore.setActiveTab('home')
  if (!authStore.isLoggedIn) {
    return
  }
  await loadPlayerDetail()
}

watch(
  () => currentPlayer.value?.playerId,
  () => {
    playerAvatarLoadFailed.value = false
  }
)

onLoad((options) => {
  setPlayerId(String(options?.playerId || ''))
  void refreshPage()
})

onShow(() => {
  void refreshPage()
})

onPullDownRefresh(async () => {
  await refreshPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="player-detail-page">
    <AppPageHeader :subtitle="playerDetailPageCopy.headerSubtitle" :back-url="BASKETBALL_PAGE_ROUTES.center" />

    <view v-if="!isLoggedIn" class="player-detail-page__shell player-detail-page__shell--state">
      <MobileStateCard
        :title="playerDetailPageCopy.loginTitle"
        :message="playerDetailPageCopy.loginMessage"
        :button-text="playerDetailPageCopy.loginButton"
        @action="openLogin"
      />
    </view>
    <view v-else-if="errorMessage" class="player-detail-page__shell player-detail-page__shell--state">
      <MobileStateCard :title="playerDetailPageCopy.errorTitle" :message="errorMessage" tone="error" />
    </view>
    <view v-else-if="loading && !currentPlayer" class="player-detail-page__shell player-detail-page__shell--state">
      <MobileStateCard :message="playerDetailPageCopy.loadingMessage" />
    </view>
    <template v-else-if="currentPlayer">
      <view class="player-detail-hero-shell">
        <view class="player-detail-hero">
          <view class="player-detail-hero__main">
            <view class="player-detail-hero__avatar-wrap">
              <view class="player-detail-hero__avatar">
                <image
                  v-if="resolvedPlayerAvatar"
                  class="player-detail-hero__avatar-image"
                  :src="resolvedPlayerAvatar"
                  mode="aspectFit"
                  @error="markPlayerAvatarFailed"
                />
                <text v-else class="player-detail-hero__avatar-text">{{ playerInitial }}</text>
              </view>
            </view>

            <view class="player-detail-hero__content">
              <text class="player-detail-hero__name">{{ heroTitle }}</text>
              <text class="player-detail-hero__team">{{ heroTeam }}</text>
              <view v-if="heroIdentity.length" class="player-detail-hero__identity-row">
                <text v-for="item in heroIdentity" :key="item" class="player-detail-hero__identity-pill">{{ item }}</text>
              </view>
            </view>
          </view>

          <view class="player-detail-hero__meta-row">
            <view v-for="item in heroMetaItems" :key="item.key" class="player-detail-hero__meta-item">
              <text class="player-detail-hero__meta-value">{{ item.value }}</text>
              <text class="player-detail-hero__meta-label">{{ item.label }}</text>
            </view>
          </view>

          <view class="player-detail-hero__stat-row">
            <view v-for="item in heroPrimaryStats" :key="item.key" class="player-detail-hero__stat-item">
              <text class="player-detail-hero__stat-value">{{ item.value }}</text>
              <text class="player-detail-hero__stat-label">{{ item.label }}</text>
            </view>
          </view>

          <text class="player-detail-hero__remark">{{ heroRemark }}</text>
        </view>
      </view>

      <view class="player-detail-page__shell">
        <view class="player-detail-content-card">
          <view class="player-section-head">
            <text class="player-section-head__title">{{ playerDetailPageCopy.sections.data.title }}</text>
            <text class="player-section-head__desc">{{ seasonHeadline }}</text>
          </view>
          <view v-if="defaultSeasonStats.length" class="player-data-grid">
            <view v-for="item in defaultSeasonStats" :key="item.key" class="player-data-grid__item">
              <text class="player-data-grid__value">{{ item.value }}</text>
              <text class="player-data-grid__label">{{ item.label }}</text>
            </view>
          </view>
          <view v-else class="player-empty-card">
            <text>{{ playerDetailPageCopy.noSeasonData }}</text>
          </view>
        </view>

        <view class="player-detail-content-card">
          <view class="player-section-head">
            <text class="player-section-head__title">{{ playerDetailPageCopy.sections.season.title }}</text>
            <text class="player-section-head__desc">{{ playerDetailPageCopy.sections.season.description }}</text>
          </view>
          <view v-if="seasonAverages.length" class="season-list">
            <view v-for="item in seasonAverages" :key="item.season" class="season-card">
              <view class="season-card__head">
                <text class="season-card__title">{{ item.season }}</text>
                <text class="season-card__tag">{{ item.games }}{{ playerDetailPageCopy.seasonGamesSuffix }}</text>
              </view>
              <text class="season-card__line">PTS {{ item.avgPoints }} / REB {{ item.avgRebounds }} / AST {{ item.avgAssists }}</text>
              <text class="season-card__line">STL {{ item.avgSteals }} / BLK {{ item.avgBlocks }} / TOV {{ item.avgTurnovers }}</text>
              <text class="season-card__line">FG {{ item.fgPct }} / 3PT {{ item.threePct }} / FT {{ item.ftPct }}</text>
            </view>
          </view>
          <view v-else class="player-empty-card">
            <text>{{ playerDetailPageCopy.noSeasonData }}</text>
          </view>
        </view>

        <view class="player-detail-content-card">
          <view class="player-section-head">
            <text class="player-section-head__title">{{ playerDetailPageCopy.sections.team.title }}</text>
            <text class="player-section-head__desc">{{ playerDetailPageCopy.sections.team.description }}</text>
          </view>
          <view class="player-profile-grid player-profile-grid--inline">
            <view v-for="item in profileCards" :key="item.key" class="player-profile-card">
              <text class="player-profile-card__label">{{ item.label }}</text>
              <text class="player-profile-card__value">{{ item.value }}</text>
            </view>
          </view>
          <view class="team-panel">
            <text v-for="line in teamSummaryLines" :key="line" class="team-panel__line">{{ line }}</text>
            <button class="team-panel__button" :disabled="!hasTeamDetail" @tap="openTeamDetail">{{ playerDetailPageCopy.teamButton }}</button>
          </view>
        </view>

        <view class="player-detail-content-card">
          <view class="player-section-head">
            <text class="player-section-head__title">{{ playerDetailPageCopy.sections.story.title }}</text>
            <text class="player-section-head__desc">{{ playerDetailPageCopy.sections.story.description }}</text>
          </view>
          <view class="player-story-card">
            <text v-for="paragraph in mergedStoryParagraphs" :key="paragraph" class="player-story-card__paragraph">{{ paragraph }}</text>
          </view>
        </view>

        <view class="player-detail-content-card">
          <view class="player-section-head">
            <text class="player-section-head__title">{{ playerDetailPageCopy.sections.heat.title }}</text>
            <text class="player-section-head__desc">{{ playerDetailPageCopy.sections.heat.description }}</text>
          </view>
          <view class="heat-summary-grid">
            <view v-for="item in shotViewModel.summaryCards" :key="item.key" class="heat-summary-card">
              <text class="heat-summary-card__label">{{ item.label }}</text>
              <text class="heat-summary-card__value">{{ item.value }}</text>
              <text class="heat-summary-card__detail">{{ item.detail }}</text>
            </view>
          </view>
          <BasketballShotZoneList v-if="shotViewModel.zoneRows.length" :zones="shotViewModel.zoneRows" />
          <view v-else class="player-empty-card">
            <text>{{ playerDetailPageCopy.noHeatData }}</text>
          </view>
        </view>

        <view class="player-detail-content-card player-detail-content-card--actions">
          <view class="player-section-head">
            <text class="player-section-head__title">{{ playerDetailPageCopy.sections.more.title }}</text>
            <text class="player-section-head__desc">{{ playerDetailPageCopy.sections.more.description }}</text>
          </view>
          <view class="player-action-row">
            <view
              v-for="item in actionCards"
              :key="item.key"
              class="player-action-card"
              :class="{ 'player-action-card--disabled': item.disabled }"
              @tap="!item.disabled && item.action()"
            >
              <view class="player-action-card__icon-wrap">
                <BasketballHubIcon :name="item.icon" class="player-action-card__icon" />
              </view>
              <view class="player-action-card__body">
                <text class="player-action-card__title">{{ item.title }}</text>
                <text class="player-action-card__desc">{{ item.desc }}</text>
              </view>
              <BasketballHubIcon name="arrow" class="player-action-card__arrow" />
            </view>
          </view>
        </view>
      </view>
    </template>
    <view v-else class="player-detail-page__shell player-detail-page__shell--state">
      <MobileStateCard :message="playerDetailPageCopy.loadingMessage" />
    </view>
  </view>
</template>

<style scoped src="./player-detail/index.scss" lang="scss"></style>
