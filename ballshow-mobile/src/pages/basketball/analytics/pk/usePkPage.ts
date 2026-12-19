import { computed, ref } from 'vue'
import {
  getBasketballPkCompare,
  getBasketballPkTrend,
  type BasketballPkCompareBundle,
  type BasketballPkComparePlayer,
  type BasketballPkTrendBundle
} from '../../../../api/basketball.js'
import { resolveErrorMessage } from '../../../../utils/format.js'
import {
  buildBasketballPkViewModel,
  getBasketballPkTrendMetricMeta,
  type BasketballPkTrendMetricKey,
  type NormalizedBasketballPlayer
} from '../../../../utils/basketball/index.js'
import {
  buildBasketballSourceSummary,
  ensureBasketballRealtimeData,
  extractBasketballResponseSourceMeta,
  mergeBasketballResponseSourceMeta
} from '../../../../utils/basketball/realtime'
import {
  loadBasketballTeamDirectory,
  loadSampledBasketballPlayers
} from '../../../../utils/basketball/loaders.js'

const TEAM_PAGE_SIZE = 40
const PLAYER_PAGE_SIZE = 18
const PLAYER_PAGE_LIMIT = 4
const TREND_METRIC_KEYS: BasketballPkTrendMetricKey[] = ['points', 'rebounds', 'assists', 'steals', 'blocks']
const isValidPlayerId = (value: unknown) => /^\d+$/.test(String(value ?? '').trim())

const buildEmptyComparePlayer = (
  player: NormalizedBasketballPlayer | null
): BasketballPkComparePlayer => ({
  playerId: player?.playerId || '',
  playerName: player?.playerName || '\u5f85\u9009\u7403\u5458',
  teamName: player?.teamName || '\u7403\u961f\u5f85\u8865\u5145',
  avgPoints: 0,
  avgRebounds: 0,
  avgAssists: 0,
  avgSteals: 0,
  avgBlocks: 0,
  fgPct: 0,
  threePct: 0,
  ftPct: 0,
  gamesPlayed: 0
})

const buildFallbackCompareBundle = (
  playerA: NormalizedBasketballPlayer | null,
  playerB: NormalizedBasketballPlayer | null
): BasketballPkCompareBundle => ({
  playerA: buildEmptyComparePlayer(playerA),
  playerB: buildEmptyComparePlayer(playerB)
})

const createEmptyTrendBundle = (): BasketballPkTrendBundle => ({ playerA: [], playerB: [] })

