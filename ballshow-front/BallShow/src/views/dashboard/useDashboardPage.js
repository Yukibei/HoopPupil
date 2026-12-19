import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  getSummary,
  getServiceHealth,
  getReidTrend,
  getTradeTrend,
  getRecentActivity,
  getTeamStats,
  getPlayerAbility,
  getMatchTypeDist,
  getPlayerPositionDist,
  getUserLocation,
  getNbaSchedule
} from '@/api/dashboard'
import useSettingsStore from '@/store/modules/settings'

export function useDashboardPage() {
  const settingsStore = useSettingsStore()
  const isDark = computed(() => settingsStore.sideTheme === 'theme-dark')

  const summary = ref({})
  const trendData = ref([])
  const tradeTrend = ref([])
  const recentActivities = ref([])
  const matches = ref([])
  const teamStats = ref([])
  const playerAbility = ref([])
  const matchTypeDist = ref([])
  const playerPositionDist = ref([])
  const userLocation = ref([])
  const days = ref(7)
  const currentTime = ref('')
  const lastRefreshTime = ref('')
  const isRefreshing = ref(false)
  const dashboardDataStatus = ref('checking')
  const serviceHealth = ref({
    backend: 'checking',
    reid: 'checking',
    action: 'checking'
  })
  const refreshInterval = ref(30000)

  let timer = null
  let refreshTimer = null

  function updateTime() {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    const h = String(now.getHours()).padStart(2, '0')
    const min = String(now.getMinutes()).padStart(2, '0')
    const s = String(now.getSeconds()).padStart(2, '0')
    currentTime.value = `${y}-${m}-${d} ${h}:${min}:${s}`
  }

  function loadSummary() {
    return getSummary()
      .then((res) => {
        summary.value = res.data || {}
      })
      .catch((error) => {
        summary.value = {}
        throw error
      })
  }

  function loadTrend() {
    return getReidTrend({ days: days.value })
      .then((res) => {
        trendData.value = res.data || []
      })
      .catch((error) => {
        trendData.value = []
        throw error
      })
  }

  function loadTradeTrend() {
    return getTradeTrend({ days: 7 })
      .then((res) => {
        tradeTrend.value = res.data || []
      })
      .catch((error) => {
        tradeTrend.value = []
        throw error
      })
  }

  function loadActivity() {
    return getRecentActivity({ limit: 20 })
      .then((res) => {
        recentActivities.value = res.data || []
      })
      .catch((error) => {
        recentActivities.value = []
        throw error
      })
  }

  function loadMatches() {
    return getNbaSchedule()
      .then((res) => {
        const matchData = res.data || []
        matches.value = matchData.map((item) => ({
          id: item.gameId,
          homeTeam: item.homeTeam || '主队',
          awayTeam: item.awayTeam || '客队',
          homeTeamId: item.homeTeamId || 0,
          awayTeamId: item.awayTeamId || 0,
          homeScore: item.homeScore,
          awayScore: item.awayScore,
          time: item.gameTime || '',
          status: item.status || 'scheduled'
        }))
      })
      .catch((error) => {
        matches.value = []
        throw error
      })
  }

  function loadTeamStats() {
    return getTeamStats()
      .then((res) => {
        teamStats.value = res.data || []
      })
      .catch((error) => {
        teamStats.value = []
        throw error
      })
  }

  function loadPlayerAbility() {
    return getPlayerAbility()
      .then((res) => {
        playerAbility.value = res.data || []
      })
      .catch((error) => {
        playerAbility.value = []
        throw error
      })
  }

  function loadMatchTypeDist() {
    return getMatchTypeDist()
      .then((res) => {
        const data = res.data || []
        matchTypeDist.value = data.map((item) => ({
          name: item.matchType || '未知',
          value: item.count
        }))
      })
      .catch((error) => {
        matchTypeDist.value = []
        throw error
      })
  }

  function loadPlayerPositionDist() {
    return getPlayerPositionDist()
      .then((res) => {
        const data = res.data || []
        playerPositionDist.value = data.map((item) => ({
          name: item.position || '未知',
          value: item.count
        }))
      })
      .catch((error) => {
        playerPositionDist.value = []
        throw error
      })
  }

  function loadUserLocation() {
    return getUserLocation()
      .then((res) => {
        userLocation.value = res.data || []
      })
      .catch((error) => {
        userLocation.value = []
        throw error
      })
  }

  function loadServiceHealth() {
    return getServiceHealth()
      .then((res) => {
        const data = res.data || {}
        serviceHealth.value = {
          backend: 'available',
          reid: data.reidMockMode ? 'mock' : data.reidAvailable ? 'available' : 'unavailable',
          action: data.actionAvailable ? 'available' : 'unavailable'
        }
      })
      .catch((error) => {
        serviceHealth.value = {
          backend: 'unavailable',
          reid: 'unknown',
          action: 'unknown'
        }
        throw error
      })
  }

  function handleChangeDays(value) {
    days.value = value
    loadTrend().catch(() => {
      dashboardDataStatus.value = 'partial'
    })
  }

  function refreshAllData() {
    if (isRefreshing.value) return
    isRefreshing.value = true
    dashboardDataStatus.value = 'checking'

    const dataRequests = [
      loadSummary(),
      loadTrend(),
      loadTradeTrend(),
      loadActivity(),
      loadMatches(),
      loadTeamStats(),
      loadPlayerAbility(),
      loadMatchTypeDist(),
      loadPlayerPositionDist(),
      loadUserLocation()
    ]

    Promise.allSettled([...dataRequests, loadServiceHealth()]).then((results) => {
      const dataResults = results.slice(0, dataRequests.length)
      const failedCount = dataResults.filter((result) => result.status === 'rejected').length
      dashboardDataStatus.value = failedCount === 0
        ? 'available'
        : failedCount === dataResults.length
          ? 'unavailable'
          : 'partial'
    }).finally(() => {
      isRefreshing.value = false
      lastRefreshTime.value = new Date().toLocaleString('zh-CN', { hour12: false })
    })
  }

  onMounted(() => {
    updateTime()
    timer = setInterval(updateTime, 1000)
    refreshAllData()
    refreshTimer = setInterval(refreshAllData, refreshInterval.value)
  })

  onUnmounted(() => {
    if (timer) clearInterval(timer)
    if (refreshTimer) clearInterval(refreshTimer)
  })

  return {
    isDark,
    summary,
    trendData,
    tradeTrend,
    recentActivities,
    matches,
    teamStats,
    playerAbility,
    matchTypeDist,
    playerPositionDist,
    userLocation,
    days,
    currentTime,
    lastRefreshTime,
    isRefreshing,
    dashboardDataStatus,
    serviceHealth,
    refreshAllData,
    handleChangeDays
  }
}
