import type { AssistantStreamHandlers } from './types.js'
import { emitAssistantEvents, warnAssistantStreamParseIssues } from './streamEventEmitter.js'
import { parseAssistantStreamBuffer } from './streamParser.js'

type UnauthorizedHandler = () => void

const inspectStreamResponse = async (response: Response, handleUnauthorized: UnauthorizedHandler) => {
  if (response.status === 401) {
    handleUnauthorized()
    throw new Error('登录状态已过期，请重新登录')
  }

  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    const payload = (await response.clone().json().catch(() => null)) as { code?: number; msg?: string } | null
    if (payload?.code === 401) {
      handleUnauthorized()
      throw new Error(payload.msg || '登录状态已过期，请重新登录')
    }
    if (typeof payload?.code === 'number' && payload.code !== 200) {
      throw new Error(payload.msg || 'AI 管家请求失败')
    }
  }

  if (!response.ok) {
    throw new Error(`AI 管家请求失败，状态码：${response.status}`)
  }
}

const consumeAssistantStream = async (
  response: Response,
  onEvent?: AssistantStreamHandlers['onEvent']
) => {
  const reader = response.body?.getReader()
  if (!reader) {
    const fallbackText = await response.text()
    if (!fallbackText.trim()) {
      throw new Error('AI 管家返回为空，请稍后重试')
    }

    await emitAssistantEvents(fallbackText, onEvent, { requireEvent: true })
    return
  }

  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let emittedCount = 0

  while (true) {
    const { value, done } = await reader.read()
    if (done) {
      break
    }

    buffer += decoder.decode(value, { stream: true })
    const parsed = parseAssistantStreamBuffer(buffer)
    buffer = parsed.rest
    warnAssistantStreamParseIssues(parsed.issues)

    for (const event of parsed.events) {
      await onEvent?.(event)
      emittedCount += 1
    }
  }

  emittedCount += await emitAssistantEvents(buffer, onEvent, {
    requireEvent: emittedCount === 0
  })
}

export const runFetchStream = async (
  url: string,
  body: string,
  headers: Record<string, string>,
  handlers: AssistantStreamHandlers,
  handleUnauthorized: UnauthorizedHandler
) => {
  const fetchImpl = globalThis.fetch?.bind(globalThis)
  if (!fetchImpl) {
    throw new Error('当前环境暂不支持 AI 流式对话')
  }

  const response = await fetchImpl(url, {
    method: 'POST',
    headers,
    body,
    signal: handlers.signal
  })

  await inspectStreamResponse(response, handleUnauthorized)
  await consumeAssistantStream(response, handlers.onEvent)
}
