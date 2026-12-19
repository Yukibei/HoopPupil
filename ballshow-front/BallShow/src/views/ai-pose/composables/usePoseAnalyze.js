/**
 * 动作拆解页面 - 分析逻辑 composable
 * 管理基础/增强/视频三种分析模式的状态和 API 调用
 */
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { analyzeAction, analyzeEnhanced, analyzeVideo, delPoseTask, getPoseTask, listPoseHistory } from '@/api/pose'
import { normalizeVideoResultPayload, parseKeypointsFromJson } from './poseResultNormalizer'
import { generateKeyFrameThumbnails } from './video-frame-utils'
import { isCompletedAnalyzeResult, resolveAnalyzeSubmitResponse } from './support/analyzeTaskResponse'

const POLL_INTERVAL_MS = 1500
const MAX_POLL_ATTEMPTS = 240

export function usePoseAnalyze() {
  const { proxy } = getCurrentInstance()
  const taskTypeByMode = {
    basic: 'analyze',
    enhanced: 'enhanced',
    video: 'video'
  }

  const analyzing = ref(false)
  const llmLoading = ref(false)
  const selectedFile = ref(null)
  const selectedVideo = ref(null)
  const previewUrl = ref('')
  const videoPreviewUrl = ref('')
  const result = ref(null)
  const enhancedResult = ref(null)
  const fileList = ref([])
  const videoFileList = ref([])
  const analyzeMode = ref('basic')
  const videoFrames = ref([])
  const selectedFrameIdx = ref(0)
  const histLoading = ref(false)
  const histTotal = ref(0)
  const historyList = ref([])
  const histParams = reactive({ pageNum: 1, pageSize: 10, taskType: taskTypeByMode.basic })

  let pollTimer = null
  let pollAttempts = 0

  const actionTagType = computed(() => {
    const typeMap = { shoot: 'danger', dribble: 'warning', pass: '', defend: 'success', layup: 'warning', dunk: 'danger' }
    return typeMap[result.value?.actionType || result.value?.action_type] || 'info'
  })

  function handleFileChange(file) {
    if (file.raw.size > 10 * 1024 * 1024) {
      proxy.$modal.msgError('图片不能超过 10MB')
      fileList.value = []
      return
    }
    selectedFile.value = file.raw
    previewUrl.value = URL.createObjectURL(file.raw)
    result.value = null
  }

  function handleExceed() {
    proxy.$modal.msgWarning('每次只能上传一个文件，请先清除')
  }

  function handleClear() {
    clearPollTimer()
    analyzing.value = false
    llmLoading.value = false
    selectedFile.value = null
    selectedVideo.value = null
    previewUrl.value = ''
    videoPreviewUrl.value = ''
    result.value = null
    enhancedResult.value = null
    fileList.value = []
    videoFileList.value = []
    videoFrames.value = []
    selectedFrameIdx.value = 0
  }

  function handleVideoChange(file) {
    if (file.raw.size > 100 * 1024 * 1024) {
      proxy.$modal.msgError('视频不能超过 100MB')
      videoFileList.value = []
      return
    }
    selectedVideo.value = file.raw
    videoPreviewUrl.value = URL.createObjectURL(file.raw)
    result.value = null
    enhancedResult.value = null
  }

  function handleFrameSelect(idx) {
    selectedFrameIdx.value = idx
    const frame = videoFrames.value[idx]
    if (!frame) {
      return
    }
    const frameKeypoints = Array.isArray(frame.keypoints) && frame.keypoints.length
      ? frame.keypoints
      : parseKeypointsFromJson(frame.keypointsJson)
    previewUrl.value = frame.thumbnailUrl || ''
    result.value = {
      ...result.value,
      keypoints: frameKeypoints.length ? frameKeypoints : (result.value?.keypoints || [])
    }
  }

  function handleAnalyze() {
    if (analyzeMode.value === 'video') {
      doVideoAnalyze()
      return
    }
    if (analyzeMode.value === 'enhanced') {
      doEnhancedAnalyze()
      return
    }
    doBasicAnalyze()
  }

  function doBasicAnalyze() {
    if (!selectedFile.value) return
    enhancedResult.value = null
    submitAnalyzeTask({
      mode: 'basic',
      request: analyzeAction,
      fieldName: 'image',
      file: selectedFile.value,
      successMessage: '分析完成',
      failurePrefix: '动作分析失败'
    })
  }

  function doEnhancedAnalyze() {
    if (!selectedFile.value) return
    submitAnalyzeTask({
      mode: 'enhanced',
      request: analyzeEnhanced,
      fieldName: 'image',
      file: selectedFile.value,
      successMessage: '增强分析完成',
      failurePrefix: '增强分析失败',
      withLlmLoading: true
    })
  }

  function doVideoAnalyze() {
    if (!selectedVideo.value) return
    enhancedResult.value = null
    submitAnalyzeTask({
      mode: 'video',
      request: analyzeVideo,
      fieldName: 'video',
      file: selectedVideo.value,
      successMessage: '视频分析完成',
      failurePrefix: '视频分析失败'
    })
  }

  async function submitAnalyzeTask(options) {
    clearPollTimer()
    analyzing.value = true
    llmLoading.value = Boolean(options.withLlmLoading)

    const formData = new FormData()
    formData.append(options.fieldName, options.file)

    try {
      const res = await options.request(formData)
      const resolved = resolveAnalyzeSubmitResponse(res.data)
      if (resolved.mode === 'direct') {
        await finishAnalyzeResult(resolved.result, options)
        return
      }
      pollAttempts = 0
      await pollAnalyzeTask(resolved.taskId, options)
    } catch (error) {
      handleAnalyzeFailure(error, options.failurePrefix)
    }
  }

  async function pollAnalyzeTask(taskId, options) {
    try {
      const res = await getPoseTask(taskId)
      const data = res.data

      if (isCompletedAnalyzeResult(data)) {
        await finishAnalyzeResult(data, options)
        return
      }

      const status = String(data?.status ?? '')
      if (status === '0' || status === '1') {
        scheduleNextPoll(taskId, options)
        return
      }

      const taskError = data?.errorMsg || data?.msg || data?.message || options.failurePrefix
      handleAnalyzeFailure(new Error(taskError), options.failurePrefix)
    } catch (error) {
      handleAnalyzeFailure(error, options.failurePrefix)
    }
  }

  function scheduleNextPoll(taskId, options) {
    pollAttempts += 1
    if (pollAttempts > MAX_POLL_ATTEMPTS) {
      handleAnalyzeFailure(new Error('分析任务轮询超时'), '分析任务处理超时')
      return
    }
    clearTimeout(pollTimer)
    pollTimer = setTimeout(() => {
      pollAnalyzeTask(taskId, options)
    }, POLL_INTERVAL_MS)
  }

  function clearPollTimer() {
    if (pollTimer) {
      clearTimeout(pollTimer)
      pollTimer = null
    }
    pollAttempts = 0
  }

  async function finishAnalyzeResult(data, options) {
    clearPollTimer()
    if (options.mode === 'video') {
      await applyVideoAnalyzeResult(data)
    } else {
      result.value = data
      if (options.mode === 'enhanced') {
        enhancedResult.value = data
      }
    }
    proxy.$modal.msgSuccess(options.successMessage)
    loadHistory()
    analyzing.value = false
    llmLoading.value = false
  }

  async function applyVideoAnalyzeResult(payload) {
    const normalized = normalizeVideoResultPayload(payload)
    result.value = normalized
    console.info('[pose-video] normalized result', {
      actionType: normalized.actionType,
      actionLabel: normalized.actionLabel,
      actionScore: normalized.actionScore,
      topKeypoints: normalized.keypoints?.length || 0,
      frameCount: normalized.keyFrames?.length || 0
    })

    const rawFrames = normalized.keyFrames || []
    videoFrames.value = rawFrames.map((frame) => ({
      ...frame,
      keypoints: Array.isArray(frame.keypoints) && frame.keypoints.length ? frame.keypoints : parseKeypointsFromJson(frame.keypointsJson),
      keypoints3d: Array.isArray(frame.keypoints3d) ? frame.keypoints3d : (Array.isArray(frame.keypoints_3d) ? frame.keypoints_3d : []),
      thumbnailUrl: frame.thumbnailUrl || ''
    }))

    if (videoFrames.value.length) {
      handleFrameSelect(0)
      await generateThumbnailsSafely()
      return
    }

    if (!normalized.keypoints?.length) {
      proxy.$modal.msgWarning('视频分析成功，但未检测到关键点数据')
    }
  }

  async function generateThumbnailsSafely() {
    try {
      await generateKeyFrameThumbnails(videoPreviewUrl.value, videoFrames.value)
      videoFrames.value = [...videoFrames.value]
      handleFrameSelect(selectedFrameIdx.value)
    } catch (error) {
      console.warn('[pose-video] generate thumbnails failed', error)
    }
  }

  function handleAnalyzeFailure(error, failurePrefix) {
    clearPollTimer()
    analyzing.value = false
    llmLoading.value = false
    const backendMsg = error?.response?.data?.msg || error?.response?.data?.message || error?.message
    proxy.$modal.msgError(backendMsg ? `${failurePrefix}：${backendMsg}` : failurePrefix)
  }

  function loadHistory() {
    histLoading.value = true
    listPoseHistory(histParams).then((res) => {
      historyList.value = res.rows || []
      histTotal.value = res.total || 0
    }).finally(() => {
      histLoading.value = false
    })
  }

  function handleDelete(row) {
    proxy.$modal.confirm(`确认删除记录 #${row.taskId} 吗？`)
      .then(() => delPoseTask(row.taskId))
      .then(() => {
        proxy.$modal.msgSuccess('删除成功')
        loadHistory()
      })
      .catch(() => {})
  }

  watch(analyzeMode, (mode) => {
    histParams.pageNum = 1
    histParams.taskType = taskTypeByMode[mode] || taskTypeByMode.basic
    loadHistory()
  })

  onMounted(() => {
    histParams.taskType = taskTypeByMode[analyzeMode.value] || taskTypeByMode.basic
    loadHistory()
  })

  onBeforeUnmount(() => {
    clearPollTimer()
  })

  return {
    analyzing, llmLoading, selectedFile, selectedVideo,
    previewUrl, videoPreviewUrl, result, enhancedResult,
    fileList, videoFileList, analyzeMode,
    videoFrames, selectedFrameIdx,
    histLoading, histTotal, historyList, histParams,
    actionTagType,
    handleFileChange, handleExceed, handleClear,
    handleVideoChange, handleFrameSelect, handleAnalyze,
    loadHistory, handleDelete
  }
}
