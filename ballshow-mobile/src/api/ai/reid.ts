import { request, uploadFile, type ApiBasicResponse, type ApiDataResponse, type ApiPagedResponse } from '../http.js'

export interface ReidMatchItem {
  imgId?: string
  img_id?: string
  score?: number
  similarity?: number
  imgUrl?: string
  img_url?: string
  imageUrl?: string
  image_url?: string
  filename?: string
  playerId?: number | string
  playerName?: string
}

export interface ReidFeedbackSubmission {
  taskId: number | string
  resultIndex: number
  imgId?: string
  originalScore?: number | string
  isCorrect: '0' | '1'
  correctPlayerId?: number | string
}

export interface ReidFeedbackRecord {
  feedbackId?: number | string
  taskId?: number | string
  resultIndex?: number
  imgId?: string
  imgUrl?: string
  originalScore?: number | string
  isCorrect?: string
  correctPlayerId?: number | string
  feedbackUserId?: number | string
  createTime?: string
}

export interface ReidFeedbackStats {
  totalFeedback?: number | string
  correctCount?: number | string
  incorrectCount?: number | string
  accuracyRate?: number | string
  recentAccuracy?: number | string
}

export interface ReidResultPayload {
  results?: ReidMatchItem[]
  costMs?: number
  cost_ms?: number
  mock?: boolean
}

export interface ReidTask {
  taskId?: number | string
  matchId?: number | string
  queryImgUrl?: string
  topK?: number
  status?: string
  resultJson?: string
  matchedPlayerId?: number | string
  costMs?: number
  errorMsg?: string
  createTime?: string
}

export type ReidQuerySubmission = ReidTask | number | string

export interface ReidHistoryQuery {
  pageNum?: number
  pageSize?: number
}

export interface ReidFeedbackQuery extends ReidHistoryQuery {
  taskId?: number | string
  isCorrect?: string
}

export const submitReidQuery = (filePath: string, topK: number, matchId?: number | string) =>
  uploadFile<ApiDataResponse<ReidQuerySubmission>>({
    url: '/reid/query',
    filePath,
    name: 'file',
    formData: {
      topK: String(topK),
      ...(matchId ? { matchId: String(matchId) } : {})
    }
  })

export const getReidTask = (taskId: number | string) =>
  request<ApiDataResponse<ReidTask>>({
    url: `/reid/task/${taskId}`,
    method: 'GET'
  })

export const listReidHistory = (query: ReidHistoryQuery) =>
  request<ApiPagedResponse<ReidTask>, ReidHistoryQuery>({
    url: '/reid/history',
    method: 'GET',
    data: query
  })

export const deleteReidTask = (taskIds: string) =>
  request<ApiBasicResponse>({
    url: `/reid/task/${taskIds}`,
    method: 'DELETE'
  })

export const submitReidFeedback = (payload: ReidFeedbackSubmission) =>
  request<ApiBasicResponse, ReidFeedbackSubmission>({
    url: '/reid/feedback',
    method: 'POST',
    data: payload
  })

export const listReidFeedback = (query: ReidFeedbackQuery) =>
  request<ApiPagedResponse<ReidFeedbackRecord>, ReidFeedbackQuery>({
    url: '/reid/feedback/list',
    method: 'GET',
    data: query
  })

export const getReidFeedbackStats = () =>
  request<ApiDataResponse<ReidFeedbackStats>>({
    url: '/reid/feedback/stats',
    method: 'GET'
  })
