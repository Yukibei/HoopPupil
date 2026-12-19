<script setup lang="ts">
import { computed, ref } from 'vue'
import { onHide, onLoad, onPullDownRefresh, onShow, onUnload } from '@dcloudio/uni-app'
import AppPageHeader from '../_components/AppPageHeader.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import { useAuthStore } from '../../store/auth'
import { getCurrentPageUrl, openLoginPage, buildPageUrl } from '../../utils/auth'
import { BASKETBALL_PAGE_ROUTES, COMMUNITY_PAGE_ROUTES } from '../../utils/pageRoutes'
import MatchDetailMiddleDeck from './match-detail/components/MatchDetailMiddleDeck.vue'
import MatchDetailEngagement from './match-detail/components/MatchDetailEngagement.vue'
import MatchDetailStatsHub from './match-detail/components/MatchDetailStatsHub.vue'
import { matchDetailPageCopy } from './match-detail/page-copy'
import { useMatchDetailSocial } from './match-detail/social/useMatchDetailSocial'
import { useMatchDetailPage } from './match-detail/useMatchDetailPage'
import { useMatchDetailView } from './match-detail/useMatchDetailView'

type DetailTabKey = 'story' | 'rating' | 'stats' | 'discussion'

const MATCH_DETAIL_REFRESH_MS = 15000

const nbaMatchHeroImage = 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/match/nba-game-center.jpg'
const authStore = useAuthStore()
const { matchSource, currentMatch, currentHomeTeam, currentAwayTeam, homeStats, awayStats, loading, errorMessage, setPageQuery, loadMatchDetail } =
  useMatchDetailPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const heroImage = computed(() => currentMatch.value?.coverImg || nbaMatchHeroImage)
const heroImageMode = computed(() => currentMatch.value?.coverImg ? 'aspectFill' : 'aspectFit')
const {
  homeTopPlayers,
  awayTopPlayers,
  focusLeader,
  toolbarDateLabel,
  toolbarVenueLabel,
  toolbarStatusLabel,
  homeTeamLabel,
  awayTeamLabel,
  homeInitial,
  awayInitial,
  paceValue,
  maxLeadValue,
  avgGapValue,
  gameStoryTitle,
  gameStoryDetail,
  comparisonRows,
  hasReliableLiveStats
} = useMatchDetailView({ currentMatch, currentHomeTeam, currentAwayTeam, homeStats, awayStats, loading })
const canOpenFocusPlayer = computed(() => Boolean(focusLeader.value?.playerId) && Boolean(discussionGameId.value))
const focusAvatarUrl = computed(() => focusLeader.value?.avatarUrl || '')
const detailTabs: Array<{ key: DetailTabKey; label: string }> = [
  { key: 'story', label: '比赛脉络' },
  { key: 'rating', label: '球员评分' },
  { key: 'stats', label: '统计' },
  { key: 'discussion', label: '讨论' }
]
const activeDetailTab = ref<DetailTabKey>('story')
const {
  loadingSocial,
  socialError,
  discussionGameId,
  gameRatingSummary,
  homePlayerRows,
  awayPlayerRows,
  playerPerformanceRows,
  postPreviewRows,
  loadMatchSocial,
  openDiscussionComposer,
  openDiscussionPost,
  openGameDiscussion
} = useMatchDetailSocial({ matchSource, currentMatch, homeStats, awayStats })
const shouldAutoRefresh = computed(
  () => isLoggedIn.value && Boolean(currentMatch.value?.matchId || discussionGameId.value)
)
let refreshTimer: ReturnType<typeof setInterval> | null = null
let refreshing = false

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })
const openStatsPage = () => uni.navigateTo({ url: BASKETBALL_PAGE_ROUTES.statsLeaderboard })
const openPlayerRatingPage = (playerId: string) => {
  if (!discussionGameId.value || !playerId) {
    return
  }

  uni.navigateTo({
    url: buildPageUrl(COMMUNITY_PAGE_ROUTES.playerRating, {
      gameId: discussionGameId.value,
      playerId
    })
  })
}
const openFocusPlayer = () => openPlayerRatingPage(focusLeader.value?.playerId || '')
const openPlayerInsight = (playerId: string) => openPlayerRatingPage(playerId)

