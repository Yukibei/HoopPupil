import { computed, ref } from 'vue'
import { listBasketballMatches } from '../../api/basketball'
import { resolveErrorMessage } from '../../utils/format'
import {
  createTodayMatchDate,
  normalizeBasketballMatch,
  shiftMatchDate,
  type NormalizedBasketballMatch,
  type NormalizedBasketballPlayer,
  type NormalizedBasketballTeam
} from '../../utils/basketball'
import { ensureBasketballRealtimeData } from '../../utils/basketball/realtime'
import {
  loadBasketballPlayerPage,
  loadBasketballTeamDirectory,
  mergeNormalizedBasketballPlayers
} from '../../utils/basketball/loaders.js'

type BasketballTabKey = 'player' | 'team' | 'match'

const PLAYER_PAGE_SIZE = 12
const TEAM_PAGE_SIZE = 40
const MATCH_PAGE_SIZE = 12

export const useBasketballPage = () => {
  const activeTab = ref<BasketballTabKey>('player')
  const playerKeyword = ref('')
  const selectedMatchDate = ref(createTodayMatchDate())
  const loading = ref(false)
  const loadingMorePlayers = ref(false)
  const errorMessage = ref('')
  const players = ref<NormalizedBasketballPlayer[]>([])
  const teams = ref<NormalizedBasketballTeam[]>([])
  const matches = ref<NormalizedBasketballMatch[]>([])
  const dataFreshnessSummary = ref('')
  const realtimeWarning = ref('')
  const playerTotal = ref(0)
  const playerPageNum = ref(1)
  const teamMap = ref<Record<string, string>>({})

  const playerHasMore = computed(() => players.value.length < playerTotal.value)
  const summaryCards = computed(() => [
    { key: 'player', label: '球员库', value: String(playerTotal.value || players.value.length) },
    { key: 'team', label: '球队数', value: String(teams.value.length) },
    { key: 'match', label: '当日赛程', value: String(matches.value.length) }
  ])

  const resetPageState = () => {
    errorMessage.value = ''
    realtimeWarning.value = ''
    players.value = []
    teams.value = []
    matches.value = []
    playerTotal.value = 0
    playerPageNum.value = 1
    teamMap.value = {}
  }

  const loadTeams = async () => {
    const result = await loadBasketballTeamDirectory(TEAM_PAGE_SIZE)
    teams.value = result.teams
    teamMap.value = result.teamMap
  }

  const loadPlayers = async (reset = false) => {
    const pageNum = reset ? 1 : playerPageNum.value + 1

    if (!reset && (!playerHasMore.value || loadingMorePlayers.value)) {
      return
    }

    if (reset) {
      errorMessage.value = ''
    } else {
      loadingMorePlayers.value = true
    }

    try {
      const result = await loadBasketballPlayerPage({
        pageNum,
        pageSize: PLAYER_PAGE_SIZE,
        teamMap: teamMap.value,
        query: {
          playerName: playerKeyword.value.trim() || undefined
        }
      })

      playerPageNum.value = pageNum
      playerTotal.value = result.total
      players.value = reset
        ? result.players
        : mergeNormalizedBasketballPlayers(players.value, result.players)
    } catch (error) {
      errorMessage.value = resolveErrorMessage(error, '球员列表加载失败')
      if (reset) {
        players.value = []
        playerTotal.value = 0
        playerPageNum.value = 1
      }
    } finally {
      loadingMorePlayers.value = false
    }
  }

  const loadMatches = async () => {
    try {
      const response = await listBasketballMatches({
        pageNum: 1,
        pageSize: MATCH_PAGE_SIZE,
        matchDateStr: selectedMatchDate.value
      })

      matches.value = (response.rows || []).map((match) => normalizeBasketballMatch(match, teamMap.value))
    } catch (error) {
      errorMessage.value = resolveErrorMessage(error, '比赛列表加载失败')
      matches.value = []
    }
  }

  const refreshPage = async () => {
    loading.value = true
    errorMessage.value = ''
    realtimeWarning.value = ''

    try {
      const realtimeResult = await ensureBasketballRealtimeData({
        staleHours: 12,
        autoSyncIfStale: true
      })
      dataFreshnessSummary.value = realtimeResult.freshnessSummary
      realtimeWarning.value = realtimeResult.warningMessage
      await loadTeams()
      await Promise.all([loadPlayers(true), loadMatches()])
    } catch (error) {
      errorMessage.value = resolveErrorMessage(error, '篮球数据加载失败')
      resetPageState()
    } finally {
      loading.value = false
    }
  }

  const selectTab = (tab: BasketballTabKey) => {
    activeTab.value = tab
  }

  const applyPlayerSearch = async () => {
    activeTab.value = 'player'
    await loadPlayers(true)
  }

  const resetPlayerSearch = async () => {
    if (!playerKeyword.value) {
      return
    }

    playerKeyword.value = ''
    await loadPlayers(true)
  }

  const loadMorePlayerList = async () => {
    if (activeTab.value !== 'player') {
      return
    }

    await loadPlayers(false)
  }

  const changeMatchDate = async (offset: number) => {
    selectedMatchDate.value = shiftMatchDate(selectedMatchDate.value, offset)
    activeTab.value = 'match'
    loading.value = true
    errorMessage.value = ''

    try {
      await loadMatches()
    } finally {
      loading.value = false
    }
  }

  return {
    activeTab,
    playerKeyword,
    selectedMatchDate,
    loading,
    loadingMorePlayers,
    errorMessage,
    players,
    teams,
    matches,
    dataFreshnessSummary,
    realtimeWarning,
    playerHasMore,
    summaryCards,
    resetPageState,
    refreshPage,
    selectTab,
    applyPlayerSearch,
    resetPlayerSearch,
    loadMorePlayerList,
    changeMatchDate
  }
}
