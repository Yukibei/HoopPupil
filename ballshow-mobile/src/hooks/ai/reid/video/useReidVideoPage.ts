import { computed, ref } from 'vue'
import {
  deleteReidVideoTask,
  listReidVideoHistory,
  submitReidVideoQuery
} from '../../../../api/ai/reid-video.js'
import { usePagePollingController } from '../../../shared/usePagePollingController.js'
import { useAuthStore } from '../../../../store/auth.js'
import { confirmAction, resolveErrorMessage } from '../../../../utils/format.js'
import {
  normalizeReidVideoTask,
  type NormalizedReidVideoSegment,
  type NormalizedReidVideoTask
} from '../../../../utils/ai/reid-video.js'
import {
  createPendingReidVideoTask,
  extractReidVideoName,
  resolveReidVideoTaskId
} from './reidVideoTaskSupport.js'
import { useReidVideoTaskRunner } from './reidVideoTaskRunner.js'

const HISTORY_PAGE_SIZE = 6
const DEFAULT_FRAME_INTERVAL = 30

export const useReidVideoPage = () => {
  const authStore = useAuthStore()
  const { beginPolling, isPollingActive } = usePagePollingController()
  const selectedVideoPath = ref('')
  const frameInterval = ref(DEFAULT_FRAME_INTERVAL)
  const loadingHistory = ref(false)
  const loadingTimeline = ref(false)
  const submitting = ref(false)
  const deletingTaskId = ref('')
  const errorMessage = ref('')
  const historyTasks = ref<NormalizedReidVideoTask[]>([])
  const latestTask = ref<NormalizedReidVideoTask | null>(null)
  const latestSegments = ref<NormalizedReidVideoSegment[]>([])

  const selectedVideoName = computed(() => extractReidVideoName(selectedVideoPath.value))

  const loadHistory = async () => {
    if (!authStore.isLoggedIn) {
      historyTasks.value = []
      latestTask.value = null
      latestSegments.value = []
      return
    }

    loadingHistory.value = true
    try {
      const response = await listReidVideoHistory({
        pageNum: 1,
        pageSize: HISTORY_PAGE_SIZE
      })
      historyTasks.value = (response.rows || []).map(normalizeReidVideoTask)
      if (!latestTask.value?.taskId) {
        latestTask.value = historyTasks.value[0] || null
      } else {
        latestTask.value =
          historyTasks.value.find((item) => item.taskId === latestTask.value?.taskId) || latestTask.value
      }
    } catch (error) {
      historyTasks.value = []
      latestTask.value = null
      latestSegments.value = []
      errorMessage.value = resolveErrorMessage(error, '视频检索历史加载失败')
    } finally {
      loadingHistory.value = false
    }
  }

  const { pollTask, viewTask } = useReidVideoTaskRunner({
    beginPolling,
    isPollingActive,
    latestTask,
    latestSegments,
    loadingTimeline,
    setErrorMessage: (message) => {
      errorMessage.value = message
    },
    loadHistory
  })

  const chooseVideo = () => {
    uni.chooseVideo({
      sourceType: ['album', 'camera'],
      compressed: true,
      maxDuration: 300,
      success: (result) => {
        selectedVideoPath.value = result.tempFilePath || ''
      }
    })
  }

  const updateFrameInterval = (value: number) => {
    frameInterval.value = [15, 30, 60].includes(value) ? value : DEFAULT_FRAME_INTERVAL
  }

  const submitTask = async () => {
    if (!selectedVideoPath.value) {
      uni.showToast({ title: '请先选择视频素材', icon: 'none' })
      return
    }

    submitting.value = true
    errorMessage.value = ''
    latestSegments.value = []

    try {
      const response = await submitReidVideoQuery(selectedVideoPath.value, frameInterval.value)
      const taskId = resolveReidVideoTaskId(response.data)
      if (!taskId) {
        throw new Error('视频检索任务提交成功，但未返回 taskId')
      }

      latestTask.value = createPendingReidVideoTask(taskId, selectedVideoPath.value, frameInterval.value)
      uni.showToast({ title: '任务已提交，开始分析视频', icon: 'none' })
      await pollTask(taskId)
    } catch (error) {
      latestTask.value = null
      latestSegments.value = []
      errorMessage.value = resolveErrorMessage(error, '视频检索任务提交失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      submitting.value = false
    }
  }

  const copyVideoUrl = (task: NormalizedReidVideoTask) => {
    if (!task.videoUrl) {
      uni.showToast({ title: '当前任务暂无可复制的视频链接', icon: 'none' })
      return
    }

    uni.setClipboardData({
      data: task.videoUrl,
      success: () => {
        uni.showToast({ title: '视频链接已复制', icon: 'none' })
      }
    })
  }

  const deleteTask = async (task: NormalizedReidVideoTask) => {
    if (!task.taskId) {
      return
    }

    const confirmed = await confirmAction('确认删除这条视频检索记录吗？')
    if (!confirmed) {
      return
    }

    deletingTaskId.value = task.taskId
    try {
      await deleteReidVideoTask(task.taskId)
      if (latestTask.value?.taskId === task.taskId) {
        latestTask.value = null
        latestSegments.value = []
      }
      await loadHistory()
      uni.showToast({ title: '删除成功', icon: 'success' })
    } catch (error) {
      uni.showToast({ title: resolveErrorMessage(error, '删除视频检索记录失败'), icon: 'none' })
    } finally {
      deletingTaskId.value = ''
    }
  }

  return {
    selectedVideoPath,
    selectedVideoName,
    frameInterval,
    loadingHistory,
    loadingTimeline,
    submitting,
    deletingTaskId,
    errorMessage,
    historyTasks,
    latestTask,
    latestSegments,
    chooseVideo,
    updateFrameInterval,
    loadHistory,
    submitTask,
    viewTask,
    copyVideoUrl,
    deleteTask
  }
}