const stopAutoRefresh = () => {
  if (refreshTimer) {
    clearInterval(refreshTimer)
    refreshTimer = null
  }
}

const syncAutoRefresh = () => {
  stopAutoRefresh()
  if (!shouldAutoRefresh.value) {
    return
  }

  refreshTimer = setInterval(() => {
    if (refreshing) {
      return
    }
    void refreshPage(true)
  }, MATCH_DETAIL_REFRESH_MS)
}

const refreshPage = async (silent = false) => {
  if (refreshing) {
    return
  }

  refreshing = true
  try {
    authStore.bootstrap()
    authStore.setActiveTab('home')
    if (!authStore.isLoggedIn) {
      stopAutoRefresh()
      return
    }
    await loadMatchDetail()
    await loadMatchSocial()
  } finally {
    refreshing = false
    if (!silent) {
      syncAutoRefresh()
    } else if (!shouldAutoRefresh.value) {
      stopAutoRefresh()
    }
  }
}

onLoad((options) => {
  setPageQuery(options || {})
  void refreshPage()
})

onShow(() => void refreshPage())

onHide(() => {
  stopAutoRefresh()
})

onUnload(() => {
  stopAutoRefresh()
})

onPullDownRefresh(async () => {
  await refreshPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="match-detail-page">
    <AppPageHeader subtitle="比赛详情" />

    <template v-if="!isLoggedIn">
      <view class="match-detail-page__state">
        <MobileStateCard
          :title="matchDetailPageCopy.loginTitle"
          :message="matchDetailPageCopy.loginMessage"
          :button-text="matchDetailPageCopy.loginButton"
          @action="openLogin"
        />
      </view>
    </template>

    <template v-else-if="errorMessage">
      <view class="match-detail-page__state">
        <MobileStateCard :title="matchDetailPageCopy.errorTitle" :message="errorMessage" tone="error" />
      </view>
    </template>

    <template v-else-if="loading && !currentMatch">
      <view class="match-detail-page__state">
        <MobileStateCard :message="matchDetailPageCopy.loadingMessage" />
      </view>
    </template>

    <template v-else-if="currentMatch">
      <view class="match-detail-hero">
        <image class="match-detail-hero__image" :src="heroImage" :mode="heroImageMode" />
        <view class="match-detail-hero__shade" />

        <view class="match-detail-hero__content">
          <view class="match-detail-hero__meta-top">
            <view class="match-detail-hero__badge">{{ toolbarStatusLabel }}</view>
            <text class="match-detail-hero__meta-line">{{ `${toolbarDateLabel} · ${toolbarVenueLabel}` }}</text>
          </view>

          <view class="match-detail-hero__scoreboard">
            <view class="match-detail-hero__team">
              <view class="match-detail-hero__team-logo">
                <image v-if="currentHomeTeam?.teamLogo" class="match-detail-hero__team-logo-image" :src="currentHomeTeam.teamLogo" mode="aspectFit" />
                <text v-else class="match-detail-hero__team-logo-text">{{ homeInitial }}</text>
              </view>
              <text class="match-detail-hero__team-name">{{ homeTeamLabel }}</text>
              <text class="match-detail-hero__team-meta">{{ currentHomeTeam?.statusLabel || '主队' }}</text>
            </view>

            <view class="match-detail-hero__score-core">
              <text class="match-detail-hero__score">{{ currentMatch.homeScore || '--' }}</text>
              <text class="match-detail-hero__colon">:</text>
              <text class="match-detail-hero__score">{{ currentMatch.awayScore || '--' }}</text>
            </view>

            <view class="match-detail-hero__team match-detail-hero__team--away">
              <view class="match-detail-hero__team-logo">
                <image v-if="currentAwayTeam?.teamLogo" class="match-detail-hero__team-logo-image" :src="currentAwayTeam.teamLogo" mode="aspectFit" />
                <text v-else class="match-detail-hero__team-logo-text">{{ awayInitial }}</text>
              </view>
              <text class="match-detail-hero__team-name">{{ awayTeamLabel }}</text>
              <text class="match-detail-hero__team-meta">{{ currentAwayTeam?.statusLabel || '客队' }}</text>
            </view>
          </view>
        </view>
      </view>

      <view class="match-detail-shell">
        <view class="match-detail-tabs">
          <button
            v-for="tab in detailTabs"
            :key="tab.key"
            class="match-detail-tabs__item"
            :class="{ 'is-active': activeDetailTab === tab.key }"
            @tap="activeDetailTab = tab.key"
          >
            <text>{{ tab.label }}</text>
          </button>
        </view>

        <template v-if="activeDetailTab === 'story'">
          <MatchDetailMiddleDeck
            :toolbar-status-label="toolbarStatusLabel"
            :toolbar-date-label="toolbarDateLabel"
            :toolbar-venue-label="toolbarVenueLabel"
            :game-story-title="gameStoryTitle"
            :game-story-detail="gameStoryDetail"
            :pace-value="paceValue"
            :max-lead-value="maxLeadValue"
            :avg-gap-value="avgGapValue"
            :focus-leader="focusLeader"
            :focus-avatar-url="focusAvatarUrl"
            :can-open-focus-player="canOpenFocusPlayer"
            :home-team-label="homeTeamLabel"
            :away-team-label="awayTeamLabel"
            :home-top-players="homeTopPlayers"
            :away-top-players="awayTopPlayers"
            @open-focus-player="openFocusPlayer"
          />
        </template>

        <template v-else-if="activeDetailTab === 'rating'">
          <MatchDetailEngagement
            mode="rating"
            :home-team-label="homeTeamLabel"
            :away-team-label="awayTeamLabel"
            :home-player-rows="homePlayerRows"
            :away-player-rows="awayPlayerRows"
            :player-rows="playerPerformanceRows"
            :post-rows="postPreviewRows"
            :rating-summary="gameRatingSummary"
            :loading-social="loadingSocial"
            :social-error="socialError"
            @open-player="openPlayerInsight"
            @open-post="openDiscussionPost"
            @create-discussion="openDiscussionComposer"
            @open-discussion-center="openGameDiscussion"
          />
        </template>

        <template v-else-if="activeDetailTab === 'stats'">
          <MatchDetailStatsHub
            :comparison-rows="comparisonRows"
            :pace-value="paceValue"
            :max-lead-value="maxLeadValue"
            :avg-gap-value="avgGapValue"
            :home-team-label="homeTeamLabel"
            :away-team-label="awayTeamLabel"
            :loading="loading"
            :has-reliable-live-stats="hasReliableLiveStats"
            @open-stats="openStatsPage"
          />
        </template>

        <template v-else>
          <MatchDetailEngagement
            mode="discussion"
            :home-team-label="homeTeamLabel"
            :away-team-label="awayTeamLabel"
            :home-player-rows="homePlayerRows"
            :away-player-rows="awayPlayerRows"
            :player-rows="playerPerformanceRows"
            :post-rows="postPreviewRows"
            :rating-summary="gameRatingSummary"
            :loading-social="loadingSocial"
            :social-error="socialError"
            @open-player="openPlayerInsight"
            @open-post="openDiscussionPost"
            @create-discussion="openDiscussionComposer"
            @open-discussion-center="openGameDiscussion"
          />
        </template>
      </view>
    </template>

    <template v-else>
      <view class="match-detail-page__state">
        <MobileStateCard :message="matchDetailPageCopy.loadingMessage" />
      </view>
    </template>
  </view>
</template>

<style scoped src="./match-detail/index.scss" lang="scss"></style>
