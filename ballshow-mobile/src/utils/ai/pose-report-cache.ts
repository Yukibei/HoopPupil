import type { EnhancedPoseAnalysis, PoseMatchResult, PoseVideoAnalysis } from '../../api/ai/pose.js'

const POSE_REPORT_CACHE_KEY = 'BallShow-Mobile-Pose-Report-Cache'
const activePosePreviewSessionIds = new Set<string>()

export interface PoseReportCachePayload {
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
  updatedAt: number
}

const createEmptyCache = (): PoseReportCachePayload => ({
  mediaType: '',
  analysisTaskId: '',
  videoTaskId: '',
  matchTaskId: '',
  previewUrl: '',
  posterUrl: '',
  videoDuration: 0,
  previewSessionId: '',
  analysis: undefined,
  videoAnalysis: undefined,
  match: undefined,
  updatedAt: 0
})

export const createPosePreviewSessionId = () => {
  const sessionId = `pose-preview-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  activePosePreviewSessionIds.add(sessionId)
  return sessionId
}

export const isEphemeralPreviewUrl = (url?: string) => typeof url === 'string' && url.startsWith('blob:')

export const canReusePosePreviewUrl = (url?: string, previewSessionId?: string) => {
  if (!isEphemeralPreviewUrl(url)) {
    return Boolean(url)
  }

  return typeof previewSessionId === 'string' && activePosePreviewSessionIds.has(previewSessionId)
}

export const getPoseReportCache = (): PoseReportCachePayload => {
  const payload = uni.getStorageSync(POSE_REPORT_CACHE_KEY) as Partial<PoseReportCachePayload> | undefined

  return {
    mediaType: payload?.mediaType === 'image' || payload?.mediaType === 'video' ? payload.mediaType : '',
    analysisTaskId: typeof payload?.analysisTaskId === 'string' ? payload.analysisTaskId : '',
    videoTaskId: typeof payload?.videoTaskId === 'string' ? payload.videoTaskId : '',
    matchTaskId: typeof payload?.matchTaskId === 'string' ? payload.matchTaskId : '',
    previewUrl: typeof payload?.previewUrl === 'string' ? payload.previewUrl : '',
    posterUrl: typeof payload?.posterUrl === 'string' ? payload.posterUrl : '',
    videoDuration: Number(payload?.videoDuration || 0),
    previewSessionId: typeof payload?.previewSessionId === 'string' ? payload.previewSessionId : '',
    analysis: payload?.analysis,
    videoAnalysis: payload?.videoAnalysis,
    match: payload?.match,
    updatedAt: Number(payload?.updatedAt || 0)
  }
}

export const mergePoseReportCache = (patch: Partial<PoseReportCachePayload>) => {
  const current = getPoseReportCache()

  uni.setStorageSync(POSE_REPORT_CACHE_KEY, {
    ...current,
    ...patch,
    updatedAt: Date.now()
  } satisfies PoseReportCachePayload)
}
