export const LOBSTER_ASSISTANT_CODE = 'lobster-ai'

export function isPersistedAssistantSessionId(sessionId) {
  if (typeof sessionId === 'number') {
    return Number.isSafeInteger(sessionId) && sessionId > 0
  }

  if (typeof sessionId !== 'string' || !/^[1-9]\d*$/.test(sessionId)) {
    return false
  }

  const numericSessionId = Number(sessionId)
  return Number.isSafeInteger(numericSessionId) && numericSessionId > 0
}

function buildLocalMessageId(role) {
  return `${role}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`
}

function buildPreview(content, maxLength = 40) {
  const normalized = String(content || '').trim().replace(/\s+/g, ' ')
  if (!normalized) return ''
  if (normalized.length <= maxLength) return normalized
  return `${normalized.slice(0, maxLength)}...`
}

export function createLocalAssistantMessage(role, content = '', extra = {}) {
  return {
    id: buildLocalMessageId(role),
    role,
    content,
    createTime: new Date().toISOString(),
    modelName: '',
    streamStatus: role === 'assistant' ? 'streaming' : 'done',
    errorMessage: '',
    messageType: 'chat',
    ...extra
  }
}

export function createLocalAssistantEventMessage(messageType, content = '', extra = {}) {
  return {
    id: buildLocalMessageId(messageType),
    role: 'assistant',
    content,
    createTime: new Date().toISOString(),
    modelName: '',
    streamStatus: 'done',
    errorMessage: '',
    messageType,
    ...extra
  }
}

export function mapAssistantSession(session) {
  if (!session) return null
  return {
    sessionId: session.sessionId,
    assistantCode: session.assistantCode || LOBSTER_ASSISTANT_CODE,
    title: session.title || '新对话',
    lastMessagePreview: session.lastMessagePreview || '',
    lastMessageTime: session.lastMessageTime || session.updateTime || session.createTime || '',
    status: session.status || 'active'
  }
}

export function applyAssistantDoneEvent(session, event, content) {
  if (!session) return null
  return {
    ...session,
    title: event?.sessionTitle || session.title || '新对话',
    lastMessagePreview: event?.preview || buildPreview(content),
    lastMessageTime: new Date().toISOString()
  }
}
