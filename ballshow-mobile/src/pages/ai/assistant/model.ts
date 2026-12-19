import type { AssistantMessage, AssistantSession } from '../../../api/ai/assistant/index.js'

export interface AssistantViewMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createTime: string
  modelName: string
  streamStatus: string
  errorMessage: string
}

const padTime = (value: number) => String(value).padStart(2, '0')

export const formatAssistantSessionTime = (value?: string, now = new Date()) => {
  if (!value) {
    return ''
  }

  const date = new Date(String(value).replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diffDays = Math.floor((today.getTime() - target.getTime()) / 86400000)
  const time = `${padTime(date.getHours())}:${padTime(date.getMinutes())}`

  if (diffDays <= 0) return time
  if (diffDays === 1) return `昨天 ${time}`
  if (diffDays < 7) {
    return `${['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()]} ${time}`
  }
  return `${date.getMonth() + 1}/${date.getDate()} ${time}`
}

export const buildAssistantPreview = (content: string, maxLength = 40) => {
  const normalized = String(content || '').trim().replace(/\s+/g, ' ')
  if (!normalized) {
    return ''
  }
  if (normalized.length <= maxLength) {
    return normalized
  }
  return `${normalized.slice(0, maxLength)}...`
}

export const mapAssistantSession = (session?: AssistantSession | null): AssistantSession | null => {
  if (!session) {
    return null
  }

  return {
    sessionId: session.sessionId,
    assistantCode: session.assistantCode || 'lobster-ai',
    title: session.title || '新对话',
    lastMessagePreview: session.lastMessagePreview || '',
    lastMessageTime: session.lastMessageTime || session.updateTime || session.createTime || '',
    status: session.status || 'active',
    createTime: session.createTime || '',
    updateTime: session.updateTime || ''
  }
}

export const mapAssistantMessage = (message?: AssistantMessage | null): AssistantViewMessage => ({
  id: String(message?.messageId ?? `msg-${Date.now()}`),
  role: message?.role === 'user' ? 'user' : 'assistant',
  content: message?.content || '',
  createTime: message?.createTime || '',
  modelName: message?.modelName || '',
  streamStatus: message?.streamStatus || 'done',
  errorMessage: message?.errorMessage || ''
})

let localMessageSeed = 0

export const createLocalAssistantMessage = (
  role: AssistantViewMessage['role'],
  content = ''
): AssistantViewMessage => ({
  id: `${role}-${Date.now()}-${localMessageSeed++}`,
  role,
  content,
  createTime: '',
  modelName: '',
  streamStatus: role === 'assistant' ? 'streaming' : 'done',
  errorMessage: ''
})
