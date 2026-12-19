import type { ChatMessage } from '../../api/community'
import { formatDateTime } from '../../utils/format'
import { resolveUserAvatarUrl } from '../../utils/media/avatar'

export interface NormalizedChatMessage {
  id: string
  senderId: string
  senderName: string
  senderAvatar: string
  receiverId: string
  content: string
  msgType: number
  sendTime: string
  mine: boolean
  optimistic?: boolean
}

export interface ChatRealtimePayload extends Partial<ChatMessage> {
  type?: string
  readByUserId?: number | string
  isOnline?: number | boolean
}

interface CreateOptimisticChatMessageOptions {
  id: string
  senderId: string
  senderName: string
  senderAvatar: string
  receiverId: string
  content: string
  msgType: number
}

export const normalizeChatMessage = (
  message: Partial<ChatMessage>,
  currentUserId: string
): NormalizedChatMessage => {
  const senderId = String(message.senderId ?? '')

  return {
    id: String(message.id ?? ''),
    senderId,
    senderName: message.senderName || '未命名用户',
    senderAvatar: resolveUserAvatarUrl(message.senderAvatar),
    receiverId: String(message.receiverId ?? ''),
    content: message.content || '暂无消息内容',
    msgType: Number(message.msgType || 1),
    sendTime: formatDateTime(message.sendTime),
    mine: senderId === currentUserId
  }
}

export const createOptimisticChatMessage = (
  options: CreateOptimisticChatMessageOptions
): NormalizedChatMessage => ({
  id: options.id,
  senderId: options.senderId,
  senderName: options.senderName || '我',
  senderAvatar: resolveUserAvatarUrl(options.senderAvatar),
  receiverId: options.receiverId,
  content: options.content,
  msgType: options.msgType,
  sendTime: formatDateTime(new Date().toISOString()),
  mine: true,
  optimistic: true
})
