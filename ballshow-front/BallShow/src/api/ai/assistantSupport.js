function pad(value) {
  return String(value).padStart(2, '0')
}

export function parseAssistantStreamBuffer(buffer) {
  const lines = String(buffer || '').split('\n')
  const rest = lines.pop() || ''
  const events = []

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue
    try {
      events.push(JSON.parse(trimmed))
    } catch {
      // 丢弃坏块，避免单个脏分片阻塞整条流
    }
  }

  return { events, rest }
}

export function flushAssistantStreamBuffer(buffer) {
  const trimmed = String(buffer || '').trim()
  if (!trimmed) {
    return []
  }
  try {
    return [JSON.parse(trimmed)]
  } catch {
    return []
  }
}

export function formatAssistantSessionTime(value, now = new Date()) {
  if (!value) return ''
  const date = new Date(String(value).replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return ''

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diffDays = Math.floor((today - target) / 86400000)
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`

  if (diffDays <= 0) return time
  if (diffDays === 1) return `昨天 ${time}`
  if (diffDays < 7) {
    return `${['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()]} ${time}`
  }
  return `${date.getMonth() + 1}/${date.getDate()} ${time}`
}

export function buildAssistantPreview(content, maxLength = 40) {
  const normalized = String(content || '').trim().replace(/\s+/g, ' ')
  if (!normalized) return ''
  if (normalized.length <= maxLength) return normalized
  return `${normalized.slice(0, maxLength)}...`
}

function parseToolTraces(value) {
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value
    return Array.isArray(parsed) ? parsed.filter(trace => trace?.callId && trace?.name) : []
  } catch { return [] }
}

export function mapAssistantMessage(message) {
  return {
    id: message?.messageId ?? `msg-${Date.now()}`,
    serverMessageId: message?.messageId ?? null,
    role: message?.role || 'assistant',
    content: message?.content || '',
    createTime: message?.createTime || '',
    modelName: message?.modelName || '',
    streamStatus: message?.streamStatus || 'done',
    errorMessage: message?.errorMessage || '',
    messageType: message?.messageType || 'chat',
    attachments: Array.isArray(message?.attachments) ? message.attachments : [],
    toolTraces: parseToolTraces(message?.toolTraceJson)
  }
}
