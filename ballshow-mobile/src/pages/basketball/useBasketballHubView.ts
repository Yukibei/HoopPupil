import { computed, ref } from 'vue'
import { getNbaSchedule, type NbaScheduleMatch } from '../../api/dashboard.js'
import { useAuthStore } from '../../store/auth'
import { appGuestAvatar, appMediaFallback } from '../../utils/brand'
import { buildPageUrl } from '../../utils/auth'
import { createTodayMatchDate } from '../../utils/basketball'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import { resolveUserAvatarUrl } from '../../utils/media/avatar'
import { basketballHeroLocalImage } from '../../utils/media/localGallery'
import { BASKETBALL_PAGE_ROUTES } from '../../utils/pageRoutes'
import { listBasketballCourtCards } from './court/court-directory'
import {
  toLocalLiveMatchCard,
  toNbaLiveMatchCard,
  type LiveMatchCard
} from './live-match-card.js'
import {
  formatNbaScheduleDateLabel,
  pickNbaScheduleWindow,
  shiftNbaScheduleDate,
  type NbaScheduleWindowCollection,
  type NbaScheduleWindowMode
} from './nba-schedule-fallback.js'
import { useBasketballPage } from './useBasketballPage'

const heroRemoteImage = resolveDisplayImageUrl(basketballHeroLocalImage, appMediaFallback)

const openPage = (url: string) => {
  uni.navigateTo({ url })
}

