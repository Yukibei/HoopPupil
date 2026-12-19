import { ref } from 'vue'
import { analyzeEnhancedPose, analyzePoseVideo, getPoseTask } from '../../../api/ai/index.js'
import { buildPageUrl } from '../../../utils/auth.js'
import { resolveErrorMessage, sleep } from '../../../utils/format.js'
import { runtimeEnv } from '../../../utils/env.js'
import { normalizeRuntimeUrl } from '../../../utils/network/runtimeUrl.js'
import { getToken } from '../../../utils/storage.js'
import { AI_PAGE_ROUTES } from '../../../utils/pageRoutes.js'
import { prepareUploadImagePath } from '../../../utils/media/upload/imageUploadPath.js'
import {
  createPosePreviewSessionId,
  mergePoseReportCache
} from '../../../utils/ai/pose-report-cache.js'
import { usePagePollingController } from '../../shared/usePagePollingController.js'
import {
  normalizeEnhancedPoseAnalysis,
  type NormalizedEnhancedPoseAnalysis
} from '../../../utils/ai/index.js'

const DEBUG_POSE_ANALYZE = true
const POLL_INTERVAL_MS = 2500
const MAX_POLL_TIMES = 20

const createObjectUrl = (file: File): string => {
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    return URL.createObjectURL(file)
  }

  return ''
}

const createVideoPoster = async (videoUrl: string): Promise<string> => {
  if (typeof document === 'undefined' || !videoUrl) {
    return ''
  }

  return await new Promise((resolve) => {
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.muted = true
    video.playsInline = true
    video.crossOrigin = 'anonymous'
    video.src = videoUrl

    const cleanup = () => {
      video.removeAttribute('src')
      video.load()
    }

    const captureFrame = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = video.videoWidth || 720
        canvas.height = video.videoHeight || 1280
        const context = canvas.getContext('2d')
        if (!context) {
          cleanup()
          resolve('')
          return
        }

        context.drawImage(video, 0, 0, canvas.width, canvas.height)
        const poster = canvas.toDataURL('image/jpeg', 0.82)
        cleanup()
        resolve(poster)
      } catch {
        cleanup()
        resolve('')
      }
    }

    video.onloadedmetadata = () => {
      const duration = Number(video.duration || 0)
      const targetTime = duration > 0 ? Math.min(duration * 0.15, duration > 1 ? 0.5 : 0.3) : 0.3
      video.currentTime = targetTime
    }

    video.onseeked = captureFrame
    video.onloadeddata = () => {
      if (!video.currentTime || video.currentTime <= 0.01) {
        const duration = Number(video.duration || 0)
        video.currentTime = duration > 0 ? Math.min(duration * 0.15, duration > 1 ? 0.5 : 0.3) : 0.3
        return
      }

      captureFrame()
    }

    video.onerror = () => {
      cleanup()
      resolve('')
    }
  })
}

const createEmptyAnalysis = (): NormalizedEnhancedPoseAnalysis => normalizeEnhancedPoseAnalysis()

const hasMeaningfulAnalysis = (result: NormalizedEnhancedPoseAnalysis) => {
  const scoreValues = [result.actionScore, result.techScore, result.safetyScore, result.finalScore]
    .map((item) => Number(item))
    .filter((item) => Number.isFinite(item))

  return (
    result.actionLabel !== '未识别动作' ||
    scoreValues.some((item) => item > 0) ||
    result.keypoints.length > 0 ||
    result.diagnoses.length > 0 ||
    result.stages.length > 0 ||
    result.actionSteps.length > 0
  )
}

const hasUsableAnalysis = (result: NormalizedEnhancedPoseAnalysis, taskId: string) => {
  if (taskId) {
    return true
  }

  return hasMeaningfulAnalysis(result)
}

