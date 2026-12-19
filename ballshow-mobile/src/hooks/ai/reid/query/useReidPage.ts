import { ref } from 'vue'
import { deleteReidTask, listReidHistory, submitReidQuery } from '../../../../api/ai/reid.js'
import { usePagePollingController } from '../../../shared/usePagePollingController.js'
import { useAuthStore } from '../../../../store/auth.js'
import { confirmAction, resolveErrorMessage } from '../../../../utils/format.js'
import { prepareUploadImagePath } from '../../../../utils/media/upload/imageUploadPath.js'
import { resolvePreviewImageRequest } from '../../../../utils/media/preview.js'
import {
  normalizeReidTask,
  type NormalizedReidMatchItem,
  type NormalizedReidTask
} from '../../../../utils/ai/insights.js'
import { createPendingReidQueryTask, resolveReidQueryTaskId } from './reidQueryTaskSupport.js'
import { useReidQueryTaskRunner } from './reidQueryTaskRunner.js'

const HISTORY_PAGE_SIZE = 6
const DEFAULT_TOP_K = 6

export const useReidPage = () => {
  const authStore = useAuthStore()
  const { beginPolling, isPollingActive } = usePagePollingController()
  const selectedImagePath = ref('')
  const topK = ref(DEFAULT_TOP_K)
  const loadingHistory = ref(false)
  const searching = ref(false)
  const deletingTaskId = ref('')
  const errorMessage = ref('')
  const historyTasks = ref<NormalizedReidTask[]>([])
  const latestTask = ref<NormalizedReidTask | null>(null)

  const chooseImage = () => {
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (result) => {
        selectedImagePath.value = result.tempFilePaths?.[0] || ''
      }
    })
  }

  const applyAgentImage = async (filePath: string, autoRun = true) => {
    if (!filePath || searching.value) {
      return
    }

    selectedImagePath.value = filePath
    if (autoRun) {
      await submitQuery()
    }
  }

  const updateTopK = (value: number) => {
    const normalized = Number.isFinite(value) ? Math.round(value) : DEFAULT_TOP_K
    topK.value = Math.max(1, Math.min(20, normalized))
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
      url: `/pages/basketball/player-detail?playerId=${playerId}`
    })
  }

  const loadHistory = async () => {
    if (!authStore.isLoggedIn) {
      historyTasks.value = []
      latestTask.value = null
      return
    }

    loadingHistory.value = true

    try {
      const response = await listReidHistory({
        pageNum: 1,
        pageSize: HISTORY_PAGE_SIZE
      })
      historyTasks.value = (response.rows || []).map(normalizeReidTask)
      if (!latestTask.value?.taskId) {
        latestTask.value = historyTasks.value[0] || null
      } else {
        latestTask.value =
          historyTasks.value.find((item) => item.taskId === latestTask.value?.taskId) || latestTask.value
      }
    } catch (error) {
      historyTasks.value = []
      latestTask.value = null
      errorMessage.value = resolveErrorMessage(error, 'ReID 历史加载失败')
    } finally {
      loadingHistory.value = false
    }
  }

  const { pollTask } = useReidQueryTaskRunner({
    beginPolling,
    isPollingActive,
    latestTask,
    setErrorMessage: (message) => {
      errorMessage.value = message
    },
    loadHistory
  })

  const submitQuery = async () => {
    if (!selectedImagePath.value) {
      uni.showToast({ title: '请先选择检索图片', icon: 'none' })
      return
    }

    searching.value = true
    errorMessage.value = ''
    try {
      const preparedImage = await prepareUploadImagePath(selectedImagePath.value)
      if (!preparedImage.uploadPath) {
        throw new Error('图片文件不可上传，请重新选择检索图片')
      }
      const response = await submitReidQuery(preparedImage.uploadPath, topK.value)
      const taskId = resolveReidQueryTaskId(response.data)
      if (!taskId) {
        throw new Error('ReID 任务提交成功，但未返回 taskId')
      }

      latestTask.value = createPendingReidQueryTask(taskId, selectedImagePath.value, topK.value)
      uni.showToast({ title: '任务已提交，开始检索', icon: 'none' })
      await pollTask(taskId)
    } catch (error) {
      latestTask.value = null
      errorMessage.value = resolveErrorMessage(error, 'ReID 检索失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      searching.value = false
    }
  }

  const selectHistoryTask = (task: NormalizedReidTask) => {
    latestTask.value = task
    uni.showToast({ title: '已切换到该条结果', icon: 'none' })
  }

  const previewResultImage = (task: NormalizedReidTask, result: NormalizedReidMatchItem) => {
    previewImage(
      result.imageUrl,
      task.results.map((item) => item.imageUrl).filter((item) => item.length > 0)
    )
  }

  const removeTask = async (task: NormalizedReidTask) => {
    if (!task.taskId) {
      return
    }

    deletingTaskId.value = task.taskId
    try {
      await deleteReidTask(task.taskId)
      if (latestTask.value?.taskId === task.taskId) {
        latestTask.value = null
      }
      await loadHistory()
      uni.showToast({ title: '删除成功', icon: 'success' })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '删除 ReID 记录失败'),
        icon: 'none'
      })
    } finally {
      deletingTaskId.value = ''
    }
  }

  return {
    selectedImagePath,
    topK,
    loadingHistory,
    searching,
    deletingTaskId,
    errorMessage,
    historyTasks,
    latestTask,
    chooseImage,
    applyAgentImage,
    updateTopK,
    previewImage,
    openPlayerDetail,
    loadHistory,
    submitQuery,
    selectHistoryTask,
    previewResultImage,
    removeTask
  }
}
