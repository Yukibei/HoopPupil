import { computed, ref } from 'vue'
import { deleteReidTask, listReidHistory } from '../../../api/ai/index.js'
import { useAuthStore } from '../../../store/auth.js'
import { BASKETBALL_PAGE_ROUTES } from '../../../utils/pageRoutes.js'
import { resolveErrorMessage } from '../../../utils/format.js'
import { resolvePreviewImageRequest } from '../../../utils/media/preview.js'
import {
  buildReidHistoryPageModel,
  normalizeReidTask,
  type NormalizedReidMatchItem,
  type NormalizedReidTask,
  type ReidHistoryFilter
} from '../../../utils/ai/index.js'

const HISTORY_PAGE_SIZE = 20

export const useReidHistoryPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const deletingTaskId = ref('')
  const errorMessage = ref('')
  const tasks = ref<NormalizedReidTask[]>([])
  const activeFilter = ref<ReidHistoryFilter>('all')
  const selectedTaskId = ref('')
  const pendingDeleteTask = ref<NormalizedReidTask | null>(null)

  const pageModel = computed(() =>
    buildReidHistoryPageModel(tasks.value, activeFilter.value, selectedTaskId.value)
  )

  const loadPage = async () => {
    if (!authStore.isLoggedIn) {
      tasks.value = []
      selectedTaskId.value = ''
      return
    }

    loading.value = true
    errorMessage.value = ''

    try {
      const response = await listReidHistory({
        pageNum: 1,
        pageSize: HISTORY_PAGE_SIZE
      })
      tasks.value = (response.rows || []).map(normalizeReidTask)
      if (!selectedTaskId.value) {
        selectedTaskId.value = tasks.value[0]?.taskId || ''
      }
    } catch (error) {
      tasks.value = []
      selectedTaskId.value = ''
      errorMessage.value = resolveErrorMessage(error, 'ReID 历史记录加载失败')
    } finally {
      loading.value = false
    }
  }

  const selectFilter = (filter: ReidHistoryFilter) => {
    activeFilter.value = filter
    const firstTask = buildReidHistoryPageModel(tasks.value, filter, '').filteredTasks[0]
    selectedTaskId.value = firstTask?.taskId || ''
  }

  const selectTask = (task: NormalizedReidTask) => {
    selectedTaskId.value = task.taskId
  }

  const previewImage = (current: string, urls?: string[]) => {
    const previewRequest = resolvePreviewImageRequest(current, urls)

    if (!previewRequest) {
      return
    }

    uni.previewImage(previewRequest)
  }

  const previewResultImage = (task: NormalizedReidTask, result: NormalizedReidMatchItem) => {
    previewImage(
      result.imageUrl,
      task.results.map((item) => item.imageUrl).filter((item) => item.length > 0)
    )
  }

  const openPlayerDetail = (playerId: string) => {
    if (!playerId) {
      return
    }

    uni.navigateTo({
      url: `${BASKETBALL_PAGE_ROUTES.playerDetail}?playerId=${playerId}`
    })
  }

  const requestRemoveTask = (task: NormalizedReidTask) => {
    if (!task.taskId) {
      return
    }

    pendingDeleteTask.value = task
  }

  const cancelRemoveTask = () => {
    pendingDeleteTask.value = null
  }

  const confirmRemoveTask = async () => {
    const task = pendingDeleteTask.value
    if (!task?.taskId) {
      return
    }

    deletingTaskId.value = task.taskId

    try {
      await deleteReidTask(task.taskId)
      tasks.value = tasks.value.filter((item) => item.taskId !== task.taskId)
      if (selectedTaskId.value === task.taskId) {
        selectedTaskId.value = ''
      }

      const fallbackTask = buildReidHistoryPageModel(
        tasks.value,
        activeFilter.value,
        selectedTaskId.value
      ).selectedTask
      selectedTaskId.value = fallbackTask?.taskId || ''
      pendingDeleteTask.value = null

      uni.showToast({
        title: '删除成功',
        icon: 'success'
      })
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
    loading,
    deletingTaskId,
    pendingDeleteTask,
    errorMessage,
    activeFilter,
    pageModel,
    loadPage,
    selectFilter,
    selectTask,
    previewImage,
    previewResultImage,
    openPlayerDetail,
    requestRemoveTask,
    cancelRemoveTask,
    confirmRemoveTask
  }
}