export const usePkPage = () => {
  const players = ref<NormalizedBasketballPlayer[]>([])
  const selectedPlayerIdA = ref('')
  const selectedPlayerIdB = ref('')
  const trendMetric = ref<BasketballPkTrendMetricKey>('points')
  const compareData = ref<BasketballPkCompareBundle | null>(null)
  const trendData = ref<BasketballPkTrendBundle>(createEmptyTrendBundle())
  const dataFreshnessSummary = ref('')
  const realtimeWarning = ref('')
  const sourceNote = ref('')
  const loading = ref(false)
  const loadingPk = ref(false)
  const errorMessage = ref('')

  const trendMetricOptions = TREND_METRIC_KEYS.map((metricKey) => getBasketballPkTrendMetricMeta(metricKey))
  const currentPlayerA = computed(() => players.value.find((player) => player.playerId === selectedPlayerIdA.value) || null)
  const currentPlayerB = computed(() => players.value.find((player) => player.playerId === selectedPlayerIdB.value) || null)
  const hasComparablePair = computed(() => isValidPlayerId(selectedPlayerIdA.value) && isValidPlayerId(selectedPlayerIdB.value))
  const hasPkSnapshot = computed(() => compareData.value !== null)

  const viewModel = computed(() =>
    buildBasketballPkViewModel({
      playerA: currentPlayerA.value,
      playerB: currentPlayerB.value,
      compareData: compareData.value || buildFallbackCompareBundle(currentPlayerA.value, currentPlayerB.value),
      trendData: trendData.value,
      trendMetric: trendMetric.value
    })
  )

  const heroMetrics = computed(() =>
    viewModel.value.summaryCards.map((item) => ({
      value: item.value,
      label: item.label,
      hint: item.detail
    }))
  )

  const coverageNotes = computed(() => {
    const notes = [...viewModel.value.coverageNotes]
    if (sourceNote.value) {
      notes.unshift(sourceNote.value)
    }
    const realtimeNote = realtimeWarning.value || dataFreshnessSummary.value
    if (realtimeNote) {
      notes.unshift(realtimeNote)
    }
    if (!hasComparablePair.value) {
      notes.unshift('\u5f53\u524d\u81f3\u5c11\u9700\u8981\u4e24\u540d\u7403\u5458\u6837\u672c\uff0c\u624d\u80fd\u751f\u6210\u79fb\u52a8\u7aef PK \u5bf9\u6bd4\u3002')
    }
    return notes
  })

  const resolveAlternativePlayerId = (reservedPlayerId: string, fallbackPlayerId: string) =>
    players.value.find((player) => player.playerId !== reservedPlayerId && player.playerId !== fallbackPlayerId)?.playerId || ''

  const loadPkData = async (reloadCompare = true) => {
    if (!hasComparablePair.value) {
      compareData.value = null
      trendData.value = createEmptyTrendBundle()
      sourceNote.value = ''
      return
    }

    loadingPk.value = true

    try {
      if (reloadCompare) {
        const [compareResponse, trendResponse] = await Promise.all([
          getBasketballPkCompare({ playerIdA: selectedPlayerIdA.value, playerIdB: selectedPlayerIdB.value }),
          getBasketballPkTrend({
            playerIdA: selectedPlayerIdA.value,
            playerIdB: selectedPlayerIdB.value,
            stat: trendMetric.value,
            limit: 6
          })
        ])

        compareData.value = compareResponse.data
        trendData.value = trendResponse.data || createEmptyTrendBundle()
        sourceNote.value = buildBasketballSourceSummary(
          mergeBasketballResponseSourceMeta(compareResponse, trendResponse)
        )
      } else {
        const trendResponse = await getBasketballPkTrend({
          playerIdA: selectedPlayerIdA.value,
          playerIdB: selectedPlayerIdB.value,
          stat: trendMetric.value,
          limit: 6
        })

        trendData.value = trendResponse.data || createEmptyTrendBundle()
        sourceNote.value =
          buildBasketballSourceSummary(extractBasketballResponseSourceMeta(trendResponse)) || sourceNote.value
      }
    } catch (error) {
      if (reloadCompare) {
        compareData.value = null
      }

      trendData.value = createEmptyTrendBundle()
      sourceNote.value = ''
      errorMessage.value = resolveErrorMessage(error, '\u7403\u5458 PK \u6570\u636e\u52a0\u8f7d\u5931\u8d25')
    } finally {
      loadingPk.value = false
    }
  }

  const selectPlayerA = async (playerId: string) => {
    if (!isValidPlayerId(playerId) || playerId === selectedPlayerIdA.value) {
      return
    }

    const previousPlayerId = selectedPlayerIdA.value
    selectedPlayerIdA.value = playerId

    if (playerId === selectedPlayerIdB.value) {
      selectedPlayerIdB.value = resolveAlternativePlayerId(playerId, previousPlayerId)
    }

    compareData.value = null
    trendData.value = createEmptyTrendBundle()
    errorMessage.value = ''
    await loadPkData(true)
  }

  const selectPlayerB = async (playerId: string) => {
    if (!isValidPlayerId(playerId) || playerId === selectedPlayerIdB.value) {
      return
    }

    const previousPlayerId = selectedPlayerIdB.value
    selectedPlayerIdB.value = playerId

    if (playerId === selectedPlayerIdA.value) {
      selectedPlayerIdA.value = resolveAlternativePlayerId(playerId, previousPlayerId)
    }

    compareData.value = null
    trendData.value = createEmptyTrendBundle()
    errorMessage.value = ''
    await loadPkData(true)
  }

  const selectTrendMetric = async (metricKey: BasketballPkTrendMetricKey) => {
    if (metricKey === trendMetric.value) {
      return
    }

    trendMetric.value = metricKey
    errorMessage.value = ''
    await loadPkData(false)
  }

  const loadPage = async () => {
    loading.value = true
    errorMessage.value = ''
    realtimeWarning.value = ''
    compareData.value = null
    trendData.value = createEmptyTrendBundle()
    sourceNote.value = ''

    try {
      const realtimeResult = await ensureBasketballRealtimeData({
        staleHours: 12,
        autoSyncIfStale: true
      })
      dataFreshnessSummary.value = realtimeResult.freshnessSummary
      realtimeWarning.value = realtimeResult.warningMessage

      const teamDirectory = await loadBasketballTeamDirectory(TEAM_PAGE_SIZE)
      const playerSample = await loadSampledBasketballPlayers({
        pageSize: PLAYER_PAGE_SIZE,
        pageLimit: PLAYER_PAGE_LIMIT,
        teamMap: teamDirectory.teamMap
      })

      players.value = playerSample.players.filter((player) => isValidPlayerId(player.playerId))
      if (!players.value.length) {
        selectedPlayerIdA.value = ''
        selectedPlayerIdB.value = ''
        return
      }

      const nextPlayerIdA =
        players.value.find((player) => player.playerId === selectedPlayerIdA.value)?.playerId ||
        players.value[0]?.playerId ||
        ''

      const nextPlayerIdB =
        players.value.find((player) => player.playerId === selectedPlayerIdB.value && player.playerId !== nextPlayerIdA)?.playerId ||
        players.value.find((player) => player.playerId !== nextPlayerIdA)?.playerId ||
        ''

      selectedPlayerIdA.value = nextPlayerIdA
      selectedPlayerIdB.value = nextPlayerIdB
      await loadPkData(true)
    } catch (error) {
      players.value = []
      selectedPlayerIdA.value = ''
      selectedPlayerIdB.value = ''
      errorMessage.value = resolveErrorMessage(error, '\u7403\u5458 PK \u9875\u9762\u52a0\u8f7d\u5931\u8d25')
    } finally {
      loading.value = false
    }
  }

  return {
    players,
    selectedPlayerIdA,
    selectedPlayerIdB,
    currentPlayerA,
    currentPlayerB,
    trendMetric,
    trendMetricOptions,
    viewModel,
    heroMetrics,
    coverageNotes,
    dataFreshnessSummary,
    realtimeWarning,
    sourceNote,
    hasComparablePair,
    hasPkSnapshot,
    loading,
    loadingPk,
    errorMessage,
    selectPlayerA,
    selectPlayerB,
    selectTrendMetric,
    loadPage
  }
}
