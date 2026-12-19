import request from '@/utils/request'

export function sendMessage(data, options = {}) {
  return request({ url: '/community/chat/send', method: 'post', data, ...options })
}

export function getChatHistory(targetId, params) {
  return request({ url: `/community/chat/history/${targetId}`, method: 'get', params })
}

export function getContacts() {
  return request({ url: '/community/chat/contacts', method: 'get' })
}

export function getChatUsers() {
  return request({ url: '/community/chat/users', method: 'get' })
}

export function markAsRead(senderId) {
  return request({ url: `/community/chat/read/${senderId}`, method: 'post' })
}

export function getUnreadCount() {
  return request({ url: '/community/chat/unread-count', method: 'get' })
}

export function clearHistory(targetId) {
  return request({ url: `/community/chat/clear/${targetId}`, method: 'delete' })
}

/** 获取聊天设置（免打扰/置顶） */
export function getChatSetting(targetId) {
  return request({ url: `/community/chat/setting/${targetId}`, method: 'get' })
}

/** 设置免打扰 */
export function updateMute(targetId, muted) {
  return request({ url: `/community/chat/mute/${targetId}`, method: 'put', params: { muted } })
}

/** 设置置顶 */
export function updatePin(targetId, pinned) {
  return request({ url: `/community/chat/pin/${targetId}`, method: 'put', params: { pinned } })
}
