import { computed, ref } from 'vue'
import { matchPoseStar } from '../../../../api/ai/pose.js'
import { resolveErrorMessage } from '../../../../utils/format.js'
import { normalizePoseMatchResult, type NormalizedPoseMatchResult } from '../../../../utils/ai/pose.js'
import {
  createPosePreviewSessionId,
  mergePoseReportCache
} from '../../../../utils/ai/pose-report-cache.js'
import { buildPoseReportUrl } from '../report/pose-report.js'
import { buildPoseMatchPageModel } from './pose-match-directory.js'

const createEmptyMatch = (): NormalizedPoseMatchResult => normalizePoseMatchResult()

export const usePoseMatchPage = () => {
  const selectedImagePath = ref('')
  const matching = ref(false)
  const errorMessage = ref('')
  const matchTaskId = ref('')
  const matchResult = ref<NormalizedPoseMatchResult>(createEmptyMatch())
  const previewSessionId = ref('')

  const pageModel = computed(() => buildPoseMatchPageModel(matchResult.value))
  const hasResult = computed(() => pageModel.value.candidateCards.length > 0)
  const taskLine = computed(() =>
    matchTaskId.value ? `匹配任务 #${matchTaskId.value}` : '当前还没有提交姿态匹配任务'
  )

  const resetResult = () => {
    errorMessage.value = ''
    matchTaskId.value = ''
    matchResult.value = createEmptyMatch()
  }

  const chooseImage = () => {
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (result) => {
        selectedImagePath.value = result.tempFilePaths?.[0] || ''
        previewSessionId.value = createPosePreviewSessionId()
        resetResult()
      }
    })
  }

  const clearSession = () => {
    selectedImagePath.value = ''
    previewSessionId.value = ''
    resetResult()
  }

  const previewImage = (current: string, urls?: string[]) => {
    if (!current) {
      return
    }

    uni.previewImage({
      current,
      urls: urls?.length ? urls : [current]
    })
  }

  const previewSelectedImage = () => {
    previewImage(selectedImagePath.value)
  }

  const previewTemplate = (current: string) => {
    const imageUrls = Array.from(new Set(
      matchResult.value.topMatches
        .map((item) => item.templateImg.trim())
        .filter((item) => item.length > 0)
    ))

    if (!imageUrls.includes(current)) {
      return
    }

    previewImage(current, imageUrls)
  }

  const submitMatch = async () => {
    if (!selectedImagePath.value) {
      uni.showToast({ title: '请先上传动作截图', icon: 'none' })
      return
    }

    matching.value = true
    errorMessage.value = ''

    try {
      const response = await matchPoseStar(selectedImagePath.value)
      matchTaskId.value = String(response.data?.taskId ?? '')
      matchResult.value = normalizePoseMatchResult(response.data)
      mergePoseReportCache({
        mediaType: 'image',
        analysisTaskId: '',
        videoTaskId: '',
        matchTaskId: matchTaskId.value,
        previewUrl: selectedImagePath.value,
        posterUrl: '',
        videoDuration: 0,
        previewSessionId: previewSessionId.value,
        match: response.data
      })
    } catch (error) {
      resetResult()
      errorMessage.value = resolveErrorMessage(error, '姿态匹配失败')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      matching.value = false
    }
  }

  const openReportPage = () => {
    if (!matchTaskId.value) {
      uni.showToast({ title: '请先完成一次姿态匹配', icon: 'none' })
      return
    }

    uni.navigateTo({
      url: buildPoseReportUrl(undefined, matchTaskId.value)
    })
  }

  return {
    selectedImagePath,
    matching,
    errorMessage,
    matchTaskId,
    pageModel,
    hasResult,
    taskLine,
    chooseImage,
    clearSession,
    previewSelectedImage,
    previewTemplate,
    submitMatch,
    openReportPage
  }
}
