import { ref } from 'vue'
import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app'
import {
  getPoseTask,
  type EnhancedPoseAnalysis,
  type PoseMatchResult,
  type PoseVideoAnalysis
} from '../../../../api/ai/pose.js'
import {
  canReusePosePreviewUrl,
  getPoseReportCache,
  mergePoseReportCache,
  type PoseReportCachePayload
} from '../../../../utils/ai/pose-report-cache.js'
import { normalizeEnhancedPoseAnalysis } from '../../../../utils/ai/pose.js'
import { resolveErrorMessage } from '../../../../utils/format.js'
import { buildPoseReportModel, type PoseReportModel } from './pose-report.js'

interface PoseReportQuery {
  analysisTaskId?: string
  videoTaskId?: string
  matchTaskId?: string
}

interface ReportSeed {
  mediaType: 'image' | 'video' | ''
  analysisTaskId: string
  videoTaskId: string
  matchTaskId: string
  previewUrl: string
  posterUrl: string
  videoDuration: number
  previewSessionId: string
  analysis?: EnhancedPoseAnalysis
  videoAnalysis?: PoseVideoAnalysis
  match?: PoseMatchResult
}

const createEmptyReport = (): PoseReportModel => buildPoseReportModel()

const toTaskId = (value: unknown): string => {
  if (value === null || value === undefined) {
    return ''
  }

  return String(value).trim()
}

const hasTaskId = (value: unknown): boolean => toTaskId(value).length > 0
const hasReportData = (seed: ReportSeed): boolean => Boolean(seed.analysis || seed.videoAnalysis || seed.match)

const createSeedFromCache = (cache: PoseReportCachePayload): ReportSeed => ({
  mediaType: cache.mediaType,
  analysisTaskId: cache.analysisTaskId,
  videoTaskId: cache.videoTaskId,
  matchTaskId: cache.matchTaskId,
  previewUrl: canReusePosePreviewUrl(cache.previewUrl, cache.previewSessionId) ? cache.previewUrl : '',
  posterUrl: canReusePosePreviewUrl(cache.posterUrl, cache.previewSessionId) ? cache.posterUrl : '',
  videoDuration: cache.videoDuration,
  previewSessionId: cache.previewSessionId,
  analysis: cache.analysis,
  videoAnalysis: cache.videoAnalysis,
  match: cache.match
})

const createMatchedSeed = (
  analysisTaskId: string,
  videoTaskId: string,
  matchTaskId: string,
  cache: PoseReportCachePayload
): ReportSeed => {
  const reusesAnalysisPreview = Boolean(
    (analysisTaskId && analysisTaskId === cache.analysisTaskId) ||
    (videoTaskId && videoTaskId === cache.videoTaskId)
  )
  const reusesMatchPreview = Boolean(matchTaskId && matchTaskId === cache.matchTaskId)
  const canReusePreview = (reusesAnalysisPreview || reusesMatchPreview || (!analysisTaskId && !videoTaskId && !matchTaskId))
    && canReusePosePreviewUrl(cache.previewUrl, cache.previewSessionId)
  const canReusePoster = canReusePreview && canReusePosePreviewUrl(cache.posterUrl, cache.previewSessionId)

  return {
    mediaType: videoTaskId ? 'video' : analysisTaskId || matchTaskId ? 'image' : cache.mediaType,
    analysisTaskId,
    videoTaskId,
    matchTaskId,
    previewUrl: canReusePreview ? cache.previewUrl : '',
    posterUrl: canReusePoster ? cache.posterUrl : '',
    videoDuration: canReusePreview ? cache.videoDuration : 0,
    previewSessionId: canReusePreview ? cache.previewSessionId : '',
    analysis: analysisTaskId && analysisTaskId === cache.analysisTaskId ? cache.analysis : undefined,
    videoAnalysis: videoTaskId && videoTaskId === cache.videoTaskId ? cache.videoAnalysis : undefined,
    match: matchTaskId && matchTaskId === cache.matchTaskId ? cache.match : undefined
  }
}

const resolveSeed = (
  query: PoseReportQuery,
  cache: PoseReportCachePayload,
  currentAnalysisTaskId: string,
  currentVideoTaskId: string,
  currentMatchTaskId: string
): ReportSeed => {
  if (hasTaskId(query.analysisTaskId) || hasTaskId(query.videoTaskId) || hasTaskId(query.matchTaskId)) {
    return createMatchedSeed(
      toTaskId(query.analysisTaskId),
      toTaskId(query.videoTaskId),
      toTaskId(query.matchTaskId),
      cache
    )
  }

  if (currentAnalysisTaskId || currentVideoTaskId || currentMatchTaskId) {
    return createMatchedSeed(currentAnalysisTaskId, currentVideoTaskId, currentMatchTaskId, cache)
  }

  return createSeedFromCache(cache)
}

