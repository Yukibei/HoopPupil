import { request, type ApiBasicResponse, type ApiDataResponse, type ApiPagedResponse } from '../http.js'

export type AiVideoType = 'highlight' | 'star_compare' | 'custom'

export interface AiVideoTask {
  videoId?: number | string
  userId?: number | string
  playerId?: number | string
  videoType?: AiVideoType | string
  title?: string
  sourceImgIds?: string
  sourceMatchId?: number | string
  starPlayerName?: string
  nbaStarId?: number | string
  prompt?: string
  inputType?: string
  inputUrl?: string
  aspectRatio?: string
  aiModel?: string
  aiProvider?: string
  providerTaskId?: string
  callbackUrl?: string
  style?: string
  duration?: number
  status?: string
  videoUrl?: string
  thumbnailUrl?: string
  coverUrl?: string
  costSeconds?: number
  errorMsg?: string
  viewCount?: number
  likeCount?: number
  shareCount?: number
  createTime?: string
}

export interface AiVideoCreatePayload {
  playerId: number
  videoType: Extract<AiVideoType, 'highlight' | 'custom'>
  title: string
  duration: number
  style?: string
  prompt?: string
  sourceMatchId?: number
}

export type AiVideoCreateSubmission = AiVideoTask | number | string

export interface AiVideoListQuery {
  pageNum?: number
  pageSize?: number
  status?: string
  videoType?: string
}

export const createAiVideoTask = (data: AiVideoCreatePayload) =>
  request<ApiDataResponse<AiVideoCreateSubmission>, AiVideoCreatePayload>({
    url: '/basketball/ai-video/create',
    method: 'POST',
    data
  })

export const getAiVideoStatus = (videoId: number | string) =>
  request<ApiDataResponse<AiVideoTask>>({
    url: `/basketball/ai-video/status/${videoId}`,
    method: 'GET'
  })

export const listAiVideoTasks = (query: AiVideoListQuery) =>
  request<ApiPagedResponse<AiVideoTask>, AiVideoListQuery>({
    url: '/basketball/ai-video/list',
    method: 'GET',
    data: query
  })

export const deleteAiVideoTasks = (videoIds: string) =>
  request<ApiBasicResponse>({
    url: `/basketball/ai-video/${videoIds}`,
    method: 'DELETE'
  })
