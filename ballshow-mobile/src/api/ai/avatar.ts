import { request, uploadFile, type ApiBasicResponse, type ApiPagedResponse, type ApiDataResponse } from '../http'

export interface AiAvatarTask {
  avatarId?: number | string
  userId?: number | string
  sourceImg?: string
  resultImg?: string
  style?: string
  status?: string
  provider?: string
  providerTaskId?: string
  costMs?: number
  errorMsg?: string
  createTime?: string
}

export interface AiAvatarListQuery {
  pageNum?: number
  pageSize?: number
}

export const generateAiAvatar = (filePath: string, style: string) =>
  uploadFile<ApiDataResponse<AiAvatarTask>>({
    url: '/ai/avatar/generate',
    filePath,
    name: 'image',
    formData: {
      style
    }
  })

export const getAiAvatarTask = (avatarId: string | number) =>
  request<ApiDataResponse<AiAvatarTask>>({
    url: `/ai/avatar/task/${avatarId}`,
    method: 'GET'
  })

export const listAiAvatarTasks = (query: AiAvatarListQuery) =>
  request<ApiPagedResponse<AiAvatarTask>, AiAvatarListQuery>({
    url: '/ai/avatar/list',
    method: 'GET',
    data: query
  })

export const applyAiAvatar = (avatarId: string | number) =>
  request<ApiBasicResponse>({
    url: `/ai/avatar/apply/${avatarId}`,
    method: 'POST'
  })
