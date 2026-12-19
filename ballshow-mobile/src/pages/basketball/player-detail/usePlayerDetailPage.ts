import { ref } from 'vue'
import {
  getBasketballPlayer,
  getBasketballPlayerSeasonAverage,
  getBasketballShotHeatmap,
  getBasketballTeam
} from '../../../api/basketball'
import { resolveErrorMessage } from '../../../utils/format'
import {
  buildBasketballSourceSummary,
  ensureBasketballRealtimeData,
  extractBasketballResponseSourceMeta
} from '../../../utils/basketball/realtime'
import {
  buildTeamMap,
  normalizeBasketballHeatmap,
  normalizeBasketballPlayer,
  normalizeBasketballSeasonAverage,
  normalizeBasketballTeam,
  type NormalizedBasketballHeatmap,
  type NormalizedBasketballPlayer,
  type NormalizedBasketballSeasonAverage,
  type NormalizedBasketballTeam
} from '../../../utils/basketball'

export const usePlayerDetailPage = () => {
  const playerId = ref('')
  const currentPlayer = ref<NormalizedBasketballPlayer | null>(null)
  const currentTeam = ref<NormalizedBasketballTeam | null>(null)
  const seasonAverages = ref<NormalizedBasketballSeasonAverage[]>([])
  const heatmap = ref<NormalizedBasketballHeatmap>(normalizeBasketballHeatmap())
  const dataFreshnessSummary = ref('')
  const realtimeWarning = ref('')
  const sourceNotes = ref<string[]>([])
  const loading = ref(false)
  const errorMessage = ref('')

  const setPlayerId = (value: string) => {
    const normalized = value.trim()
    playerId.value = /^\d+$/.test(normalized) ? normalized : ''
  }

  const loadPlayerDetail = async () => {
    if (!playerId.value) {
      currentPlayer.value = null
      currentTeam.value = null
      seasonAverages.value = []
      heatmap.value = normalizeBasketballHeatmap()
      sourceNotes.value = []
      errorMessage.value = '\u7f3a\u5c11\u7403\u5458\u6807\u8bc6'
      return
    }

    loading.value = true
    errorMessage.value = ''
    realtimeWarning.value = ''
    sourceNotes.value = []

    try {
      const realtimeResult = await ensureBasketballRealtimeData({
        staleHours: 12,
        autoSyncIfStale: true
      })
      dataFreshnessSummary.value = realtimeResult.freshnessSummary
      realtimeWarning.value = realtimeResult.warningMessage

      const playerResponse = await getBasketballPlayer(playerId.value)
      const rawPlayer = playerResponse.data || {}
      let teamMap: Record<string, string> = {}
      const nextSourceNotes: string[] = []

      const appendSourceNote = (note: string) => {
        if (note && !nextSourceNotes.includes(note)) {
          nextSourceNotes.push(note)
        }
      }

      appendSourceNote(buildBasketballSourceSummary(extractBasketballResponseSourceMeta(playerResponse)))

      if (rawPlayer.teamId) {
        const teamResponse = await getBasketballTeam(rawPlayer.teamId)
        const normalizedTeam = normalizeBasketballTeam(teamResponse.data || {})
        currentTeam.value = normalizedTeam
        teamMap = buildTeamMap([teamResponse.data || {}])
        appendSourceNote(buildBasketballSourceSummary(extractBasketballResponseSourceMeta(teamResponse)))
      } else {
        currentTeam.value = null
      }

      currentPlayer.value = normalizeBasketballPlayer(rawPlayer, teamMap)

      const [seasonResponse, heatmapResponse] = await Promise.allSettled([
        getBasketballPlayerSeasonAverage(playerId.value),
        getBasketballShotHeatmap({ playerId: playerId.value })
      ])

      seasonAverages.value =
        seasonResponse.status === 'fulfilled'
          ? (seasonResponse.value.data || []).map(normalizeBasketballSeasonAverage)
          : []
      if (seasonResponse.status === 'fulfilled') {
        appendSourceNote(buildBasketballSourceSummary(extractBasketballResponseSourceMeta(seasonResponse.value)))
      }

      heatmap.value =
        heatmapResponse.status === 'fulfilled'
          ? normalizeBasketballHeatmap(heatmapResponse.value.data)
          : normalizeBasketballHeatmap()
      if (heatmapResponse.status === 'fulfilled') {
        appendSourceNote(buildBasketballSourceSummary(extractBasketballResponseSourceMeta(heatmapResponse.value)))
      }

      sourceNotes.value = nextSourceNotes
    } catch (error) {
      currentPlayer.value = null
      currentTeam.value = null
      seasonAverages.value = []
      heatmap.value = normalizeBasketballHeatmap()
      sourceNotes.value = []
      errorMessage.value = resolveErrorMessage(error, '\u7403\u5458\u8be6\u60c5\u52a0\u8f7d\u5931\u8d25')
    } finally {
      loading.value = false
    }
  }

  return {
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
  }
}
