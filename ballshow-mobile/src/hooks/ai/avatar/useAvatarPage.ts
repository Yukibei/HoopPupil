import { ref } from 'vue'
import { applyAiAvatar, generateAiAvatar, getAiAvatarTask, listAiAvatarTasks } from '../../../api/ai/index.js'
import { usePagePollingController } from '../../shared/usePagePollingController.js'
import { useAuthStore } from '../../../store/auth.js'
import { resolveErrorMessage, sleep } from '../../../utils/format.js'
import { prepareUploadImagePath } from '../../../utils/media/upload/imageUploadPath.js'
import {
  avatarStyleOptions,
  normalizeAiAvatarTask,
  type NormalizedAiAvatarTask
} from '../../../utils/ai/index.js'

const AVATAR_HISTORY_PAGE_SIZE = 8
const POLL_INTERVAL_MS = 2500
const MAX_POLL_TIMES = 12

export const useAvatarPage = () => {
  const authStore = useAuthStore()
  const { beginPolling, isPollingActive } = usePagePollingController()
  const selectedImagePath = ref('')
  const selectedStyle = ref(avatarStyleOptions[0]?.value || 'slam_dunk')
  const loadingHistory = ref(false)
  const generating = ref(false)
  const applyingAvatarId = ref('')
  const errorMessage = ref('')
  const avatarTasks = ref<NormalizedAiAvatarTask[]>([])
  const latestTask = ref<NormalizedAiAvatarTask | null>(null)

  const chooseImage = () => {
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (result) => {
        selectedImagePath.value = result.tempFilePaths?.[0] || ''
        latestTask.value = null
        errorMessage.value = ''
      }
    })
  }

  const applyAgentImage = async (filePath: string, autoRun = true) => {
    if (!filePath || generating.value) {
      return
    }

    selectedImagePath.value = filePath
    latestTask.value = null
    errorMessage.value = ''
    if (autoRun) {
      await submitGenerate()
    }
  }

  const loadAvatarHistory = async (options: { preserveError?: boolean } = {}) => {
    if (!authStore.isLoggedIn) {
      avatarTasks.value = []
      latestTask.value = null
      return
    }

    loadingHistory.value = true
    if (!options.preserveError) {
      errorMessage.value = ''
    }

    try {
      const response = await listAiAvatarTasks({
        pageNum: 1,
        pageSize: AVATAR_HISTORY_PAGE_SIZE
      })
      avatarTasks.value = (response.rows || []).map(normalizeAiAvatarTask)
      latestTask.value = avatarTasks.value[0] || null
    } catch (error) {
      avatarTasks.value = []
      latestTask.value = null
      errorMessage.value = resolveErrorMessage(error, '头像历史加载失败')
    } finally {
      loadingHistory.value = false
    }
  }

  const pollAvatarTask = async (avatarId: string) => {
    const pollingToken = beginPolling()

    for (let index = 0; index < MAX_POLL_TIMES; index += 1) {
      await sleep(POLL_INTERVAL_MS)
      if (!isPollingActive(pollingToken)) {
        return latestTask.value
      }

      const response = await getAiAvatarTask(avatarId)
      if (!isPollingActive(pollingToken)) {
        return latestTask.value
      }

      const normalizedTask = normalizeAiAvatarTask(response.data || {})
      latestTask.value = normalizedTask

      if (normalizedTask.status === '1' || normalizedTask.status === '2') {
        if (normalizedTask.status === '2') {
          errorMessage.value = normalizedTask.errorMessage || '头像生成失败'
        }
        await loadAvatarHistory({ preserveError: normalizedTask.status === '2' })
        return normalizedTask
      }
    }

    return latestTask.value
  }

  const submitGenerate = async () => {
    if (!selectedImagePath.value) {
      uni.showToast({ title: '请先选择照片', icon: 'none' })
      return
    }

    generating.value = true
    errorMessage.value = ''
    latestTask.value = null

    try {
      const preparedImage = await prepareUploadImagePath(selectedImagePath.value)
      if (!preparedImage.uploadPath) {
        throw new Error('图片文件不可上传，请重新选择头像底图')
      }
      const response = await generateAiAvatar(preparedImage.uploadPath, selectedStyle.value)
      const normalizedTask = normalizeAiAvatarTask(response.data || {})
      latestTask.value = normalizedTask

      if (normalizedTask.status === '2') {
        errorMessage.value = normalizedTask.errorMessage || '头像生成失败'
        uni.showToast({ title: errorMessage.value, icon: 'none' })
      }

      if (normalizedTask.avatarId) {
        if (normalizedTask.status === '0') {
          uni.showToast({ title: '任务已提交，正在生成', icon: 'none' })
          await pollAvatarTask(normalizedTask.avatarId)
        } else {
          await loadAvatarHistory({ preserveError: normalizedTask.status === '2' })
        }
      }
    } catch (error) {
      errorMessage.value = resolveErrorMessage(error, '头像生成失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      generating.value = false
    }
  }

  const previewAvatar = (task: NormalizedAiAvatarTask) => {
    const previewUrl = task.previewImg
    if (!previewUrl) {
      return
    }

    uni.previewImage({
      current: previewUrl,
      urls: [previewUrl]
    })
  }

  const applyAvatarToProfile = async (task: NormalizedAiAvatarTask) => {
    if (!task.avatarId || task.status !== '1') {
      return
    }

    applyingAvatarId.value = task.avatarId
    try {
      await applyAiAvatar(task.avatarId)
      await authStore.fetchProfile()
      uni.showToast({ title: '头像已应用', icon: 'success' })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '应用头像失败'),
        icon: 'none'
      })
    } finally {
      applyingAvatarId.value = ''
    }
  }

  const saveAvatar = (task: NormalizedAiAvatarTask) => {
    const imageUrl = task.resultImg || task.sourceImg
    if (!imageUrl) {
      return
    }

    uni.getImageInfo({
      src: imageUrl,
      success: (imageInfo) => {
        uni.saveImageToPhotosAlbum({
          filePath: imageInfo.path,
          success: () => {
            uni.showToast({ title: '已保存到相册', icon: 'success' })
          },
          fail: () => {
            uni.showToast({ title: '保存失败，请检查权限', icon: 'none' })
          }
        })
      },
      fail: () => {
        uni.showToast({ title: '图片下载失败', icon: 'none' })
      }
    })
  }

  return {
    avatarStyleOptions,
    selectedImagePath,
    selectedStyle,
    loadingHistory,
    generating,
    applyingAvatarId,
    errorMessage,
    avatarTasks,
    latestTask,
    chooseImage,
    applyAgentImage,
    loadAvatarHistory,
    submitGenerate,
    previewAvatar,
    applyAvatarToProfile,
    saveAvatar
  }
}
