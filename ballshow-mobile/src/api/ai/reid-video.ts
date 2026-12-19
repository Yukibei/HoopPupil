import { request, uploadFile, type ApiBasicResponse, type ApiDataResponse, type ApiPagedResponse } from '../http.js'

export interface ReidVideoTask {
  taskId?: number | string
  userId?: number | string
  videoUrl?: string
  videoName?: string
  durationSec?: number
  frameInterval?: number
  totalFrames?: number
  processedFrames?: number
  status?: string
  errorMsg?: string
  progress?: number
  createTime?: string
  updateTime?: string
}

export interface ReidVideoFrameResult {
  resultId?: number | string
  taskId?: number | string
  frameIndex?: number
  timestampSec?: number | string
  playerId?: number | string | null
  playerName?: string
  imgId?: string
  score?: number | string
  frameImgUrl?: string
  createTime?: string
}

export interface ReidVideoTimelineSegment {
  playerId?: number | string | null
  playerName?: string
  imgId?: string
  startSec?: number | string
  endSec?: number | string
  frameCount?: number
  avgScore?: number | string
}

export interface ReidVideoTimelinePayload {
  segments?: ReidVideoTimelineSegment[]
  allResults?: ReidVideoFrameResult[]
}

export type ReidVideoTaskSubmission = ReidVideoTask | number | string

export interface ReidVideoHistoryQuery {
  pageNum?: number
  pageSize?: number
  status?: string
  videoName?: string
}

export const submitReidVideoQuery = (filePath: string, frameInterval: number) =>
  uploadFile<ApiDataResponse<ReidVideoTaskSubmission>>({
    url: '/reid/video/submit',
    filePath,
    name: 'file',
    formData: {
      frameInterval: String(frameInterval)
    }
  })

export const getReidVideoTask = (taskId: number | string) =>
  request<ApiDataResponse<ReidVideoTask>>({
    url: `/reid/video/task/${taskId}`,
    method: 'GET'
  })

export const getReidVideoTimeline = (taskId: number | string) =>
  request<ApiDataResponse<ReidVideoTimelinePayload>>({
    url: `/reid/video/task/${taskId}/timeline`,
    method: 'GET'
  })

export const listReidVideoHistory = (query: ReidVideoHistoryQuery) =>
  request<ApiPagedResponse<ReidVideoTask>, ReidVideoHistoryQuery>({
    url: '/reid/video/history',
    method: 'GET',
    data: query
  })

export const deleteReidVideoTask = (taskIds: string) =>
  request<ApiBasicResponse>({
    url: `/reid/video/task/${taskIds}`,
    method: 'DELETE'
  })
