import type { AssistantStreamHandlers } from './types.js'
import {
  flushAssistantStreamBuffer,
  parseAssistantStreamBuffer,
  type AssistantStreamParseIssue
} from './streamParser.js'

interface AssistantStreamIssueReportOptions {
  debugEnabled?: boolean
}

const isAssistantStreamDebugEnabled = () =>
  Boolean((import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV)

const emitAssistantStreamParseIssues = (issues: AssistantStreamParseIssue[]) => {
  if (typeof uni === 'undefined' || typeof uni.$emit !== 'function') {
    return
  }

  uni.$emit('lobster-stream:bad-chunk', {
    issues,
    timestamp: Date.now()
  })
}

const warnAssistantStreamParseIssues = (
  issues: AssistantStreamParseIssue[],
  options: AssistantStreamIssueReportOptions = {}
) => {
  if (!issues.length) {
    return
  }

  if (!(options.debugEnabled ?? isAssistantStreamDebugEnabled())) {
    return
  }

  console.warn('[assistant-stream] 跳过无法解析的流式事件', issues)
  emitAssistantStreamParseIssues(issues)
}

export const emitAssistantEvents = async (
  rawText: string,
  onEvent?: AssistantStreamHandlers['onEvent'],
  options: { requireEvent?: boolean } = {}
) => {
  const parsed = parseAssistantStreamBuffer(rawText)
  warnAssistantStreamParseIssues(parsed.issues)
  let emittedCount = 0

  for (const event of parsed.events) {
    await onEvent?.(event)
    emittedCount += 1
  }

  const flushed = flushAssistantStreamBuffer(parsed.rest)
  warnAssistantStreamParseIssues(flushed.issues)
  for (const event of flushed.events) {
    await onEvent?.(event)
    emittedCount += 1
  }

  if (options.requireEvent && emittedCount === 0 && String(rawText || '').trim()) {
    throw new Error('AI 管家响应格式异常，请稍后重试')
  }

  return emittedCount
}

export { warnAssistantStreamParseIssues }
