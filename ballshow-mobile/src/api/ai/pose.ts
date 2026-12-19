import { uploadFile, type ApiDataResponse } from '../http.js'
import { request } from '../http.js'

export interface PoseKeypoint {
  name?: string
  x?: number
  y?: number
  confidence?: number
}

export interface PoseStageAnalysis {
  stageName?: string
  stageIndex?: number
  userScore?: number
  standardScore?: number
  deviation?: string
  suggestion?: string
}

export interface PoseSafetyDiagnosis {
  jointName?: string
  currentAngle?: number
  safeRangeMin?: number
  safeRangeMax?: number
  riskLevel?: string
  injuryType?: string
  suggestion?: string
}

export interface PoseTaskPayload {
  taskId?: number | string
  status?: number | string
  taskType?: string
  matchResult?: unknown
  stageAnalysisJson?: unknown
  safetyDiagnosisJson?: unknown
  errorMsg?: string
  msg?: string
  message?: string
}

export interface EnhancedPoseAnalysis extends PoseTaskPayload {
  actionType?: string
  actionLabel?: string
  actionScore?: number
  techScore?: number
  safetyScore?: number
  finalScore?: number
  keypoints?: PoseKeypoint[]
  actionSteps?: string[]
  stageAnalyses?: PoseStageAnalysis[]
  safetyDiagnoses?: PoseSafetyDiagnosis[]
  llmAdvice?: string
  llmModel?: string
  costMs?: number
}

export interface PoseVideoFrame {
  frameIndex?: number
  timestampSec?: number
  imageUrl?: string
  keypoints?: PoseKeypoint[]
}

export interface PoseVideoAnalysis extends PoseTaskPayload {
  actionType?: string
  actionLabel?: string
  actionScore?: number
  techScore?: number
  safetyScore?: number
  finalScore?: number
  actionSteps?: string[]
  stageAnalyses?: PoseStageAnalysis[]
  safetyDiagnoses?: PoseSafetyDiagnosis[]
  llmAdvice?: string
  llmModel?: string
  costMs?: number
  videoDuration?: number
  totalFrames?: number
  sourceFileName?: string
  keyFrames?: PoseVideoFrame[]
  postureMetrics?: Record<string, unknown> | null
  shootingCorrection?: Record<string, unknown> | null
}

export interface PoseMatchItem {
  rank?: number
  starName?: string
  similarity?: number
  templateImg?: string
  playerId?: string
  playerName?: string
  teamAbbr?: string
  avatarUrl?: string
}

export interface PoseMatchResult {
  taskId?: number | string
  actionType?: string
  topMatches?: PoseMatchItem[]
  userKeypoints?: PoseKeypoint[]
  costMs?: number
}

export const getPoseTask = <TTask = EnhancedPoseAnalysis | PoseMatchResult>(taskId: number | string) =>
  request<ApiDataResponse<TTask>>({
    url: `/pose/task/${taskId}`,
    method: 'GET'
  })

export const analyzeEnhancedPose = (filePath: string) =>
  uploadFile<ApiDataResponse<EnhancedPoseAnalysis>>({
    url: '/pose/analyze/enhanced',
    filePath,
    name: 'image'
  })

export const analyzePoseVideo = (filePath: string) =>
  uploadFile<ApiDataResponse<PoseVideoAnalysis>>({
    url: '/pose/analyze/video',
    filePath,
    name: 'video'
  })

export const matchPoseStar = (filePath: string) =>
  uploadFile<ApiDataResponse<PoseMatchResult>>({
    url: '/pose/match',
    filePath,
    name: 'image'
  })
