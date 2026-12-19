const STORAGE_PREFIX = 'ballshow.ai-chat.agent-events'
const FALLBACK_STORE = new Map()
const AGENT_EVENT_TYPES = new Set(['plan', 'action', 'action_result', 'narration', 'followUp'])

function getStorage() {
  const storage = globalThis?.sessionStorage
  if (
    storage &&
    typeof storage.getItem === 'function' &&
    typeof storage.setItem === 'function' &&
    typeof storage.removeItem === 'function'
  ) {
    return storage
  }

  return {
    getItem(key) {
      return FALLBACK_STORE.has(key) ? FALLBACK_STORE.get(key) : null
    },
    setItem(key, value) {
      FALLBACK_STORE.set(key, String(value))
    },
    removeItem(key) {
      FALLBACK_STORE.delete(key)
    }
  }
}

function getStorageKey(sessionId) {
  const normalizedSessionId = String(sessionId || '').trim()
  return normalizedSessionId ? `${STORAGE_PREFIX}:${normalizedSessionId}` : ''
}

function normalizeAgentEventMessage(message) {
  return {
    id: String(message?.id || ''),
    role: message?.role || 'assistant',
    content: String(message?.content || ''),
    streamStatus: message?.streamStatus || 'done',
    errorMessage: String(message?.errorMessage || ''),
    messageType: message?.messageType || 'chat',
    actionId: String(message?.actionId || ''),
    actionKind: String(message?.actionKind || ''),
    actionStatus: String(message?.actionStatus || ''),
    followUpPrompts: Array.isArray(message?.followUpPrompts)
      ? message.followUpPrompts
        .map((item) => String(item || '').trim())
        .filter(Boolean)
      : []
  }
}

function readStoredMessages(sessionId) {
  const storageKey = getStorageKey(sessionId)
  if (!storageKey) return []

  const raw = getStorage().getItem(storageKey)
  if (!raw) return []

  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map(normalizeAgentEventMessage) : []
  } catch {
    getStorage().removeItem(storageKey)
    return []
  }
}

export function isAgentEventMessage(message) {
  return AGENT_EVENT_TYPES.has(message?.messageType)
}

export function loadAgentEventMessages(sessionId) {
  return readStoredMessages(sessionId)
    .filter(isAgentEventMessage)
    .filter((message) => message.messageType !== 'followUp' || message.followUpPrompts.length > 0)
}

export function appendAgentEventMessages(sessionId, ...messages) {
  const storageKey = getStorageKey(sessionId)
  if (!storageKey) return

  const storedById = new Map(
    loadAgentEventMessages(sessionId).map((message) => [message.id, message])
  )

  messages
    .filter(isAgentEventMessage)
    .map(normalizeAgentEventMessage)
    .forEach((message) => {
      if (!message.id) return
      storedById.set(message.id, message)
    })

  const storedMessages = [...storedById.values()].slice(-60)
  getStorage().setItem(storageKey, JSON.stringify(storedMessages))
}

export function clearAgentEventMessages(sessionId) {
  const storageKey = getStorageKey(sessionId)
  if (!storageKey) return
  getStorage().removeItem(storageKey)
}