export const usePoseReportPage = () => {
  const loading = ref(false)
  const emptyState = ref(false)
  const errorMessage = ref('')
  const statusMessage = ref('')
  const analysisTaskId = ref('')
  const videoTaskId = ref('')
  const matchTaskId = ref('')
  const report = ref<PoseReportModel>(createEmptyReport())
  const analysisPanel = ref(normalizeEnhancedPoseAnalysis())

  const applyReport = (seed: ReportSeed) => {
    analysisTaskId.value = seed.analysisTaskId
    videoTaskId.value = seed.videoTaskId
    matchTaskId.value = seed.matchTaskId
    analysisPanel.value = normalizeEnhancedPoseAnalysis(seed.mediaType === 'video' ? seed.videoAnalysis : seed.analysis)
    report.value = buildPoseReportModel(seed)
  }

  const resetReport = () => {
    analysisTaskId.value = ''
    videoTaskId.value = ''
    matchTaskId.value = ''
    analysisPanel.value = normalizeEnhancedPoseAnalysis()
    report.value = createEmptyReport()
  }

  const loadReport = async (query: PoseReportQuery = {}) => {
    const cache = getPoseReportCache()
    const seed = resolveSeed(query, cache, analysisTaskId.value, videoTaskId.value, matchTaskId.value)
    const hasSeedData = hasReportData(seed)

    emptyState.value = false
    errorMessage.value = ''
    statusMessage.value = ''

    if (!seed.analysisTaskId && !seed.videoTaskId && !seed.matchTaskId && !hasSeedData) {
      resetReport()
      emptyState.value = true
      uni.stopPullDownRefresh()
      return
    }

    if (hasSeedData) {
      applyReport(seed)
      const isMatchOnlySeed = !seed.analysisTaskId && !seed.videoTaskId && Boolean(seed.matchTaskId || seed.match)
      statusMessage.value = seed.analysisTaskId || seed.videoTaskId || seed.matchTaskId
        ? (isMatchOnlySeed ? '正在同步最新匹配简报...' : '正在同步最新姿态报告...')
        : (isMatchOnlySeed ? '已恢复最近一次本地匹配简报' : '已恢复最近一次本地姿态报告')
    } else {
      resetReport()
    }

    const shouldSyncRemote = Boolean(seed.analysisTaskId || seed.videoTaskId || seed.matchTaskId)
    loading.value = !hasSeedData

    if (!shouldSyncRemote && hasSeedData) {
      loading.value = false
      uni.stopPullDownRefresh()
      return
    }

    let nextAnalysis = seed.analysis
    let nextVideoAnalysis = seed.videoAnalysis
    let nextMatch = seed.match
    let syncError: unknown = null

    if (seed.analysisTaskId) {
      try {
        const response = await getPoseTask<EnhancedPoseAnalysis>(seed.analysisTaskId)
        nextAnalysis = response.data
      } catch (error) {
        syncError = error
      }
    }

    if (seed.videoTaskId) {
      try {
        const response = await getPoseTask<PoseVideoAnalysis>(seed.videoTaskId)
        nextVideoAnalysis = response.data
      } catch (error) {
        syncError = syncError ?? error
      }
    }

    if (seed.matchTaskId) {
      try {
        const response = await getPoseTask<PoseMatchResult>(seed.matchTaskId)
        nextMatch = response.data
      } catch (error) {
        syncError = syncError ?? error
      }
    }

    const nextSeed: ReportSeed = {
      ...seed,
      analysis: nextAnalysis,
      videoAnalysis: nextVideoAnalysis,
      match: nextMatch
    }

    if (hasReportData(nextSeed)) {
      applyReport(nextSeed)
      mergePoseReportCache(nextSeed)
      const isMatchOnlyNext = !nextSeed.analysisTaskId && !nextSeed.videoTaskId && Boolean(nextSeed.matchTaskId || nextSeed.match)
      statusMessage.value = syncError
        ? '部分数据同步失败，当前展示最近一次可用结果'
        : (isMatchOnlyNext ? '已同步最新匹配简报' : '已同步最新姿态报告')
      loading.value = false
      uni.stopPullDownRefresh()
      return
    }

    resetReport()
    loading.value = false

    if (hasSeedData) {
      applyReport(seed)
      const isMatchOnlySeed = !seed.analysisTaskId && !seed.videoTaskId && Boolean(seed.matchTaskId || seed.match)
      statusMessage.value = isMatchOnlySeed ? '网络同步失败，当前展示最近一次本地匹配简报' : '网络同步失败，当前展示最近一次本地结果'
      uni.stopPullDownRefresh()
      return
    }

    errorMessage.value = resolveErrorMessage(syncError, '姿态报告加载失败')
    uni.stopPullDownRefresh()
  }

  const copyShareLink = () => {
    if (!analysisTaskId.value && !videoTaskId.value && !matchTaskId.value) {
      uni.showToast({ title: '当前报告暂不支持分享', icon: 'none' })
      return
    }

    uni.setClipboardData({
      data: report.value.shareLine,
      success: () => {
        uni.showToast({ title: '报告链接已复制', icon: 'none' })
      }
    })
  }

  onLoad((query) => {
    void loadReport(query as PoseReportQuery)
  })

  onPullDownRefresh(() => {
    void loadReport()
  })

  return {
    loading,
    emptyState,
    errorMessage,
    statusMessage,
    report,
    analysisPanel,
    loadReport,
    copyShareLink
  }
}