export const usePosePage = () => {
  const { beginPolling, isPollingActive } = usePagePollingController()

  const selectedMediaType = ref<'image' | 'video' | ''>('')
  const selectedImagePath = ref('')
  const selectedVideoPath = ref('')
  const selectedVideoPoster = ref('')
  const selectedMediaDuration = ref(0)
  const previewSessionId = ref('')

  const browserSelectedFile = ref<File | null>(null)

  const analyzing = ref(false)
  const analysisStatus = ref<'idle' | 'submitting' | 'polling' | 'success' | 'error'>('idle')
  const errorMessage = ref('')
  const analysisTaskId = ref('')
  const videoTaskId = ref('')
  const analysisResult = ref<NormalizedEnhancedPoseAnalysis>(createEmptyAnalysis())

  const resetAnalysis = () => {
    errorMessage.value = ''
    analysisTaskId.value = ''
    videoTaskId.value = ''
    analysisStatus.value = 'idle'
    analysisResult.value = createEmptyAnalysis()
  }

  const uploadImageByBrowserFile = async (file: File) => {
    const formData = new FormData()
    formData.append('image', file, file.name || 'upload.jpg')

    const response = await fetch(normalizeRuntimeUrl(`${runtimeEnv.apiBaseUrl}/pose/analyze/enhanced`), {
      method: 'POST',
      headers: {
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {})
      },
      body: formData
    })

    const payload = await response.json()
    if (!response.ok || (typeof payload?.code === 'number' && payload.code !== 200)) {
      throw new Error(payload?.msg || payload?.detail || '图片分析提交失败')
    }

    return payload
  }

  const uploadVideoByBrowserFile = async (file: File) => {
    const formData = new FormData()
    formData.append('video', file, file.name || 'upload.mp4')

    const response = await fetch(normalizeRuntimeUrl(`${runtimeEnv.apiBaseUrl}/pose/analyze/video`), {
      method: 'POST',
      headers: {
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {})
      },
      body: formData
    })

    const payload = await response.json()
    if (!response.ok || (typeof payload?.code === 'number' && payload.code !== 200)) {
      throw new Error(payload?.msg || payload?.detail || '视频分析提交失败')
    }

    return payload
  }

  const applySelectedMedia = async (file: {
    fileType?: string
    tempFilePath?: string
    duration?: number
  }) => {
    resetAnalysis()
    browserSelectedFile.value = null
    previewSessionId.value = createPosePreviewSessionId()

    if (file.fileType === 'video') {
      selectedMediaType.value = 'video'
      selectedVideoPath.value = file.tempFilePath || ''
      selectedVideoPoster.value = await createVideoPoster(selectedVideoPath.value)
      selectedMediaDuration.value = Number(file.duration || 0)
      selectedImagePath.value = ''
      return
    }

    selectedMediaType.value = 'image'
    selectedImagePath.value = file.tempFilePath || ''
    selectedVideoPath.value = ''
    selectedVideoPoster.value = ''
    selectedMediaDuration.value = 0
  }

  const chooseMediaByBrowser = () => {
    if (typeof document === 'undefined') {
      uni.showToast({ title: '当前环境不支持素材选择', icon: 'none' })
      return
    }

    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*,video/*'

    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) {
        return
      }

      await applySelectedMedia({
        fileType: file.type.startsWith('video/') ? 'video' : 'image',
        tempFilePath: createObjectUrl(file)
      })
      browserSelectedFile.value = file
    }

    input.click()
  }

  const chooseMedia = () => {
    if (typeof uni.chooseMedia !== 'function') {
      chooseMediaByBrowser()
      return
    }

    uni.chooseMedia({
      count: 1,
      mediaType: ['image', 'video'],
      sourceType: ['album', 'camera'],
      maxDuration: 300,
      sizeType: ['compressed'],
      success: async (result) => {
        const file = Array.isArray(result.tempFiles) ? result.tempFiles[0] : undefined
        if (!file) {
          return
        }

        await applySelectedMedia(file)
      }
    })
  }

  const chooseImage = () => {
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (result) => {
        selectedMediaType.value = 'image'
        selectedImagePath.value = result.tempFilePaths?.[0] || ''
        selectedVideoPath.value = ''
        selectedVideoPoster.value = ''
        selectedMediaDuration.value = 0
        previewSessionId.value = createPosePreviewSessionId()
        resetAnalysis()
      }
    })
  }

  const applyAgentImage = async (filePath: string, autoRun = true) => {
    if (!filePath || analyzing.value) {
      return
    }

    await applySelectedMedia({
      fileType: 'image',
      tempFilePath: filePath
    })
    if (autoRun) {
      await submitAnalyze()
    }
  }

  const chooseVideo = () => {
    uni.chooseVideo({
      sourceType: ['album', 'camera'],
      compressed: true,
      maxDuration: 300,
      success: (result) => {
        selectedMediaType.value = 'video'
        selectedVideoPath.value = result.tempFilePath || ''
        selectedVideoPoster.value = ''
        selectedMediaDuration.value = Number(result.duration || 0)
        selectedImagePath.value = ''
        previewSessionId.value = createPosePreviewSessionId()
        resetAnalysis()
      }
    })
  }

  const pollAnalyzeTask = async (taskId: string, mediaType: 'image' | 'video') => {
    const pollingToken = beginPolling()
    analysisStatus.value = 'polling'

    for (let index = 0; index < MAX_POLL_TIMES; index += 1) {
      await sleep(POLL_INTERVAL_MS)
      if (!isPollingActive(pollingToken)) {
        return analysisResult.value
      }

      const response = await getPoseTask(taskId)
      if (!isPollingActive(pollingToken)) {
        return analysisResult.value
      }

      const taskData = (response.data || {}) as Record<string, unknown>
      const status = String(taskData.status ?? '')
      const normalizedResult = normalizeEnhancedPoseAnalysis(taskData)

      if (DEBUG_POSE_ANALYZE) {
        console.log('[pose][poll-task][raw]', JSON.parse(JSON.stringify(taskData)))
        console.log('[pose][poll-task][normalized]', JSON.parse(JSON.stringify(normalizedResult)))
      }

      if (hasMeaningfulAnalysis(normalizedResult)) {
        analysisResult.value = normalizedResult
        analysisStatus.value = 'success'
        mergePoseReportCache({
          mediaType,
          analysisTaskId: mediaType === 'image' ? taskId : '',
          videoTaskId: mediaType === 'video' ? taskId : '',
          previewUrl: mediaType === 'video' ? selectedVideoPath.value : selectedImagePath.value,
          posterUrl: selectedVideoPoster.value,
          videoDuration: selectedMediaDuration.value,
          previewSessionId: previewSessionId.value,
          analysis: mediaType === 'image' ? (taskData as never) : undefined,
          videoAnalysis: mediaType === 'video' ? (taskData as never) : undefined
        })
        return normalizedResult
      }

      if (status === '0' || status === '' || (status === '1' && !hasMeaningfulAnalysis(normalizedResult))) {
        continue
      }

      const taskError = [taskData.errorMsg, taskData.msg, taskData.message]
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .find(Boolean)

      throw new Error(taskError || '姿态分析失败')
    }

    throw new Error('姿态分析轮询超时，请稍后查看姿态报告')
  }

  const submitAnalyze = async () => {
    const mediaType = selectedMediaType.value
    const filePath = mediaType === 'video' ? selectedVideoPath.value : selectedImagePath.value

    if (!mediaType || !filePath) {
      uni.showToast({ title: '请先选择图片或视频', icon: 'none' })
      return
    }

    analyzing.value = true
    analysisStatus.value = 'submitting'
    errorMessage.value = ''

    try {
      const preparedImage = mediaType === 'image' && !browserSelectedFile.value
        ? await prepareUploadImagePath(filePath)
        : null
      if (preparedImage && !preparedImage.uploadPath) {
        throw new Error('图片文件不可上传，请重新选择图片')
      }
      const response = mediaType === 'video'
        ? browserSelectedFile.value && typeof document !== 'undefined'
          ? await uploadVideoByBrowserFile(browserSelectedFile.value)
          : await analyzePoseVideo(filePath)
        : browserSelectedFile.value && typeof document !== 'undefined'
          ? await uploadImageByBrowserFile(browserSelectedFile.value)
          : await analyzeEnhancedPose(preparedImage?.uploadPath || filePath)
      const taskId = String(response.data?.taskId ?? response.data ?? '').trim()

      if (DEBUG_POSE_ANALYZE) {
        console.log('[pose][submit][raw]', JSON.parse(JSON.stringify(response.data ?? response)))
      }

      if (!taskId) {
        throw new Error(`${mediaType === 'video' ? '视频' : '图片'}姿态分析任务提交成功，但未返回 taskId`)
      }

      if (mediaType === 'video') {
        videoTaskId.value = taskId
        analysisTaskId.value = ''
      } else {
        analysisTaskId.value = taskId
        videoTaskId.value = ''
      }

      uni.showToast({ title: '分析任务已提交', icon: 'none' })
      await pollAnalyzeTask(taskId, mediaType)
    } catch (error) {
      resetAnalysis()
      analysisStatus.value = 'error'
      errorMessage.value = resolveErrorMessage(error, '姿态分析失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      analyzing.value = false
    }
  }

  const openReportPage = () => {
    const taskId = selectedMediaType.value === 'video' ? videoTaskId.value : analysisTaskId.value
    if (!hasUsableAnalysis(analysisResult.value, taskId)) {
      uni.showToast({ title: '请先完成一次姿态分析', icon: 'none' })
      return
    }

    uni.navigateTo({
      url: buildPageUrl(AI_PAGE_ROUTES.poseReport, {
        analysisTaskId: analysisTaskId.value,
        videoTaskId: videoTaskId.value
      })
    })
  }

  const openMatchPage = () => {
    uni.navigateTo({ url: AI_PAGE_ROUTES.poseMatch })
  }

  return {
    selectedMediaType,
    selectedImagePath,
    selectedVideoPath,
    selectedVideoPoster,
    selectedMediaDuration,
    analyzing,
    analysisStatus,
    errorMessage,
    analysisTaskId,
    videoTaskId,
    analysisResult,
    chooseMedia,
    chooseImage,
    applyAgentImage,
    chooseVideo,
    submitAnalyze,
    openReportPage,
    openMatchPage
  }
}
