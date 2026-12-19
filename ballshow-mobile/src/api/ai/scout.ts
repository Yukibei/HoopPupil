import { request, uploadFile, type ApiBasicResponse, type ApiDataResponse, type ApiPagedResponse } from '../http.js'

export interface ScoutStarMatch {
  rank?: number
  starId?: number | string
  starName?: string
  starNameZh?: string
  position?: string
  team?: string
  overallSimilarity?: number | string
  avatarUrl?: string
}

export interface ScoutReport {
  reportId?: number | string
  taskId?: number | string
  imageUrl?: string
  bodyScore?: number | string
  techScore?: number | string
  styleScore?: number | string
  courtScore?: number | string
  finalScore?: number | string
  estHeightCm?: number | string
  estWingspanCm?: number | string
  bodyType?: string
  topStarsJson?: string
  styleTags?: string
  abilityTags?: string
  llmEvaluation?: string
  llmModel?: string
  reportUrl?: string
  costMs?: number
  errorMsg?: string
  status?: string
  createTime?: string
}

export type ScoutMatchSubmission = ScoutReport | number | string

export interface ScoutHistoryQuery {
  pageNum?: number
  pageSize?: number
}

export const submitScoutMatch = (filePath: string) =>
  uploadFile<ApiDataResponse<ScoutMatchSubmission>>({
    url: '/scout/match',
    filePath,
    name: 'image'
  })

export const getScoutReport = (reportId: number | string) =>
  request<ApiDataResponse<ScoutReport>>({
    url: `/scout/report/${reportId}`,
    method: 'GET'
  })

export const listScoutReports = (query: ScoutHistoryQuery) =>
  request<ApiPagedResponse<ScoutReport>, ScoutHistoryQuery>({
    url: '/scout/reports',
    method: 'GET',
    data: query
  })

export const deleteScoutReports = (reportIds: string) =>
  request<ApiBasicResponse>({
    url: `/scout/report/${reportIds}`,
    method: 'DELETE'
  })
