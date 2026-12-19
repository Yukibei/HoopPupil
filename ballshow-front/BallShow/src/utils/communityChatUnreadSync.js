export const COMMUNITY_CHAT_UNREAD_SYNC_EVENT = 'community-chat-unread-sync'

function normalizeCount(value) {
  return Math.max(Number(value) || 0, 0)
}

export function resolveUnreadCountAfterSync(currentCount, detail = {}) {
  const exactCount = detail?.exactCount
  if (exactCount !== undefined && exactCount !== null && exactCount !== '') {
    return normalizeCount(exactCount)
  }

  const readDelta = normalizeCount(detail?.readDelta)
  if (readDelta <= 0) {
    return normalizeCount(currentCount)
  }

  return Math.max(normalizeCount(currentCount) - readDelta, 0)
}

export function emitChatUnreadSync(detail = {}) {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') {
    return false
  }

  window.dispatchEvent(new CustomEvent(COMMUNITY_CHAT_UNREAD_SYNC_EVENT, {
    detail: {
      ...detail,
      readDelta: normalizeCount(detail?.readDelta)
    }
  }))
  return true
}

export function subscribeChatUnreadSync(handler) {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function' || typeof handler !== 'function') {
    return () => {}
  }

  const listener = (event) => {
    handler(event?.detail || {})
  }

  window.addEventListener(COMMUNITY_CHAT_UNREAD_SYNC_EVENT, listener)
  return () => {
    window.removeEventListener(COMMUNITY_CHAT_UNREAD_SYNC_EVENT, listener)
  }
}
