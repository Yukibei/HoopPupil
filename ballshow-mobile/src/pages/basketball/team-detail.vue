<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../_components/AppPageHeader.vue'
import MobileWorkbenchPageShell from '../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../_components/MobileWorkbenchSectionCard.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import BasketballHubIcon from './_components/BasketballHubIcon.vue'
import { useAuthStore } from '../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { BASKETBALL_PAGE_ROUTES } from '../../utils/pageRoutes'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import { teamDetailPageCopy } from './team-detail/page-copy'
import { useTeamDetailPage } from './team-detail/useTeamDetailPage'
import { useTeamDetailView } from './team-detail/useTeamDetailView'
import { resolveNbaTeamLogoUrl } from './team-logo-local'

const authStore = useAuthStore()
const {
  currentTeam,
  roster,
  dataFreshnessSummary,
  realtimeWarning,
  sourceNote,
  loading,
  errorMessage,
  setTeamId,
  loadTeamDetail
} = useTeamDetailPage()
const failedRosterAvatarIds = ref<string[]>([])
const failedTeamLogoKeys = ref<string[]>([])

const isLoggedIn = computed(() => authStore.isLoggedIn)
const {
  leadPlayer,
  heroTitle,
  heroDescription,
  heroMetrics,
  heroFootnote,
  toolbarVenueLabel,
  toolbarRosterLabel,
  toolbarStatusLabel,
  teamInitial,
  summaryCards,
  teamSummaryLines,
  coverageNotes
} = useTeamDetailView({ currentTeam, roster, loading })

const resolvedTeamLogo = computed(() => {
  const teamId = currentTeam.value?.teamId || ''
  if (failedTeamLogoKeys.value.includes(teamId)) {
    return ''
  }

  const rawLogo = currentTeam.value?.teamLogo || ''
  if (rawLogo) {
    return resolveDisplayImageUrl(rawLogo, '')
  }

  return resolveNbaTeamLogoUrl(currentTeam.value?.teamName || '')
})

const headerActions = computed(() => [
  {
    key: 'center',
    title: teamDetailPageCopy.centerButton,
    desc: '返回篮球总览',
    icon: 'grid' as const,
    action: openCenter
  },
  {
    key: 'stats',
    title: teamDetailPageCopy.statsButton,
    desc: '查看最新榜单',
    icon: 'stats' as const,
    action: openStatsPage
  },
  {
    key: 'focus',
    title: teamDetailPageCopy.focusPlayerButton,
    desc: leadPlayer.value ? `进入 ${leadPlayer.value.playerName}` : '等待阵容同步',
    icon: 'ranking' as const,
    action: openLeadPlayer,
    disabled: !leadPlayer.value
  }
])
const mergedCoverageNotes = computed(() => {
  const notes = [...coverageNotes.value]
  if (sourceNote.value) {
    notes.unshift(sourceNote.value)
  }
  const realtimeNote = realtimeWarning.value || dataFreshnessSummary.value
  if (realtimeNote) {
    notes.unshift(realtimeNote)
  }
  return notes
})

