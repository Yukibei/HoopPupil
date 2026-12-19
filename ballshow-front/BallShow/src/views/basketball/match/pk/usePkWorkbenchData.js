import { ref } from 'vue'
import { ElMessage } from '@/utils/element-message'
import { listPlayer } from '@/api/basketball/player/player'
import { comparePlayers, getTrend } from '@/api/basketball/match/pk'

export function usePkWorkbenchData() {
  const playerIdA = ref(null)
  const playerIdB = ref(null)
  const playerOptions = ref([])
  const searchLoading = ref(false)
  const compareLoading = ref(false)
  const compareData = ref(null)
  const trendData = ref({})
  const trendStat = ref('points')
  const trendLimit = ref(10)

  function resetWorkbench() {
    compareData.value = null
    trendData.value = {}
  }

  async function searchPlayers(query) {
    if (!query || query.trim() === '') {
      await loadInitialPlayers()
      return
    }

    searchLoading.value = true
    try {
      const res = await listPlayer({
        playerName: query.trim(),
        pageNum: 1,
        pageSize: 20,
        params: { hasTrendStats: true }
      })
      playerOptions.value = res.rows || []
    } finally {
      searchLoading.value = false
    }
  }

  async function loadInitialPlayers(force = false) {
    if (!force && playerOptions.value.length > 0) return

    searchLoading.value = true
    try {
      const res = await listPlayer({ pageNum: 1, pageSize: 200, params: { hasTrendStats: true } })
      playerOptions.value = res.rows || []
    } finally {
      searchLoading.value = false
    }
  }

  function onPlayerChange() {
    if (!playerIdA.value || !playerIdB.value) {
      resetWorkbench()
      return
    }

    if (playerIdA.value === playerIdB.value) {
      resetWorkbench()
      ElMessage.warning('请选择不同的球员')
      return
    }

    void loadCompareData()
    void loadTrendData()
  }

  async function loadCompareData() {
    compareLoading.value = true
    try {
      const res = await comparePlayers(playerIdA.value, playerIdB.value)
      const data = res.data
      compareData.value = data?.playerA && data?.playerB ? data : null
    } catch {
      ElMessage.error('对比数据加载失败，请检查球员是否有比赛数据')
      compareData.value = null
    } finally {
      compareLoading.value = false
    }
  }

  async function loadTrendData() {
    if (!playerIdA.value || !playerIdB.value) return

    try {
      const res = await getTrend(playerIdA.value, playerIdB.value, trendStat.value, trendLimit.value)
      trendData.value = res.data || res || {}
    } catch {
      trendData.value = {}
    }
  }

  return {
    playerIdA,
    playerIdB,
    playerOptions,
    searchLoading,
    compareLoading,
    compareData,
    trendData,
    trendStat,
    trendLimit,
    searchPlayers,
    loadInitialPlayers,
    onPlayerChange,
    loadTrendData
  }
}
