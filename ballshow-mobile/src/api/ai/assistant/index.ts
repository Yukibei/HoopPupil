import { request, type ApiDataResponse } from '../../http.js'
import { streamAssistantChat } from './stream.js'
import type { AssistantMessage, AssistantSession } from './types.js'

export * from './types.js'
export { streamAssistantChat }

export const getLatestAssistantSession = () =>
  request<ApiDataResponse<AssistantSession | null>>({
    url: '/ai/assistant/session/latest',
    method: 'GET'
  })

export const createAssistantSession = () =>
  request<ApiDataResponse<AssistantSession>>({
    url: '/ai/assistant/session',
    method: 'POST'
  })

export const listAssistantMessages = (sessionId: number | string) =>
  request<ApiDataResponse<AssistantMessage[]>>({
    url: `/ai/assistant/session/${sessionId}/messages`,
    method: 'GET'
  })

export const listAssistantSessions = () =>
  request<ApiDataResponse<AssistantSession[]>>({
    url: '/ai/assistant/history',
    method: 'GET'
  })

export const deleteAssistantSession = (sessionId: number | string) =>
  request<ApiDataResponse<null>>({
    url: `/ai/assistant/session/${sessionId}`,
    method: 'DELETE'
  })
