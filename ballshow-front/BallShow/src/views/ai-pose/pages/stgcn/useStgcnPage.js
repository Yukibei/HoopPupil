import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { analyzeStgcn, analyzeStgcnVideo } from '@/api/pose'
import { resolveStgcnPrimaryResult } from './stgcnResultSupport'

const topNOptions = [3, 5]
const LOW_CONFIDENCE_THRESHOLD = 0.2

export function useStgcnPage(modal) {
  const uploadMode = ref('image')
  const selectedFile = ref(null)
  const fileList = ref([])
  const previewUrl = ref('')
  const result = ref(null)
  const analyzing = ref(false)
  const topNCount = ref(5)
  const playbackIndex = ref(0)

  const playbackFrames = computed(() => result.value?.playbackFrames || result.value?.playback_frames || [])
  const currentPlaybackFrame = computed(() => playbackFrames.value[playbackIndex.value] || playbackFrames.value[0] || null)
  const primaryResult = computed(() => resolveStgcnPrimaryResult(result.value || {}))
  const canvasImageUrl = computed(() => {
    const base64 = result.value?.skeletonImageBase64 || result.value?.skeleton_image_base64
    return base64 ? `data:image/jpeg;base64,${base64}` : ''
  })
  const actionLabel = computed(() => primaryResult.value.actionLabel)
  const actionType = computed(() => primaryResult.value.actionType)
  const primaryConfidenceText = computed(() => formatConfidence(primaryResult.value.confidence))
  const predictionMethod = computed(() => String(result.value?.method || ''))
  const isDemoModel = computed(() => predictionMethod.value === 'stgcn_random_init')
  const isLowConfidence = computed(() => {
    if (!result.value) {
      return false
    }
    const confidence = normalizeConfidence(primaryResult.value.confidence)
    return confidence > 0 && confidence < LOW_CONFIDENCE_THRESHOLD
  })
  const resultWarningTag = computed(() => {
    if (!result.value) return ''
    if (isDemoModel.value) return '演示模型'
    if (isLowConfidence.value) return '低可信'
    return ''
  })
  const resultWarning = computed(() => {
    if (!result.value) return ''
    if (isDemoModel.value) {
      return '当前 ST-GCN 未加载正式权重，动作标签只适合做骨架链路演示，不适合作为正式识别结论。'
    }
    if (isLowConfidence.value) {
      return '当前结果置信度偏低，建议换更清晰的单人素材，或重新截取包含完整动作过程的片段。'
    }
    return ''
  })
  const topPredictions = computed(() => resolveTopPredictions(result.value)
    .slice(0, topNCount.value)
    .map((item) => ({
      ...item,
      confidenceText: formatConfidence(item.confidence),
      percentage: Math.round(normalizeConfidence(item.confidence) * 100)
    })))
  const metaCards = computed(() => {
    const payload = result.value || {}
    return [
      { label: '识别方式', value: formatMethodLabel(payload.method) },
      { label: '耗时', value: `${resolveMetaValue(payload.costMs || payload.cost_ms, '--')} ms` },
      {
        label: uploadMode.value === 'video' ? '总帧数' : '骨架帧数',
        value: uploadMode.value === 'video'
          ? resolveMetaValue(payload.totalFrames || payload.total_frames)
          : playbackFrames.value.length
      },
      {
        label: uploadMode.value === 'video' ? '视频时长' : 'NTU 类别',
        value: uploadMode.value === 'video'
          ? formatSeconds(payload.videoDuration || payload.video_duration)
          : resolveMetaValue(payload.ntuClassName || payload.ntu_class_name)
      }
    ]
  })
  const playbackLabel = computed(() => {
    const frame = currentPlaybackFrame.value
    if (!frame) return '等待识别结果'
    const frameIndex = Number(frame.frameIndex ?? frame.frame_index ?? 0) + 1
    return `第 ${frameIndex} 帧 / ${formatSeconds(frame.timestampSec ?? frame.timestamp_sec)}`
  })

  watch(uploadMode, handleClear)
  onBeforeUnmount(revokePreviewUrl)

  function handleFileChange(file) {
    const raw = file?.raw
    if (!raw) return

    const maxSizeMb = uploadMode.value === 'video' ? 100 : 10
    if (raw.size > maxSizeMb * 1024 * 1024) {
      modal?.msgError?.(`${uploadMode.value === 'video' ? '视频' : '图片'}不能超过 ${maxSizeMb}MB`)
      fileList.value = []
      selectedFile.value = null
      revokePreviewUrl()
      return
    }

    revokePreviewUrl()
    selectedFile.value = raw
    fileList.value = [file]
    previewUrl.value = URL.createObjectURL(raw)
    result.value = null
    playbackIndex.value = 0
  }

  function handleExceed() {
    modal?.msgWarning?.('每次只能上传一个文件')
  }

  function handleClear() {
    selectedFile.value = null
    fileList.value = []
    result.value = null
    playbackIndex.value = 0
    revokePreviewUrl()
  }

  async function handleAnalyze() {
    if (!selectedFile.value) return

    analyzing.value = true
    try {
      const isVideo = uploadMode.value === 'video'
      const formData = new FormData()
      formData.append(isVideo ? 'video' : 'image', selectedFile.value)

      const response = await (isVideo ? analyzeStgcnVideo(formData) : analyzeStgcn(formData))
      result.value = response.data || {}
      playbackIndex.value = 0
    } catch (error) {
      modal?.msgError?.(resolveAnalyzeErrorMessage(error, uploadMode.value))
    } finally {
      analyzing.value = false
    }
  }

  return {
    uploadMode,
    selectedFile,
    fileList,
    previewUrl,
    result,
    analyzing,
    topNCount,
    topNOptions,
    playbackIndex,
    playbackFrames,
    currentPlaybackFrame,
    canvasImageUrl,
    actionLabel,
    actionType,
    primaryConfidenceText,
    resultWarningTag,
    resultWarning,
    topPredictions,
    metaCards,
    playbackLabel,
    handleFileChange,
    handleExceed,
    handleClear,
    handleAnalyze
  }

  function revokePreviewUrl() {
    if (previewUrl.value) {
      URL.revokeObjectURL(previewUrl.value)
      previewUrl.value = ''
    }
  }
}