export const useBasketballHubView = () => {
  const authStore = useAuthStore()
  const page = useBasketballPage()
  const heroImage = ref(heroRemoteImage)
  const courtImageOverrides = ref<Record<string, string>>({})
  const nbaFallbackMatches = ref<LiveMatchCard[]>([])
  const nbaFallbackMode = ref<NbaScheduleWindowMode>('none')
  const nbaFallbackDate = ref('')
  const hiddenLiveTeamLogos = ref<Record<string, true>>({})

  const availableCourts = computed(() => listBasketballCourtCards({ availableOnly: true }))
  const nearbyCourts = computed(() =>
    availableCourts.value.slice(0, 2).map((court) => ({
      ...court,
      imageSrc: courtImageOverrides.value[court.courtId] || court.coverImage || appMediaFallback
    }))
  )
  const teamLogoMap = computed(() =>
    page.teams.value.reduce<Record<string, string>>((map, team) => {
      if (team.teamId && team.teamLogo) {
        map[team.teamId] = team.teamLogo
      }

      return map
    }, {})
  )

  const localLiveMatches = computed<LiveMatchCard[]>(() =>
    page.matches.value.slice(0, 3).map((match) => toLocalLiveMatchCard(match, teamLogoMap.value))
  )
  const realtimeMeta = computed(
    () => page.realtimeWarning.value || page.dataFreshnessSummary.value
  )

  const liveMatches = computed<LiveMatchCard[]>(() =>
    localLiveMatches.value.length ? localLiveMatches.value : nbaFallbackMatches.value
  )
  const liveSectionEyebrow = computed(() =>
    !localLiveMatches.value.length && nbaFallbackMode.value === 'next' ? 'NBA Preview' : 'Real-time'
  )
  const liveSectionTitle = computed(() =>
    !localLiveMatches.value.length && nbaFallbackMode.value === 'next' ? 'NEXT UP' : 'LIVE NOW'
  )

  const heroMeta = computed(() => {
    if (localLiveMatches.value.length) {
      return `${availableCourts.value.length} 个球场开放 · ${localLiveMatches.value.length} 场比赛进行中`
    }

    if (nbaFallbackMatches.value.length) {
      if (nbaFallbackMode.value === 'next' && nbaFallbackDate.value) {
        return `${availableCourts.value.length} 个球场开放 · ${formatNbaScheduleDateLabel(nbaFallbackDate.value)} 下一比赛日 ${nbaFallbackMatches.value.length} 场赛程`
      }

      return `${availableCourts.value.length} 个球场开放 · NBA 今日 ${nbaFallbackMatches.value.length} 场赛程`
    }

    return `${availableCourts.value.length} 个球场开放 · 今日 NBA 无比赛`
  })
  const headerAvatar = computed(() => resolveUserAvatarUrl(authStore.profile?.avatar, appGuestAvatar))
  const visibleLiveMatches = computed<LiveMatchCard[]>(() =>
    liveMatches.value.map((match) => ({
      ...match,
      homeLogoUrl: hiddenLiveTeamLogos.value[`${match.matchId}-home`] ? '' : match.homeLogoUrl,
      awayLogoUrl: hiddenLiveTeamLogos.value[`${match.matchId}-away`] ? '' : match.awayLogoUrl
    }))
  )

  const resetNbaFallbackMatches = () => {
    nbaFallbackMatches.value = []
    nbaFallbackMode.value = 'none'
    nbaFallbackDate.value = ''
  }

  const loadNbaFallbackMatches = async () => {
    const today = createTodayMatchDate()
    const scheduleByDate: NbaScheduleWindowCollection = {}
    scheduleByDate[today] = (await getNbaSchedule()).data || []

    if (!scheduleByDate[today].length) {
      for (let offset = 1; offset <= 7; offset += 1) {
        const nextDate = shiftNbaScheduleDate(today, offset)
        scheduleByDate[nextDate] = (await getNbaSchedule({ date: nextDate })).data || []

        if (scheduleByDate[nextDate].length) {
          break
        }
      }
    }

    const selectedWindow = pickNbaScheduleWindow({
      today,
      scheduleByDate,
      searchDays: 7
    })

    nbaFallbackMode.value = selectedWindow.mode
    nbaFallbackDate.value = selectedWindow.scheduleDate
    nbaFallbackMatches.value = selectedWindow.matches
      .slice(0, 3)
      .map((match) => toNbaLiveMatchCard(match, selectedWindow.mode, selectedWindow.scheduleDate))
  }

  const refreshHub = async () => {
    authStore.bootstrap()
    authStore.setActiveTab('basketball')
    hiddenLiveTeamLogos.value = {}
    await page.refreshPage()

    if (page.matches.value.length) {
      resetNbaFallbackMatches()
      return
    }

    try {
      await loadNbaFallbackMatches()
    } catch {
      resetNbaFallbackMatches()
    }
  }

  const openCourtList = () => openPage(BASKETBALL_PAGE_ROUTES.courtList)
  const openStats = () => openPage(BASKETBALL_PAGE_ROUTES.statsLeaderboard)
  const openMine = () => authStore.switchTab('mine', '/pages/mine/index')

  const openMatchDetail = (matchId: string) => {
    if (!matchId) {
      return
    }

    openPage(`${BASKETBALL_PAGE_ROUTES.matchDetail}?matchId=${matchId}`)
  }

  const openNbaMatchDetail = (match: LiveMatchCard) => {
    openPage(
      buildPageUrl(BASKETBALL_PAGE_ROUTES.matchDetail, {
        source: 'nba',
        gameId: match.matchId,
        homeTeamName: match.homeTeamName,
        awayTeamName: match.awayTeamName,
        homeScore: match.homeScore,
        awayScore: match.awayScore,
        status: match.statusKey,
        statusLabel: match.statusLabel,
        gameTime: match.gameTime,
        scheduleMode: match.scheduleMode,
        scheduleDate: match.scheduleDate
      })
    )
  }

  const openLiveMatch = (match: LiveMatchCard) => {
    if (match.source === 'local') {
      openMatchDetail(match.matchId)
      return
    }

    openNbaMatchDetail(match)
  }

  const handleLiveTeamLogoError = (matchId: string, side: 'home' | 'away') => {
    hiddenLiveTeamLogos.value = {
      ...hiddenLiveTeamLogos.value,
      [`${matchId}-${side}`]: true
    }
  }

  const openCourtDetail = (courtId: string) => {
    if (!courtId) {
      return
    }

    openPage(`${BASKETBALL_PAGE_ROUTES.courtDetail}?courtId=${courtId}`)
  }

  const openCourtBooking = (courtId: string) => {
    if (!courtId) {
      return
    }

    openPage(`${BASKETBALL_PAGE_ROUTES.courtBooking}?courtId=${courtId}`)
  }

  const openQuickPlayer = () => openStats()
  const openQuickCalendar = () => {
    const topMatch = liveMatches.value[0]

    if (!topMatch) {
      openStats()
      return
    }

    openLiveMatch(topMatch)
  }

  const handleHeroImageError = () => {
    heroImage.value = appMediaFallback
  }

  const handleCourtImageError = (courtId: string) => {
    courtImageOverrides.value = {
      ...courtImageOverrides.value,
      [courtId]: appMediaFallback
    }
  }

  return {
    ...page,
    headerAvatar,
    heroImage,
    heroMeta,
    liveSectionEyebrow,
    liveSectionTitle,
    realtimeMeta,
    liveMatches: visibleLiveMatches,
    nearbyCourts,
    refreshHub,
    openCourtList,
    openStats,
    openMine,
    openLiveMatch,
    openMatchDetail,
    openCourtDetail,
    openCourtBooking,
    openQuickPlayer,
    openQuickCalendar,
    handleHeroImageError,
    handleLiveTeamLogoError,
    handleCourtImageError
  }
}
