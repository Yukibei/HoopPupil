function normalizeId(value) {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const numeric = Number(value)
  return Number.isNaN(numeric) ? String(value) : numeric
}

export function buildDraftContact({ userId, nickName = '', avatar = '' }) {
  return {
    contactId: userId,
    contactNickName: nickName || '用户',
    contactAvatar: avatar || '',
    unreadCount: 0,
    isMuted: 0,
    isPinned: 0,
    content: '',
    msgType: 1,
    sendTime: '',
    lastTime: ''
  }
}

export function ensureDraftContact(contacts, draft) {
  const list = Array.isArray(contacts) ? [...contacts] : []
  if (!draft?.contactId) {
    return list
  }

  const targetId = normalizeId(draft.contactId)
  const existingIndex = list.findIndex((item) => normalizeId(item?.contactId) === targetId)
  if (existingIndex === -1) {
    return [draft, ...list]
  }

  const existing = list[existingIndex]
  list[existingIndex] = {
    ...existing,
    contactNickName: existing.contactNickName || draft.contactNickName,
    contactAvatar: existing.contactAvatar || draft.contactAvatar
  }
  return list
}

export function mergeIncomingChatMessage(contacts, message, options = {}) {
  const list = Array.isArray(contacts) ? [...contacts] : []
  if (!message) {
    return list
  }

  const currentUserId = normalizeId(options.currentUserId)
  const activeContactId = normalizeId(options.activeContactId)
  const senderId = normalizeId(message.senderId)
  const receiverId = normalizeId(message.receiverId)
  const peerId = senderId === currentUserId ? receiverId : senderId
  if (peerId === null) {
    return list
  }

  const existingIndex = list.findIndex((item) => normalizeId(item?.contactId) === peerId)
  const existing = existingIndex === -1 ? null : list[existingIndex]
  const contact = existing || buildDraftContact({
    userId: peerId,
    nickName: senderId === currentUserId ? options.activeContactName : message.senderName,
    avatar: senderId === currentUserId ? options.activeContactAvatar : message.senderAvatar
  })

  const nextContact = {
    ...contact,
    content: message.content,
    msgType: message.msgType,
    sendTime: message.sendTime || contact.sendTime,
    lastTime: message.sendTime || contact.lastTime
  }

  if (senderId !== currentUserId && peerId !== activeContactId) {
    nextContact.unreadCount = existing
      ? (Number(contact.unreadCount) || 0)
      : 1
  } else if (peerId === activeContactId) {
    nextContact.unreadCount = 0
  }

  const rest = existingIndex === -1
    ? list
    : list.filter((_, index) => index !== existingIndex)
  return [nextContact, ...rest]
}
