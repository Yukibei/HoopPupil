import { ref } from 'vue'
import {
  createAiVideoTask,
  deleteAiVideoTasks,
  getAiVideoStatus,
  listAiVideoTasks,
  type AiVideoCreatePayload
} from '../../../api/ai/index.js'
import { usePagePollingController } from '../../shared/usePagePollingController.js'
import { useAuthStore } from '../../../store/auth.js'
import { confirmAction, resolveErrorMessage, sleep } from '../../../utils/format.js'
import { normalizeAiVideoTask, videoTypeOptions, type NormalizedAiVideoTask } from '../../../utils/ai/video.js'
import { createPendingAiVideoTask, resolveAiVideoId } from './videoTaskSupport.js'
import { useVideoPlayerSearch } from './useVideoPlayerSearch.js'

const HISTORY_PAGE_SIZE = 6
const POLL_INTERVAL_MS = 3000
const MAX_POLL_TIMES = 20

export const useVideoPage = () => {
  const authStore = useAuthStore()
  const { beginPolling, isPollingActive } = usePagePollingController()
  const selectedType = ref(videoTypeOptions[0]?.value || 'highlight')
  const title = ref('')
  const style = ref('')
  const duration = ref(8)
  const prompt = ref('')
  const loadingHistory = ref(false)
  const generating = ref(false)
  const deletingVideoId = ref('')
  const errorMessage = ref('')
  const historyVideos = ref<NormalizedAiVideoTask[]>([])
  const currentVideo = ref<NormalizedAiVideoTask | null>(null)

  const playerSearch = useVideoPlayerSearch({
    isLoggedIn: () => authStore.isLoggedIn,
    setErrorMessage: (message) => {
      errorMessage.value = message
    }
  })

  const loadHistory = async () => {
    if (!authStore.isLoggedIn) {
      historyVideos.value = []
      currentVideo.value = null
      return
    }

    loadingHistory.value = true
    try {
      const response = await listAiVideoTasks({
        pageNum: 1,
        pageSize: HISTORY_PAGE_SIZE
      })
      historyVideos.value = (response.rows || []).map(normalizeAiVideoTask)
      if (!currentVideo.value?.videoId) {
        currentVideo.value = historyVideos.value[0] || null
      } else {
        currentVideo.value =
          historyVideos.value.find((item) => item.videoId === currentVideo.value?.videoId) ||
          currentVideo.value
      }
    } catch (error) {
      historyVideos.value = []
      currentVideo.value = null
      errorMessage.value = resolveErrorMessage(error, '视频历史加载失败')
    } finally {
      loadingHistory.value = false
    }
  }

  const pollVideo = async (videoId: string) => {
    const pollingToken = beginPolling()

    for (let index = 0; index < MAX_POLL_TIMES; index += 1) {
      await sleep(POLL_INTERVAL_MS)
      if (!isPollingActive(pollingToken)) {
        return currentVideo.value
      }

      const response = await getAiVideoStatus(videoId)
      if (!isPollingActive(pollingToken)) {
        return currentVideo.value
      }

      const normalizedVideo = normalizeAiVideoTask(response.data || {})
      currentVideo.value = normalizedVideo

      if (normalizedVideo.status === '2' || normalizedVideo.status === '3') {
        await loadHistory()
        return normalizedVideo
      }
    }

    if (!isPollingActive(pollingToken)) {
      return currentVideo.value
    }

    errorMessage.value = '视频任务轮询超时，请稍后到历史记录查看'
    uni.showToast({ title: errorMessage.value, icon: 'none' })
    return currentVideo.value
  }

  const submitCreate = async () => {
    if (!playerSearch.selectedPlayerId.value) {
      uni.showToast({ title: '请先选择球员', icon: 'none' })
      return
    }
    if (!title.value.trim()) {
      uni.showToast({ title: '请输入视频标题', icon: 'none' })
      return
    }
    if (selectedType.value === 'custom' && !prompt.value.trim()) {
      uni.showToast({ title: '自定义模式需要填写提示词', icon: 'none' })
      return
    }

    generating.value = true
    errorMessage.value = ''

    const payload: AiVideoCreatePayload = {
      playerId: Number(playerSearch.selectedPlayerId.value),
      videoType: selectedType.value,
      title: title.value.trim(),
      duration: duration.value,
      ...(style.value.trim() ? { style: style.value.trim() } : {}),
      ...(selectedType.value === 'custom' ? { prompt: prompt.value.trim() } : {})
    }

    try {
      const response = await createAiVideoTask(payload)
      const videoId = resolveAiVideoId(response.data)
      if (!videoId) {
        throw new Error('AI 视频任务创建成功，但未返回 videoId')
      }

      currentVideo.value = createPendingAiVideoTask(videoId, payload)
      uni.showToast({ title: '视频任务已创建', icon: 'none' })
      await pollVideo(videoId)
    } catch (error) {
      currentVideo.value = null
      errorMessage.value = resolveErrorMessage(error, 'AI 视频创建失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      generating.value = false
    }
  }

  const viewVideo = async (video: NormalizedAiVideoTask) => {
    if (!video.videoId) {
      return
    }

    try {
      const response = await getAiVideoStatus(video.videoId)
      const normalizedVideo = normalizeAiVideoTask(response.data || {})
      currentVideo.value = normalizedVideo
      if (normalizedVideo.status === '0' || normalizedVideo.status === '1') {
        await pollVideo(normalizedVideo.videoId)
      }
    } catch (error) {
      uni.showToast({ title: resolveErrorMessage(error, '视频详情加载失败'), icon: 'none' })
    }
  }

  const copyVideoUrl = (video: NormalizedAiVideoTask) => {
    if (!video.videoUrl) {
      uni.showToast({ title: '当前视频还未生成完成', icon: 'none' })
      return
    }

    uni.setClipboardData({
      data: video.videoUrl,
      success: () => {
        uni.showToast({ title: '视频链接已复制', icon: 'none' })
      }
    })
  }

  const deleteVideo = async (video: NormalizedAiVideoTask) => {
    if (!video.videoId) {
      return
    }

    const confirmed = await confirmAction('确认删除这条 AI 视频记录吗？')
    if (!confirmed) {
      return
    }

    deletingVideoId.value = video.videoId
    try {
      await deleteAiVideoTasks(video.videoId)
      if (currentVideo.value?.videoId === video.videoId) {
        currentVideo.value = null
      }
      await loadHistory()
      uni.showToast({ title: '删除成功', icon: 'success' })
    } catch (error) {
      uni.showToast({ title: resolveErrorMessage(error, '删除视频记录失败'), icon: 'none' })
    } finally {
      deletingVideoId.value = ''
    }
  }

  return {
    playerKeyword: playerSearch.playerKeyword,
    playerOptions: playerSearch.playerOptions,
    selectedPlayerId: playerSearch.selectedPlayerId,
    selectedPlayerName: playerSearch.selectedPlayerName,
    selectedType,
    title,
    style,
    duration,
    prompt,
    loadingPlayers: playerSearch.loadingPlayers,
    loadingHistory,
    generating,
    deletingVideoId,
    errorMessage,
    historyVideos,
    currentVideo,
    videoTypeOptions,
    loadPlayerOptions: playerSearch.loadPlayerOptions,
    searchPlayers: playerSearch.searchPlayers,
    selectPlayer: playerSearch.selectPlayer,
    loadHistory,
    submitCreate,
    viewVideo,
    copyVideoUrl,
    deleteVideo
  }
}
