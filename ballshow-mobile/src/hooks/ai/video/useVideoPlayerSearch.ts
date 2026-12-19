import { ref } from 'vue'
import { listBasketballPlayers } from '../../../api/basketball.js'
import { resolveErrorMessage } from '../../../utils/format.js'
import { normalizeVideoPlayerOption, type VideoPlayerOption } from './videoTaskSupport.js'

const PLAYER_PAGE_SIZE = 6

interface UseVideoPlayerSearchOptions {
  isLoggedIn: () => boolean
  setErrorMessage: (message: string) => void
}

export const useVideoPlayerSearch = (options: UseVideoPlayerSearchOptions) => {
  const playerKeyword = ref('')
  const playerOptions = ref<VideoPlayerOption[]>([])
  const selectedPlayerId = ref('')
  const selectedPlayerName = ref('')
  const loadingPlayers = ref(false)

  const loadPlayerOptions = async (keyword = '') => {
    if (!options.isLoggedIn()) {
      playerOptions.value = []
      return
    }

    loadingPlayers.value = true
    try {
      const response = await listBasketballPlayers({
        pageNum: 1,
        pageSize: PLAYER_PAGE_SIZE,
        ...(keyword.trim() ? { playerName: keyword.trim() } : {})
      })
      playerOptions.value = (response.rows || []).map(normalizeVideoPlayerOption)
    } catch (error) {
      playerOptions.value = []
      options.setErrorMessage(resolveErrorMessage(error, '球员列表加载失败'))
    } finally {
      loadingPlayers.value = false
    }
  }

  const searchPlayers = async () => {
    await loadPlayerOptions(playerKeyword.value)
  }

  const selectPlayer = (option: VideoPlayerOption) => {
    selectedPlayerId.value = option.playerId
    selectedPlayerName.value = option.playerName
  }

  return {
    playerKeyword,
    playerOptions,
    selectedPlayerId,
    selectedPlayerName,
    loadingPlayers,
    loadPlayerOptions,
    searchPlayers,
    selectPlayer
  }
}