function resolveTopPredictions(payload) {
  const raw = payload?.top5Ntu || payload?.top5_ntu || []
  return raw.map((item, index) => (Array.isArray(item)
    ? { rank: index + 1, label: item[0] || `Top ${index + 1}`, confidence: normalizeConfidence(item[1]) }
    : {
        rank: index + 1,
        label: item?.label || item?.name || item?.actionLabel || item?.action_label || item?.ntuClassName || item?.ntu_class_name || `Top ${index + 1}`,
        confidence: normalizeConfidence(
          item?.confidence ??
          item?.score ??
          item?.probability ??
          item?.ntuConfidence ??
          item?.ntu_confidence
        )
      }))
}

function normalizeConfidence(value) {
  const numeric = Number(value || 0)
  if (!Number.isFinite(numeric) || numeric <= 0) return 0
  return numeric > 1 ? numeric / 100 : numeric
}

function formatConfidence(value) {
  return `${Math.round(normalizeConfidence(value) * 100)}%`
}

function formatSeconds(value) {
  const numeric = Number(value || 0)
  return `${numeric.toFixed(2)}s`
}

function formatMethodLabel(value) {
  if (!value) return '--'
  if (value === 'stgcn_random_init') {
    return '演示模型（未加载权重）'
  }
  if (value === 'stgcn_ntu_pretrained') {
    return '正式模型'
  }
  if (value === 'stgcn_mock') {
    return 'Mock 演示'
  }
  return value
}

function resolveMetaValue(value, fallback = '--') {
  return value === undefined || value === null || value === '' ? fallback : value
}

function resolveAnalyzeErrorMessage(error, uploadMode) {
  const message = error?.response?.data?.msg || error?.response?.data?.message || error?.message
  if (!message) {
    return `ST-GCN${uploadMode === 'video' ? '视频' : '单图'}识别失败`
  }
  return String(message)
}
