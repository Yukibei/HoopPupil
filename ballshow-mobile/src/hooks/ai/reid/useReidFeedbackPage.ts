import { computed, ref } from 'vue'
import { getReidFeedbackStats, listReidFeedback, listReidHistory } from '../../../api/ai/index.js'
import { useAuthStore } from '../../../store/auth.js'
import { extractErrorMessage, resolveErrorMessage } from '../../../utils/format.js'
import { resolvePreviewImageRequest } from '../../../utils/media/preview.js'
import {
  buildReidFeedbackWorkspace,
  normalizeReidFeedbackRecord,
  normalizeReidFeedbackStats,
  normalizeReidTask,
  type NormalizedReidFeedbackRecord,
  type NormalizedReidFeedbackStats,
  type NormalizedReidTask
} from '../../../utils/ai/index.js'
import { useReidFeedbackPlayers } from './useReidFeedbackPlayers.js'
import { useReidFeedbackSubmit } from './useReidFeedbackSubmit.js'

const TASK_PAGE_SIZE = 8
const FEEDBACK_PAGE_SIZE = 12

const createEmptyStats = (): NormalizedReidFeedbackStats =>
  normalizeReidFeedbackStats({
    totalFeedback: 0,
    correctCount: 0,
    incorrectCount: 0,
    accuracyRate: 0,
    recentAccuracy: 0
  })

const normalizePermissionAwareMessage = (error: unknown, fallback: string) => {
  const rawMessage = extractErrorMessage(error)
  return /403|forbidden|权限|permi/i.test(rawMessage)
    ? '当前账号暂时没有人工纠偏权限，请联系管理员开通 reid:feedback:add'
    : resolveErrorMessage(error, fallback)
}

export const useReidFeedbackPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const errorMessage = ref('')
  const historyTasks = ref<NormalizedReidTask[]>([])
  const feedbackRecords = ref<NormalizedReidFeedbackRecord[]>([])
  const feedbackStats = ref<NormalizedReidFeedbackStats>(createEmptyStats())

  const workspace = computed(() =>
    buildReidFeedbackWorkspace(historyTasks.value, feedbackRecords.value)
  )

  const players = useReidFeedbackPlayers({
    resolveMessage: normalizePermissionAwareMessage
  })

  const resetPageState = () => {
    historyTasks.value = []
    feedbackRecords.value = []
    feedbackStats.value = createEmptyStats()
    errorMessage.value = ''
    players.resetCorrectionState()
  }

  const loadCandidateHistory = async () => {
    const response = await listReidHistory({
      pageNum: 1,
      pageSize: TASK_PAGE_SIZE
    })
    historyTasks.value = (response.rows || []).map(normalizeReidTask)
  }

  const loadFeedbackHistory = async () => {
    const response = await listReidFeedback({
      pageNum: 1,
      pageSize: FEEDBACK_PAGE_SIZE
    })
    feedbackRecords.value = (response.rows || []).map(normalizeReidFeedbackRecord)
  }

  const loadFeedbackStatSnapshot = async () => {
    const response = await getReidFeedbackStats()
    feedbackStats.value = normalizeReidFeedbackStats(response.data || {})
  }

  const applySnapshotResults = (results: PromiseSettledResult<void>[], fallback: string) => {
    const rejected = results.find((item) => item.status === 'rejected')
    if (rejected?.status === 'rejected') {
      errorMessage.value = normalizePermissionAwareMessage(rejected.reason, fallback)
    } else {
      errorMessage.value = ''
    }

    players.syncCorrectionState(workspace.value.candidates)
  }

  const loadPageData = async () => {
    if (!authStore.isLoggedIn) {
      resetPageState()
      return
    }

    loading.value = true
    errorMessage.value = ''

    const results = await Promise.allSettled([
      loadCandidateHistory(),
      loadFeedbackHistory(),
      loadFeedbackStatSnapshot()
    ])

    applySnapshotResults(results, 'ReID 人工纠偏数据加载失败')
    loading.value = false
  }

  const refreshAfterFeedback = async () => {
    const results = await Promise.allSettled([
      loadCandidateHistory(),
      loadFeedbackHistory(),
      loadFeedbackStatSnapshot()
    ])

    applySnapshotResults(results, 'ReID 人工纠偏数据刷新失败')
  }

  const previewImage = (current: string, urls?: string[]) => {
    const previewRequest = resolvePreviewImageRequest(current, urls)

    if (!previewRequest) {
      return
    }

    uni.previewImage(previewRequest)
  }

  const openPlayerDetail = (playerId: string) => {
    if (!playerId) {
      return
    }

    uni.navigateTo({
      url: '/pages/basketball/player-detail?playerId=' + playerId
    })
  }

  const feedbackSubmit = useReidFeedbackSubmit({
    getSelectedPlayer: () => players.selectedPlayer.value,
    refreshAfterFeedback,
    resetCorrectionState: players.resetCorrectionState,
    resolveMessage: normalizePermissionAwareMessage,
    setErrorMessage: (message) => {
      errorMessage.value = message
    }
  })

  return {
    loading,
    errorMessage,
    feedbackStats,
    feedbackRecords,
    workspace,
    searchingPlayers: players.searchingPlayers,
    activeCorrectionKey: players.activeCorrectionKey,
    correctionKeyword: players.correctionKeyword,
    playerSearchPerformed: players.playerSearchPerformed,
    playerOptions: players.playerOptions,
    selectedPlayer: players.selectedPlayer,
    selectedPlayerId: players.selectedPlayerId,
    submittingFeedbackKey: feedbackSubmit.submittingFeedbackKey,
    loadPageData,
    previewImage,
    openPlayerDetail,
    startCorrection: players.startCorrection,
    cancelCorrection: players.cancelCorrection,
    updateCorrectionKeyword: players.updateCorrectionKeyword,
    searchPlayers: players.searchPlayers,
    selectCorrectPlayer: players.selectCorrectPlayer,
    confirmCandidate: feedbackSubmit.confirmCandidate,
    submitIncorrectCandidate: feedbackSubmit.submitIncorrectCandidate
  }
}