function openLogin() {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

function openCenter() {
  uni.reLaunch({ url: BASKETBALL_PAGE_ROUTES.center })
}

function openPlayerDetail(playerId: string) {
  if (!/^\d+$/.test(String(playerId || '').trim())) {
    return
  }
  uni.navigateTo({ url: `${BASKETBALL_PAGE_ROUTES.playerDetail}?playerId=${playerId}` })
}

function openLeadPlayer() {
  openPlayerDetail(leadPlayer.value?.playerId || '')
}

function openStatsPage() {
  uni.navigateTo({ url: BASKETBALL_PAGE_ROUTES.statsLeaderboard })
}

function resolveRosterAvatar(playerId: string, avatarUrl: string) {
  if (!avatarUrl || failedRosterAvatarIds.value.includes(playerId)) {
    return ''
  }
  return resolveDisplayImageUrl(avatarUrl, '')
}

function markRosterAvatarFailed(playerId: string) {
  if (!playerId || failedRosterAvatarIds.value.includes(playerId)) {
    return
  }
  failedRosterAvatarIds.value = [...failedRosterAvatarIds.value, playerId]
}

function markTeamLogoFailed(teamId: string) {
  if (!teamId || failedTeamLogoKeys.value.includes(teamId)) {
    return
  }
  failedTeamLogoKeys.value = [...failedTeamLogoKeys.value, teamId]
}

const refreshPage = async () => {
  authStore.bootstrap()
  authStore.setActiveTab('home')
  if (!authStore.isLoggedIn) {
    return
  }
  failedRosterAvatarIds.value = []
  failedTeamLogoKeys.value = []
  await loadTeamDetail()
}

onLoad((options) => {
  setTeamId(String(options?.teamId || ''))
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
  <view class="team-detail-page">
    <AppPageHeader :subtitle="teamDetailPageCopy.topbarTitle" :back-url="BASKETBALL_PAGE_ROUTES.center">
      <view class="team-detail-header-action" @tap="openCenter">
        <BasketballHubIcon name="grid" class="team-detail-header-action__icon" />
      </view>
    </AppPageHeader>

    <view class="team-detail-page__shell">
      <MobileWorkbenchPageShell
        :eyebrow="teamDetailPageCopy.heroEyebrow"
        :title="heroTitle"
        :description="heroDescription"
        :metrics="heroMetrics"
        :footnote="heroFootnote"
      >
        <template #toolbar>
          <view class="team-detail-hero__toolbar">
            <view class="team-detail-hero__badge">
              <text>{{ toolbarVenueLabel }}</text>
            </view>
            <view class="team-detail-hero__badge team-detail-hero__badge--ghost">
              <text>{{ toolbarRosterLabel }}</text>
            </view>
            <view class="team-detail-hero__badge team-detail-hero__badge--ghost">
              <text>{{ toolbarStatusLabel }}</text>
            </view>
          </view>
        </template>

        <template #heroFooter>
          <view class="team-detail-hero">
            <view class="team-detail-hero__identity">
              <view class="team-detail-hero__logo" :style="{ background: currentTeam?.teamColor || '#1d4ed8' }">
                <image
                  v-if="resolvedTeamLogo"
                  class="team-detail-hero__logo-image"
                  :src="resolvedTeamLogo"
                  mode="aspectFit"
                  @error="markTeamLogoFailed(currentTeam?.teamId || '')"
                />
                <text v-else class="team-detail-hero__logo-text">{{ teamInitial }}</text>
              </view>
              <view class="team-detail-hero__copy">
                <text class="team-detail-hero__eyebrow">{{ teamDetailPageCopy.heroEyebrow }}</text>
                <text class="team-detail-hero__title">{{ heroTitle }}</text>
                <text class="team-detail-hero__meta">{{ heroDescription }}</text>
                <text class="team-detail-hero__remark">{{ heroFootnote }}</text>
              </view>
            </view>
            <view class="team-detail-hero__focus">
              <text class="team-detail-hero__focus-label">{{ teamDetailPageCopy.focusTitle }}</text>
              <text class="team-detail-hero__focus-value">{{ leadPlayer?.playerName || toolbarRosterLabel }}</text>
              <text class="team-detail-hero__focus-text">
                {{ leadPlayer ? `${leadPlayer.positionLabel} / #${leadPlayer.jerseyNumber || '--'}` : teamDetailPageCopy.focusWaitingText }}
              </text>
              <text class="team-detail-hero__focus-text">{{ toolbarStatusLabel }}</text>
            </view>
          </view>
        </template>

        <view v-if="!isLoggedIn" class="team-detail-state-wrap">
          <MobileStateCard
            :title="teamDetailPageCopy.loginTitle"
            :message="teamDetailPageCopy.loginMessage"
            :button-text="teamDetailPageCopy.loginButton"
            @action="openLogin"
          />
        </view>
        <template v-else>
          <view v-if="errorMessage" class="team-detail-state-wrap">
            <MobileStateCard :title="teamDetailPageCopy.errorTitle" :message="errorMessage" tone="error" />
          </view>
          <view v-else-if="loading && !currentTeam" class="team-detail-state-wrap">
            <MobileStateCard :message="teamDetailPageCopy.loadingMessage" />
          </view>
          <template v-else-if="currentTeam">
            <MobileWorkbenchSectionCard
              :step="teamDetailPageCopy.sections.profile.step"
              :title="teamDetailPageCopy.sections.profile.title"
              :description="teamDetailPageCopy.sections.profile.description"
            >
              <view class="team-profile-grid">
                <view v-for="item in summaryCards" :key="item.key" class="team-profile-card">
                  <text class="team-profile-card__label">{{ item.label }}</text>
                  <text class="team-profile-card__value">{{ item.value }}</text>
                </view>
              </view>
            </MobileWorkbenchSectionCard>

            <MobileWorkbenchSectionCard
              :step="teamDetailPageCopy.sections.context.step"
              :title="teamDetailPageCopy.sections.context.title"
              :description="teamDetailPageCopy.sections.context.description"
            >
              <view class="team-panel">
                <text
                  v-for="line in teamSummaryLines.length ? teamSummaryLines : [teamDetailPageCopy.contextFallback]"
                  :key="line"
                  class="team-panel__line"
                >
                  {{ line }}
                </text>
              </view>
            </MobileWorkbenchSectionCard>

            <MobileWorkbenchSectionCard
              :step="teamDetailPageCopy.sections.roster.step"
              :title="teamDetailPageCopy.sections.roster.title"
              :description="teamDetailPageCopy.sections.roster.description"
            >
              <view v-if="roster.length" class="roster-list">
                <view v-for="player in roster" :key="player.playerId" class="roster-item" @tap="openPlayerDetail(player.playerId)">
                  <view class="roster-item__avatar">
                    <image
                      v-if="resolveRosterAvatar(player.playerId, player.avatarUrl)"
                      class="roster-item__avatar-image"
                      :src="resolveRosterAvatar(player.playerId, player.avatarUrl)"
                      mode="aspectFill"
                      @error="markRosterAvatarFailed(player.playerId)"
                    />
                    <text v-else class="roster-item__avatar-text">{{ player.playerName.slice(0, 1) }}</text>
                  </view>
                  <view class="roster-item__body">
                    <view class="roster-item__head">
                      <text class="roster-item__title">{{ player.playerName }}</text>
                      <text class="roster-item__tag">#{{ player.jerseyNumber || '--' }}</text>
                    </view>
                    <text class="roster-item__meta">{{ player.positionLabel }} / {{ player.heightLabel }}</text>
                    <text class="roster-item__meta">{{ player.weightLabel }} / {{ player.statusLabel }}</text>
                  </view>
                </view>
              </view>
              <view v-else class="team-empty-card">
                <text>{{ teamDetailPageCopy.noRosterData }}</text>
              </view>
            </MobileWorkbenchSectionCard>

            <MobileWorkbenchSectionCard
              :step="teamDetailPageCopy.sections.next.step"
              :title="teamDetailPageCopy.sections.next.title"
              :description="teamDetailPageCopy.sections.next.description"
            >
              <view class="team-note-list">
                <view v-for="note in mergedCoverageNotes" :key="note" class="team-note-card">
                  <text class="team-note-card__dot" />
                  <text class="team-note-card__text">{{ note }}</text>
                </view>
              </view>
              <view class="team-action-grid">
                <view
                  v-for="item in headerActions"
                  :key="item.key"
                  class="team-action-card"
                  :class="{ 'team-action-card--disabled': item.disabled }"
                  @tap="!item.disabled && item.action()"
                >
                  <view class="team-action-card__icon-wrap">
                    <BasketballHubIcon :name="item.icon" class="team-action-card__icon" />
                  </view>
                  <text class="team-action-card__title">{{ item.title }}</text>
                  <text class="team-action-card__desc">{{ item.desc }}</text>
                </view>
              </view>
            </MobileWorkbenchSectionCard>
          </template>
          <view v-else class="team-detail-state-wrap">
            <MobileStateCard :message="teamDetailPageCopy.loadingMessage" />
          </view>
        </template>
      </MobileWorkbenchPageShell>
    </view>
  </view>
</template>

<style scoped src="./team-detail/index.scss" lang="scss"></style>
