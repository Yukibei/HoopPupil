import { computed, ref } from 'vue'
import {
  getHotPlayers,
  getNbaSchedule,
  getNbaSpotlights,
  getNbaStandings,
  getRecentActivity,
  getReidTrend,
  getTradeTrend,
  type DashboardHotPlayer,
  type DashboardRecentActivity,
  type DashboardTradeTrendPoint,
  type DashboardTrendPoint,
  type NbaScheduleMatch,
  type NbaSpotlightsPayload,
  type NbaStandingsPayload
} from '../../../api/dashboard.js'
import {
  buildMobileDashboardPage,
  parseMobileDashboardOptions,
  type MobileDashboardPayload
} from './mobile-dashboard-directory.js'
import type { MobileDashboardRange } from './mobile-dashboard-types.js'

const formatSnapshotTime = (date = new Date()) => {
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const hours = `${date.getHours()}`.padStart(2, '0')
  const minutes = `${date.getMinutes()}`.padStart(2, '0')
  return `${month}-${day} ${hours}:${minutes}`
}

export const useMobileDashboardPage = () => {
  const range = ref<MobileDashboardRange>('7d')
  const snapshotTime = ref(formatSnapshotTime())
  const payload = ref<MobileDashboardPayload>({})
  let latestRequestId = 0

  const pageModel = computed(() => buildMobileDashboardPage(range.value, payload.value))

  const loadDashboard = async () => {
    const requestId = ++latestRequestId
    const days = range.value === '30d' ? 30 : 7
    const [
      standingsResult,
      spotlightsResult,
      scheduleResult,
      hotPlayersResult,
      activitiesResult,
      reidTrendResult,
      tradeTrendResult
    ] = await Promise.all([
      getNbaStandings().catch(() => null),
      getNbaSpotlights().catch(() => null),
      getNbaSchedule().catch(() => null),
      getHotPlayers({ limit: 3 }).catch(() => null),
      getRecentActivity({ limit: 4 }).catch(() => null),
      getReidTrend({ days }).catch(() => null),
      getTradeTrend({ days }).catch(() => null)
    ])

    if (requestId !== latestRequestId) {
      return
    }

    payload.value = {
      standings: (standingsResult?.data || null) as NbaStandingsPayload | null,
      spotlights: (spotlightsResult?.data || null) as NbaSpotlightsPayload | null,
      schedule: (scheduleResult?.data || []) as NbaScheduleMatch[],
      hotPlayers: (hotPlayersResult?.data || []) as DashboardHotPlayer[],
      recentActivities: (activitiesResult?.data || []) as DashboardRecentActivity[],
      reidTrend: (reidTrendResult?.data || []) as DashboardTrendPoint[],
      tradeTrend: (tradeTrendResult?.data || []) as DashboardTradeTrendPoint[]
    }
    snapshotTime.value = formatSnapshotTime()
  }

  const hydrate = async (options: Record<string, string | undefined> = {}) => {
    range.value = parseMobileDashboardOptions(options).range
    await loadDashboard()
  }

  const selectRange = async (value: MobileDashboardRange) => {
    if (value === range.value) {
      return
    }

    range.value = value
    await loadDashboard()
  }

  const refreshPage = async () => {
    await loadDashboard()
  }

  return {
    range,
    snapshotTime,
    pageModel,
    hydrate,
    selectRange,
    refreshPage
  }
}
