import { flushAssistantStreamBuffer, parseAssistantStreamBuffer } from './assistantSupport.js'

function createStreamError(message, status) {
  const error = new Error(message)
  if (status) {
    error.status = status
  }
  return error
}

function buildRequestInit(payload, token, signal) {
  return {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload),
    signal
  }
}

async function readJsonBody(response) {
  try {
    const text = await response.text()
    return text ? JSON.parse(text) : null
  } catch {
    return null
  }
}

async function inspectStreamResponse(response) {
  if (response.status === 401) {
    return { authExpired: true, message: '登录状态已过期，请重新登录' }
  }

  const contentType = response.headers?.get?.('content-type') || ''
  if (contentType.includes('application/json')) {
    const payload = await readJsonBody(response)
    if (payload?.code === 401) {
      return { authExpired: true, message: payload.msg || '登录状态已过期，请重新登录' }
    }
    if (payload?.code && payload.code !== 200) {
      throw createStreamError(payload.msg || 'AI 流式请求失败', response.status || payload.code)
    }
  }

  if (!response.ok) {
    throw createStreamError(`AI stream request failed: ${response.status}`, response.status)
  }
  if (!response.body) {
    throw createStreamError('AI stream response missing body', response.status)
  }

  return null
}

async function consumeStream(response, onEvent) {
  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) {
      break
    }
    buffer += decoder.decode(value, { stream: true })
    const parsed = parseAssistantStreamBuffer(buffer)
    buffer = parsed.rest
    for (const event of parsed.events) {
      await onEvent?.(event)
    }
  }

  for (const event of flushAssistantStreamBuffer(buffer)) {
    await onEvent?.(event)
  }
}

export function createAssistantStreamRequester({
  baseUrl,
  fetchImpl,
  getToken,
  refreshToken,
  onAuthExpired
}) {
  return async function requestAssistantStream(payload, handlers = {}) {
    const url = `${baseUrl}/ai/assistant/chat/stream`
    let token = getToken?.() || ''
    let response = await fetchImpl(url, buildRequestInit(payload, token, handlers.signal))
    let authFailure = await inspectStreamResponse(response)

    if (authFailure?.authExpired) {
      const nextToken = await refreshToken?.()
      if (!nextToken) {
        onAuthExpired?.()
        throw createStreamError(authFailure.message, 401)
      }
      token = nextToken
      response = await fetchImpl(url, buildRequestInit(payload, token, handlers.signal))
      authFailure = await inspectStreamResponse(response)
      if (authFailure?.authExpired) {
        onAuthExpired?.()
        throw createStreamError(authFailure.message, 401)
      }
    }

    await consumeStream(response, handlers.onEvent)
  }
}
