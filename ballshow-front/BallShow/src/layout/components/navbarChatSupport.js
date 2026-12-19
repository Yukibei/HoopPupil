function toTimestamp(value) {
  if (!value) return 0
  const normalized = String(value).trim().replace(' ', 'T')
  const timestamp = Date.parse(normalized)
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function resolveTargetId(contact) {
  if (!contact) return null
  const targetId = contact.contactId ?? contact.userId ?? null
  if (targetId === null || targetId === undefined || targetId === '') {
    return null
  }
  return String(targetId)
}

export function pickLatestUnreadContact(contacts) {
  if (!Array.isArray(contacts) || contacts.length === 0) {
    return null
  }

  return contacts
    .filter((contact) => Number(contact?.unreadCount) > 0)
    .sort((left, right) => {
      const rightTime = toTimestamp(right?.lastTime || right?.sendTime)
      const leftTime = toTimestamp(left?.lastTime || left?.sendTime)
      return rightTime - leftTime
    })[0] || null
}

export function buildChatRouteLocation(contact, nonce = Date.now()) {
  const targetId = resolveTargetId(contact)
  if (!targetId) {
    return {
      name: 'CommunityChat',
      query: {
        chatNonce: String(nonce)
      }
    }
  }

  return {
    name: 'CommunityChat',
    query: {
      userId: targetId,
      chatNonce: String(nonce),
      focus: 'latestUnread'
    }
  }
}

export function isIncomingUnreadChatMessage(message, currentUserId) {
  if (!message || message.type === 'read') {
    return false
  }

  const senderId = Number(message.senderId)
  const viewerId = Number(currentUserId)
  if (!Number.isFinite(senderId) || !Number.isFinite(viewerId)) {
    return false
  }
  if (senderId === viewerId) {
    return false
  }

  if (message.receiverId !== undefined && message.receiverId !== null && message.receiverId !== '') {
    return Number(message.receiverId) === viewerId
  }

  return true
}
