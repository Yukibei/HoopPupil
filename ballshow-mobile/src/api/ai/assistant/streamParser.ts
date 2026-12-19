import type { AssistantStreamEvent } from './types.js'

const MAX_PARSE_ISSUE_PREVIEW_LENGTH = 120

export interface AssistantStreamParseIssue {
  message: string
  preview: string
}

export interface AssistantStreamParseResult {
  events: AssistantStreamEvent[]
  rest: string
  issues: AssistantStreamParseIssue[]
}

export interface AssistantStreamFlushResult {
  events: AssistantStreamEvent[]
  issues: AssistantStreamParseIssue[]
}

const compactIssuePreview = (line: string) => {
  const preview = line.replace(/\s+/g, ' ').trim()
  return preview.length > MAX_PARSE_ISSUE_PREVIEW_LENGTH
    ? `${preview.slice(0, MAX_PARSE_ISSUE_PREVIEW_LENGTH)}...`
    : preview
}

const createParseIssue = (line: string, error: unknown): AssistantStreamParseIssue => ({
  message: error instanceof Error ? error.message : 'JSON 解析失败',
  preview: compactIssuePreview(line)
})

const parseAssistantStreamLine = (line: string) => {
  try {
    return {
      event: JSON.parse(line) as AssistantStreamEvent,
      issue: null
    }
  } catch (error) {
    return {
      event: null,
      issue: createParseIssue(line, error)
    }
  }
}

export const parseAssistantStreamBuffer = (buffer: string): AssistantStreamParseResult => {
  const lines = String(buffer || '').split('\n')
  const rest = lines.pop() || ''
  const events: AssistantStreamEvent[] = []
  const issues: AssistantStreamParseIssue[] = []

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) {
      continue
    }

    const parsed = parseAssistantStreamLine(trimmed)
    if (parsed.event) {
      events.push(parsed.event)
    } else if (parsed.issue) {
      issues.push(parsed.issue)
    }
  }

  return { events, rest, issues }
}

export const flushAssistantStreamBuffer = (buffer: string): AssistantStreamFlushResult => {
  const trimmed = String(buffer || '').trim()
  if (!trimmed) {
    return { events: [], issues: [] }
  }

  const parsed = parseAssistantStreamLine(trimmed)
  return {
    events: parsed.event ? [parsed.event] : [],
    issues: parsed.issue ? [parsed.issue] : []
  }
}
