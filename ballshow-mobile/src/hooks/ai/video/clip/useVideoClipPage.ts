import { computed, ref } from 'vue'
import { createClipTask, deleteClipTasks, listClipTasks } from '../../../../api/ai/clip.js'
import { usePagePollingController } from '../../../shared/usePagePollingController.js'
import { useAuthStore } from '../../../../store/auth.js'
import { confirmAction, resolveErrorMessage } from '../../../../utils/format.js'
import { normalizeClipTask, type NormalizedClipTask } from '../../../../utils/ai/clip.js'
import { createPendingClipTask, extractClipVideoName, resolveClipTaskId } from './clipTaskSupport.js'
import { useClipTaskRunner } from './clipTaskRunner.js'

const HISTORY_PAGE_SIZE = 8
const DEFAULT_CLIP_COUNT = 5

export const useVideoClipPage = () => {
  const authStore = useAuthStore()
  const { beginPolling, isPollingActive } = usePagePollingController()
  const selectedVideoPath = ref('')
  const clipCount = ref(DEFAULT_CLIP_COUNT)
  const loadingHistory = ref(false)
  const submitting = ref(false)
  const deletingTaskId = ref('')
  const errorMessage = ref('')
  const historyTasks = ref<NormalizedClipTask[]>([])
  const latestTask = ref<NormalizedClipTask | null>(null)

  const selectedVideoName = computed(() => extractClipVideoName(selectedVideoPath.value))

  const chooseVideo = () => {
    uni.chooseVideo({
      sourceType: ['album', 'camera'],
      compressed: true,
      maxDuration: 180,
      success: (result) => {
        selectedVideoPath.value = result.tempFilePath || ''
      }
    })
  }

  const updateClipCount = (value: number) => {
    const normalized = Number.isFinite(value) ? Math.round(value) : DEFAULT_CLIP_COUNT
    clipCount.value = Math.max(1, Math.min(10, normalized))
  }

  const loadHistory = async () => {
    if (!authStore.isLoggedIn) {
      historyTasks.value = []
      latestTask.value = null
      return
    }

    loadingHistory.value = true
    try {
      const response = await listClipTasks({
        pageNum: 1,
        pageSize: HISTORY_PAGE_SIZE
      })
      historyTasks.value = (response.rows || []).map(normalizeClipTask)
      if (!latestTask.value?.taskId) {
        latestTask.value = historyTasks.value[0] || null
      } else {
        latestTask.value =
          historyTasks.value.find((item) => item.taskId === latestTask.value?.taskId) || latestTask.value
      }
    } catch (error) {
      historyTasks.value = []
      latestTask.value = null
      errorMessage.value = resolveErrorMessage(error, '智能剪辑历史加载失败')
    } finally {
      loadingHistory.value = false
    }
  }

  const { pollTask, viewTask } = useClipTaskRunner({
    beginPolling,
    isPollingActive,
    latestTask,
    setErrorMessage: (message) => {
      errorMessage.value = message
    },
    loadHistory
  })

  const submitTask = async () => {
    if (!selectedVideoPath.value) {
      uni.showToast({ title: '请先选择视频素材', icon: 'none' })
      return
    }

    submitting.value = true
    errorMessage.value = ''

    try {
      const response = await createClipTask(selectedVideoPath.value, clipCount.value)
      const taskId = resolveClipTaskId(response.data)
      if (!taskId) {
        throw new Error('智能剪辑任务创建成功，但未返回 taskId')
      }

      latestTask.value = createPendingClipTask(taskId, selectedVideoPath.value)
      uni.showToast({ title: '任务已提交，开始生成集锦', icon: 'none' })
      await pollTask(taskId)
    } catch (error) {
      latestTask.value = null
      errorMessage.value = resolveErrorMessage(error, '智能剪辑任务创建失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      submitting.value = false
    }
  }

  const selectHistoryTask = (task: NormalizedClipTask) => {
    latestTask.value = task
  }

  const copyVideoUrl = (task: NormalizedClipTask) => {
    if (!task.outputVideoUrl) {
      const message = task.status === '2'
        ? '本次任务未生成集锦视频'
        : '当前视频尚未生成完成'
      uni.showToast({ title: message, icon: 'none' })
      return
    }

    uni.setClipboardData({
      data: task.outputVideoUrl,
      success: () => {
        uni.showToast({ title: '视频链接已复制', icon: 'none' })
      }
    })
  }

  const deleteTask = async (task: NormalizedClipTask) => {
    if (!task.taskId) {
      return
    }

    const confirmed = await confirmAction('确认删除这条智能剪辑记录吗？')
    if (!confirmed) {
      return
    }

    deletingTaskId.value = task.taskId
    try {
      await deleteClipTasks(task.taskId)
      if (latestTask.value?.taskId === task.taskId) {
        latestTask.value = null
      }
      await loadHistory()
      uni.showToast({ title: '删除成功', icon: 'success' })
    } catch (error) {
      uni.showToast({ title: resolveErrorMessage(error, '删除任务失败'), icon: 'none' })
    } finally {
      deletingTaskId.value = ''
    }
  }

  return {
    selectedVideoPath,
    selectedVideoName,
    clipCount,
    loadingHistory,
    submitting,
    deletingTaskId,
    errorMessage,
    historyTasks,
    latestTask,
    chooseVideo,
    updateClipCount,
    loadHistory,
    submitTask,
    viewTask,
    selectHistoryTask,
    copyVideoUrl,
    deleteTask
  }
}
