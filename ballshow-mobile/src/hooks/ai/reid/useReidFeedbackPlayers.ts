import { computed, ref } from 'vue'
import { listBasketballPlayers, type BasketballPlayer } from '../../../api/basketball.js'
import type { ReidFeedbackCandidate } from '../../../utils/ai/index.js'
import type { FeedbackPlayerOption } from './types.js'

const PLAYER_SEARCH_PAGE_SIZE = 8

interface UseReidFeedbackPlayersOptions {
  resolveMessage: (error: unknown, fallback: string) => string
}

const normalizePlayerOption = (player: BasketballPlayer): FeedbackPlayerOption => {
  const metaParts = [
    player.position ? `位置 ${player.position}` : '',
    player.jerseyNumber ? `#${player.jerseyNumber}` : ''
  ].filter((item) => item.length > 0)

  return {
    playerId: String(player.playerId ?? ''),
    playerName: player.playerName || '未知球员',
    metaLine: metaParts.join(' / ') || '待补充资料',
    avatarUrl: player.avatarUrl || ''
  }
}

export const useReidFeedbackPlayers = (options: UseReidFeedbackPlayersOptions) => {
  const searchingPlayers = ref(false)
  const activeCorrectionKey = ref('')
  const correctionKeyword = ref('')
  const playerSearchPerformed = ref(false)
  const playerOptions = ref<FeedbackPlayerOption[]>([])
  const selectedPlayer = ref<FeedbackPlayerOption | null>(null)
  const selectedPlayerId = computed(() => selectedPlayer.value?.playerId || '')

  const resetCorrectionState = () => {
    activeCorrectionKey.value = ''
    correctionKeyword.value = ''
    playerSearchPerformed.value = false
    playerOptions.value = []
    selectedPlayer.value = null
  }

  const syncCorrectionState = (candidates: ReidFeedbackCandidate[]) => {
    if (!candidates.some((item) => item.feedbackKey === activeCorrectionKey.value)) {
      resetCorrectionState()
    }
  }

  const startCorrection = (candidate: ReidFeedbackCandidate) => {
    activeCorrectionKey.value = candidate.feedbackKey
    correctionKeyword.value = ''
    playerSearchPerformed.value = false
    playerOptions.value = []
    selectedPlayer.value = null
  }

  const cancelCorrection = () => {
    resetCorrectionState()
  }

  const updateCorrectionKeyword = (value: string) => {
    correctionKeyword.value = value.trimStart()
    playerSearchPerformed.value = false
    if (!correctionKeyword.value.trim()) {
      playerOptions.value = []
      selectedPlayer.value = null
    }
  }

  const searchPlayers = async () => {
    const keyword = correctionKeyword.value.trim()
    if (!keyword) {
      uni.showToast({ title: '请先输入球员姓名', icon: 'none' })
      return
    }

    searchingPlayers.value = true
    playerSearchPerformed.value = true

    try {
      const response = await listBasketballPlayers({
        pageNum: 1,
        pageSize: PLAYER_SEARCH_PAGE_SIZE,
        playerName: keyword
      })

      playerOptions.value = (response.rows || [])
        .map(normalizePlayerOption)
        .filter((item) => item.playerId.length > 0)
    } catch (error) {
      playerOptions.value = []
      uni.showToast({
        title: options.resolveMessage(error, '球员搜索失败'),
        icon: 'none'
      })
    } finally {
      searchingPlayers.value = false
    }
  }

  const selectCorrectPlayer = (playerId: string) => {
    selectedPlayer.value = playerOptions.value.find((item) => item.playerId === playerId) || null
  }

  return {
    searchingPlayers,
    activeCorrectionKey,
    correctionKeyword,
    playerSearchPerformed,
    playerOptions,
    selectedPlayer,
    selectedPlayerId,
    resetCorrectionState,
    syncCorrectionState,
    startCorrection,
    cancelCorrection,
    updateCorrectionKeyword,
    searchPlayers,
    selectCorrectPlayer
  }
}
