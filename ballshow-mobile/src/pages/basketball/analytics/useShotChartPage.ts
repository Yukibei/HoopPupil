import { computed, ref } from 'vue'
import { getBasketballPlayer, getBasketballShotHeatmap, listBasketballPlayers } from '../../../api/basketball.js'
import { resolveErrorMessage } from '../../../utils/format.js'
import {
  buildBasketballSourceSummary,
  ensureBasketballRealtimeData,
  extractBasketballResponseSourceMeta
} from '../../../utils/basketball/realtime'
import {
  buildBasketballShotChartViewModel,
  buildTeamMap,
  normalizeBasketballHeatmap,
  normalizeBasketballPlayer,
  type NormalizedBasketballHeatmap,
  type NormalizedBasketballPlayer
} from '../../../utils/basketball/index.js'
import { loadBasketballTeamDirectory } from '../../../utils/basketball/loaders.js'

const TEAM_PAGE_SIZE = 40
const PLAYER_PAGE_SIZE = 30

export const useShotChartPage = () => {
  const players = ref<NormalizedBasketballPlayer[]>([])
  const selectedPlayerId = ref('')
  const heatmap = ref<NormalizedBasketballHeatmap>(normalizeBasketballHeatmap())
  const dataFreshnessSummary = ref('')
  const realtimeWarning = ref('')
  const sourceNote = ref('')
  const loading = ref(false)
  const loadingHeatmap = ref(false)
  const errorMessage = ref('')

  const currentPlayer = computed(
    () => players.value.find((player) => player.playerId === selectedPlayerId.value) || null
  )

  const viewModel = computed(() =>
    buildBasketballShotChartViewModel({
      player: currentPlayer.value,
      heatmap: heatmap.value
    })
  )

  const heroMetrics = computed(() => [
    {
      value: viewModel.value.summaryCards[0]?.value || '--',
      label: '总命中率',
      hint: viewModel.value.summaryCards[0]?.detail || '等待样本'
    },
    {
      value: viewModel.value.hottestZone?.zoneName || '--',
      label: '最高效热区',
      hint: viewModel.value.hottestZone?.fgPct || '等待样本'
    },
    {
      value: viewModel.value.volumeZone?.zoneName || '--',
      label: '最大出手区',
      hint: viewModel.value.volumeZone ? `${viewModel.value.volumeZone.fgAttempted} 次` : '等待样本'
    }
  ])

  const coverageNotes = computed(() => {
    const notes = [
      viewModel.value.coverageText,
      '当前优先展示真实球员档案与投篮热区汇总，保证页面信息和热图样本一致。',
      '如需更细比赛级热图，可继续带入比赛维度数据。'
    ]
    if (sourceNote.value) {
      notes.unshift(sourceNote.value)
    }
    const realtimeNote = realtimeWarning.value || dataFreshnessSummary.value
    if (realtimeNote) {
      notes.unshift(realtimeNote)
    }
    return notes
  })

  const loadTeamMap = async () => {
    const teamDirectory = await loadBasketballTeamDirectory(TEAM_PAGE_SIZE)
    return buildTeamMap(
      teamDirectory.teams.map((team) => ({
        teamId: team.teamId,
        teamName: team.teamName
      }))
    )
  }

  const loadPlayerDirectory = async () => {
    const teamMap = await loadTeamMap()
    const response = await listBasketballPlayers({
      pageNum: 1,
      pageSize: PLAYER_PAGE_SIZE,
      status: '0'
    })

    const rows = response.rows || []
    players.value = rows
      .map((player) => normalizeBasketballPlayer(player, teamMap))
      .filter((player) => /^\d+$/.test(String(player.playerId || '').trim()))
      .sort((left, right) => {
        const leftHasAvatar = left.avatarUrl ? 1 : 0
        const rightHasAvatar = right.avatarUrl ? 1 : 0
        if (rightHasAvatar !== leftHasAvatar) {
          return rightHasAvatar - leftHasAvatar
        }
        return left.playerName.localeCompare(right.playerName, 'zh-CN')
      })
  }

  const loadHeatmap = async (playerId: string) => {
    if (!/^\d+$/.test(String(playerId || '').trim())) {
      heatmap.value = normalizeBasketballHeatmap()
      sourceNote.value = ''
      return
    }

    loadingHeatmap.value = true

    try {
      const response = await getBasketballShotHeatmap({ playerId })
      heatmap.value = normalizeBasketballHeatmap(response.data)
      sourceNote.value = buildBasketballSourceSummary(extractBasketballResponseSourceMeta(response))
    } catch (error) {
      heatmap.value = normalizeBasketballHeatmap()
      sourceNote.value = ''
      errorMessage.value = resolveErrorMessage(error, '投篮热图加载失败')
    } finally {
      loadingHeatmap.value = false
    }
  }

  const ensurePlayerVisible = async (playerId: string) => {
    if (!/^\d+$/.test(String(playerId || '').trim()) || players.value.some((player) => player.playerId === playerId)) {
      return
    }

    try {
      const [teamMap, playerResponse] = await Promise.all([loadTeamMap(), getBasketballPlayer(playerId)])
      if (!playerResponse.data) {
        return
      }

      const normalized = normalizeBasketballPlayer(playerResponse.data, teamMap)
      players.value = [normalized, ...players.value]
    } catch {
      // ignore visibility backfill errors
    }
  }

  const selectPlayer = async (playerId: string) => {
    if (!/^\d+$/.test(String(playerId || '').trim()) || playerId === selectedPlayerId.value) {
      return
    }

    selectedPlayerId.value = playerId
    errorMessage.value = ''
    await ensurePlayerVisible(playerId)
    await loadHeatmap(playerId)
  }

  const loadPage = async () => {
    loading.value = true
    errorMessage.value = ''
    realtimeWarning.value = ''
    sourceNote.value = ''

    try {
      const realtimeResult = await ensureBasketballRealtimeData({
        staleHours: 12,
        autoSyncIfStale: true
      })
      dataFreshnessSummary.value = realtimeResult.freshnessSummary
      realtimeWarning.value = realtimeResult.warningMessage

      await loadPlayerDirectory()

      if (!players.value.length) {
        selectedPlayerId.value = ''
        heatmap.value = normalizeBasketballHeatmap()
        return
      }

      const nextPlayerId = selectedPlayerId.value || players.value[0].playerId
      selectedPlayerId.value = nextPlayerId
      await ensurePlayerVisible(nextPlayerId)
      await loadHeatmap(nextPlayerId)
    } catch (error) {
      errorMessage.value = resolveErrorMessage(error, '投篮热图页面加载失败')
      players.value = []
      selectedPlayerId.value = ''
      heatmap.value = normalizeBasketballHeatmap()
    } finally {
      loading.value = false
    }
  }

  return {
    players,
    selectedPlayerId,
    currentPlayer,
    heatmap,
    viewModel,
    heroMetrics,
    coverageNotes,
    dataFreshnessSummary,
    realtimeWarning,
    sourceNote,
    loading,
    loadingHeatmap,
    errorMessage,
    selectPlayer,
    loadPage
  }
}
