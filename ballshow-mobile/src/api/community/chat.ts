import { request, uploadFile, type ApiBasicResponse, type ApiDataResponse, type ApiPagedResponse } from '../http'

export interface MessageContact {
  id?: number | string
  contactId?: number | string
  contactNickName?: string
  contactAvatar?: string
  isOnline?: number | boolean
  content?: string
  unreadCount?: number
  sendTime?: string
  isMuted?: number
  isPinned?: number
}

export interface ChatMessage {
  id?: number | string
  senderId?: number | string
  senderName?: string
  senderAvatar?: string
  receiverId?: number | string
  content?: string
  msgType?: number
  isRead?: number
  sendTime?: string
}

export interface ChatSetting {
  isMuted?: number
  isPinned?: number
}

export interface ChatUploadResponse extends ApiBasicResponse {
  url?: string
  fileName?: string
  newFileName?: string
  originalFilename?: string
}

export interface ChatUser {
  userId?: number | string
  nickName?: string
  avatar?: string
  isOnline?: number | boolean
}

export const listMessageContacts = () =>
  request<ApiDataResponse<MessageContact[]>>({
    url: '/community/chat/contacts',
    method: 'GET'
  })

export const listChatUsers = () =>
  request<ApiDataResponse<ChatUser[]>>({
    url: '/community/chat/users',
    method: 'GET'
  })

export const getUnreadMessageCount = () =>
  request<ApiDataResponse<number>>({
    url: '/community/chat/unread-count',
    method: 'GET'
  })

export const listChatHistory = (targetId: string | number, pageNum = 1, pageSize = 50) =>
  request<ApiPagedResponse<ChatMessage>, { pageNum: number; pageSize: number }>({
    url: `/community/chat/history/${targetId}`,
    method: 'GET',
    data: { pageNum, pageSize }
  })

export const sendChatMessage = (payload: {
  receiverId: string | number
  content: string
  msgType?: number
}) =>
  request<ApiDataResponse<ChatMessage>, { receiverId: string | number; content: string; msgType?: number }>({
    url: '/community/chat/send',
    method: 'POST',
    data: payload
  })

export const markChatAsRead = (senderId: string | number) =>
  request<ApiBasicResponse>({
    url: `/community/chat/read/${senderId}`,
    method: 'POST'
  })

export const clearChatHistory = (targetId: string | number) =>
  request<ApiBasicResponse>({
    url: `/community/chat/clear/${targetId}`,
    method: 'DELETE'
  })

export const getChatSetting = (targetId: string | number) =>
  request<ApiDataResponse<ChatSetting>>({
    url: `/community/chat/setting/${targetId}`,
    method: 'GET'
  })

export const updateChatMute = (targetId: string | number, muted: boolean) =>
  request<ApiBasicResponse>({
    url: `/community/chat/mute/${targetId}?muted=${muted ? 'true' : 'false'}`,
    method: 'PUT'
  })

export const updateChatPin = (targetId: string | number, pinned: boolean) =>
  request<ApiBasicResponse>({
    url: `/community/chat/pin/${targetId}?pinned=${pinned ? 'true' : 'false'}`,
    method: 'PUT'
  })

export const uploadChatImage = (filePath: string) =>
  uploadFile<ChatUploadResponse>({
    url: '/common/upload',
    filePath,
    name: 'file'
  })
