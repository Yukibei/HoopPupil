import { ref } from 'vue'
import { getBasketballTeam, listBasketballPlayers } from '../../../api/basketball'
import { resolveErrorMessage } from '../../../utils/format'
import {
  buildBasketballSourceSummary,
  ensureBasketballRealtimeData,
  extractBasketballResponseSourceMeta
} from '../../../utils/basketball/realtime'
import {
  buildTeamMap,
  normalizeBasketballPlayer,
  normalizeBasketballTeam,
  type NormalizedBasketballPlayer,
  type NormalizedBasketballTeam
} from '../../../utils/basketball'

const TEAM_PLAYER_PAGE_SIZE = 50

export const useTeamDetailPage = () => {
  const teamId = ref('')
  const currentTeam = ref<NormalizedBasketballTeam | null>(null)
  const roster = ref<NormalizedBasketballPlayer[]>([])
  const dataFreshnessSummary = ref('')
  const realtimeWarning = ref('')
  const sourceNote = ref('')
  const loading = ref(false)
  const errorMessage = ref('')

  const setTeamId = (value: string) => {
    teamId.value = value.trim()
  }

  const loadTeamDetail = async () => {
    if (!teamId.value) {
      currentTeam.value = null
      roster.value = []
      sourceNote.value = ''
      errorMessage.value = '\u7f3a\u5c11\u7403\u961f\u6807\u8bc6'
      return
    }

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

      const teamResponse = await getBasketballTeam(teamId.value)
      const teamData = teamResponse.data || {}
      sourceNote.value = buildBasketballSourceSummary(extractBasketballResponseSourceMeta(teamResponse))
      currentTeam.value = normalizeBasketballTeam(teamData)
      const teamMap = buildTeamMap([teamData])

      const playerResponse = await listBasketballPlayers({
        pageNum: 1,
        pageSize: TEAM_PLAYER_PAGE_SIZE,
        teamId: teamId.value
      })

      roster.value = (playerResponse.rows || []).map((player) =>
        normalizeBasketballPlayer(player, teamMap)
      )
    } catch (error) {
      currentTeam.value = null
      roster.value = []
      errorMessage.value = resolveErrorMessage(error, '\u7403\u961f\u8be6\u60c5\u52a0\u8f7d\u5931\u8d25')
    } finally {
      loading.value = false
    }
  }

  return {
    currentTeam,
    roster,
    dataFreshnessSummary,
    realtimeWarning,
    sourceNote,
    loading,
    errorMessage,
    setTeamId,
    loadTeamDetail
  }
}
