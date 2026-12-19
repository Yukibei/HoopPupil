import { buildPageUrl, getCurrentPageUrl } from '../../../utils/auth.js'
import { runtimeEnv } from '../../../utils/env.js'
import { normalizeRuntimeUrl } from '../../../utils/network/runtimeUrl.js'
import { notifySessionInvalidated } from '../../../utils/session.js'
import { clearCachedUserProfile, clearToken, getToken } from '../../../utils/storage.js'
import {
  LOBSTER_ASSISTANT_CODE,
  type AssistantChatRequest,
  type AssistantStreamHandlers
} from './types.js'
import { runFetchStream } from './streamFetch.js'
import { runUniChunkedStream } from './streamUniRequest.js'

const LOGIN_PAGE_PATH = '/pages/login/index'
let redirectingToLogin = false

const resolveAssistantUrl = (path: string) => normalizeRuntimeUrl(`${runtimeEnv.apiBaseUrl}${path}`)

const getLoginRedirectUrl = () => {
  const currentPageUrl = getCurrentPageUrl()
  return currentPageUrl.startsWith(LOGIN_PAGE_PATH)
    ? LOGIN_PAGE_PATH
    : buildPageUrl(LOGIN_PAGE_PATH, { redirect: currentPageUrl })
}

const handleUnauthorized = () => {
  notifySessionInvalidated()
  clearToken()
  clearCachedUserProfile()

  if (redirectingToLogin) {
    return
  }

  redirectingToLogin = true
  uni.reLaunch({
    url: getLoginRedirectUrl(),
    complete: () => {
      redirectingToLogin = false
    }
  })
}

export const streamAssistantChat = async (
  payload: AssistantChatRequest,
  handlers: AssistantStreamHandlers = {}
) => {
  const url = resolveAssistantUrl('/ai/assistant/chat/stream')
  const token = getToken()
  const body = JSON.stringify({
    sessionId: payload.sessionId,
    assistantCode: payload.assistantCode || LOBSTER_ASSISTANT_CODE,
    content: payload.content,
    agentContext: payload.agentContext
  })
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  }

  // #ifdef H5
  await runFetchStream(url, body, headers, handlers, handleUnauthorized)
  return
  // #endif

  // #ifndef H5
  await runUniChunkedStream(url, body, headers, handlers, handleUnauthorized)
  // #endif
}
