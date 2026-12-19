import request, { clearAuthSession, promptRelogin, refreshAccessToken } from '@/utils/request'
import { getToken } from '@/utils/auth'
import { baseUrl } from '@/utils/common.ts'
import { createAssistantStreamRequester } from './assistantStreamRequest'

export function getLatestAssistantSession() {
  return request({ url: '/ai/assistant/session/latest', method: 'get' })
}

export function createAssistantSession() {
  return request({ url: '/ai/assistant/session', method: 'post' })
}

export function getAssistantMessages(sessionId) {
  return request({ url: `/ai/assistant/session/${sessionId}/messages`, method: 'get' })
}

export function getAssistantHistory() {
  return request({ url: '/ai/assistant/history', method: 'get' })
}

export function decideAssistantConfirmation(confirmationId, decision) {
  return request({
    url: `/ai/assistant/confirmations/${encodeURIComponent(confirmationId)}/decision`,
    method: 'post',
    data: { decision }
  })
}

export function cancelAssistantConfirmation(confirmationId) {
  return request({
    url: `/ai/assistant/confirmations/${encodeURIComponent(confirmationId)}/cancel`,
    method: 'post'
  })
}

export function getAssistantConfirmationStatus(confirmationId) {
  return request({
    url: `/ai/assistant/confirmations/${encodeURIComponent(confirmationId)}/status`,
    method: 'get'
  })
}

export function deleteAssistantSession(sessionId) {
  return request({ url: `/ai/assistant/session/${sessionId}`, method: 'delete' })
}

const requestAssistantStream = createAssistantStreamRequester({
  baseUrl,
  fetchImpl: (...args) => fetch(...args),
  getToken,
  refreshToken: refreshAccessToken,
  onAuthExpired() {
    clearAuthSession()
    promptRelogin()
  }
})

export async function streamAssistantChat(payload, handlers = {}) {
  await requestAssistantStream(payload, handlers)
}
