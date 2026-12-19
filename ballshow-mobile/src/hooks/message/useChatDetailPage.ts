import { computed, ref, watch } from 'vue'
import {
  clearChatHistory,
  getChatSetting,
  listChatUsers,
  listMessageContacts,
  listChatHistory,
  markChatAsRead,
  sendChatMessage,
  updateChatMute,
  updateChatPin,
  type ChatUser,
  type MessageContact
} from '../../api/community'
import { useAuthStore } from '../../store/auth'
import { useMessageStore } from '../../store/message'
import { buildChatDetailUrl, type ChatConversationType } from './chatDetailRoute'
import { useSocketQueueSubscription } from './chatRealtime'
import { confirmAction, resolveErrorMessage } from '../../utils/format'
import { resolveUserAvatarUrl } from '../../utils/media/avatar'
import { socketConnected } from '../../utils/realtime/stomp'
import {
  createOptimisticChatMessage,
  normalizeChatMessage,
  type ChatRealtimePayload,
  type NormalizedChatMessage
} from './chatDetailMessages'

const HISTORY_PAGE_SIZE = 80
const PRESENCE_REFRESH_INTERVAL_MS = 8000
const PRESENCE_OFFLINE_GRACE_MS = 45000
const resolveConversationType = (value?: string): ChatConversationType =>
  value === 'assistant' ? 'assistant' : 'contact'

interface ChatTargetPayload {
  id: string
  name?: string
  avatar?: string
  type?: string
  online?: string | number | boolean
}

const resolveOnlineFlag = (value?: string | number | boolean | null) => {
  if (typeof value === 'boolean') {
    return value
  }

  const normalized = String(value ?? '').trim().toLowerCase()
  return normalized === '1' || normalized === 'true'
}

export const useChatDetailPage = () => {
  const authStore = useAuthStore()
  const messageStore = useMessageStore()
  const loading = ref(false)
  const sending = ref(false)
  const targetId = ref('')
  const targetName = ref('')
  const targetAvatar = ref('')
  const targetOnline = ref(false)
  const errorMessage = ref('')
  const messageContent = ref('')
  const muted = ref(false)
  const pinned = ref(false)
  const messages = ref<NormalizedChatMessage[]>([])
  const conversationType = ref<ChatConversationType>('contact')
  let presenceTimer: ReturnType<typeof setInterval> | null = null
  let lastPresenceOnlineAt = 0
  let profileSyncPromise: Promise<unknown> | null = null
  const pendingRealtimePayloads: ChatRealtimePayload[] = []

  const currentUserId = computed(() => String(authStore.profile?.userId ?? ''))
  const currentUserAvatar = computed(() => resolveUserAvatarUrl(authStore.profile?.avatar))
  const currentUserInitial = computed(() => (authStore.displayName || '我').slice(0, 1) || '我')
  const displayTargetAvatar = computed(() => resolveUserAvatarUrl(targetAvatar.value || messages.value.find((item) => !item.mine)?.senderAvatar || ''))
  const detailTitle = computed(() => targetName.value || messages.value.find((item) => !item.mine)?.senderName || '聊天详情')
  const displayTargetInitial = computed(() => detailTitle.value.slice(0, 1) || '聊')
  const showSuggestionChips = computed(() => conversationType.value === 'assistant')
  let optimisticMessageSeq = 0

  const applyTargetOnline = (online: boolean) => {
    if (online) {
      lastPresenceOnlineAt = Date.now()
      targetOnline.value = true
      return
    }
    targetOnline.value = Date.now() - lastPresenceOnlineAt < PRESENCE_OFFLINE_GRACE_MS
  }

  const ensureCurrentUserProfile = async () => {
    if (!authStore.isLoggedIn || currentUserId.value) {
      return
    }

    if (!profileSyncPromise) {
      profileSyncPromise = authStore.fetchProfile()
        .catch((error) => {
          console.warn('[ballshow-mobile][chat-detail] profile sync failed', error)
        })
        .finally(() => {
          profileSyncPromise = null
        })
    }

    await profileSyncPromise
  }

  const setTarget = (payload: ChatTargetPayload) => {
    targetId.value = payload.id.trim()
    targetName.value = payload.name?.trim() || ''
    targetAvatar.value = resolveUserAvatarUrl(payload.avatar)
    applyTargetOnline(resolveOnlineFlag(payload.online))
    conversationType.value = resolveConversationType(payload.type)
  }

  const buildDetailUrl = (
    id: string,
    name: string,
    avatar: string,
    type: ChatConversationType = 'contact',
    online = false
  ) => buildChatDetailUrl(id, name, avatar, type, online)

  const applyContactPresence = (contacts: MessageContact[]) => {
    const contact = contacts.find((item) =>
      String(item.contactId ?? item.id ?? '') === targetId.value
    )

    if (!contact) {
      return false
    }

    const online = resolveOnlineFlag(contact.isOnline)
    applyTargetOnline(online)
    if (!targetAvatar.value) {
      targetAvatar.value = resolveUserAvatarUrl(contact.contactAvatar)
    }
    if (!targetName.value) {
      targetName.value = contact.contactNickName || targetName.value
    }
    console.info('[ballshow-mobile][chat-detail]', 'presence:contact', {
      targetId: targetId.value,
      online
    })
    return true
  }

  const applyUserPresence = (users: ChatUser[]) => {
    const user = users.find((item) => String(item.userId ?? '') === targetId.value)
    if (!user) {
      console.info('[ballshow-mobile][chat-detail]', 'presence:not-found', {
        targetId: targetId.value
      })
      return false
    }

    const online = resolveOnlineFlag(user.isOnline)
    applyTargetOnline(online)
    if (!targetAvatar.value) {
      targetAvatar.value = resolveUserAvatarUrl(user.avatar)
    }
    if (!targetName.value) {
      targetName.value = user.nickName || targetName.value
    }
    console.info('[ballshow-mobile][chat-detail]', 'presence:user', {
      targetId: targetId.value,
      online
    })
    return true
  }

  const syncTargetPresence = async () => {
    if (!targetId.value || !authStore.isLoggedIn || conversationType.value !== 'contact') {
      return
    }

    try {
      const response = await listMessageContacts()
      if (!applyContactPresence(response.data || [])) {
        const usersResponse = await listChatUsers()
        applyUserPresence(usersResponse.data || [])
      }
    } catch (error) {
      console.warn('[ballshow-mobile][chat-detail] presence refresh failed', error)
    }
  }

  const startPresencePolling = () => {
    if (presenceTimer || !authStore.isLoggedIn || conversationType.value !== 'contact') {
      return
    }

    presenceTimer = setInterval(() => {
      void syncTargetPresence()
    }, PRESENCE_REFRESH_INTERVAL_MS)
  }

  const stopPresencePolling = () => {
    if (!presenceTimer) {
      return
    }

    clearInterval(presenceTimer)
    presenceTimer = null
  }

  const loadDetail = async () => {
    if (!targetId.value) {
      errorMessage.value = '缺少聊天对象标识'
      return
    }

    loading.value = true
    errorMessage.value = ''

    try {
      await ensureCurrentUserProfile()
      const historyResponse = await listChatHistory(targetId.value, 1, HISTORY_PAGE_SIZE)
      const [settingResult, contactsResult] = await Promise.allSettled([
        getChatSetting(targetId.value),
        listMessageContacts()
      ])

      messages.value = (historyResponse.rows || [])
        .map((item) => normalizeChatMessage(item, currentUserId.value))
        .reverse()

      const peerMessage = messages.value.find((item) => !item.mine)
      if (peerMessage?.senderAvatar && !targetAvatar.value) {
        targetAvatar.value = peerMessage.senderAvatar
      }
      if (peerMessage?.senderName && !targetName.value) {
        targetName.value = peerMessage.senderName
      }

      if (settingResult.status === 'fulfilled') {
        muted.value = Number(settingResult.value.data?.isMuted || 0) === 1
        pinned.value = Number(settingResult.value.data?.isPinned || 0) === 1
      } else {
        console.warn('[ballshow-mobile][chat-detail] setting refresh failed', settingResult.reason)
      }

      if (contactsResult.status === 'fulfilled') {
        if (!applyContactPresence(contactsResult.value.data || [])) {
          void syncTargetPresence()
        }
      } else {
        console.warn('[ballshow-mobile][chat-detail] contact presence refresh failed', contactsResult.reason)
      }

      await Promise.allSettled([
        markChatAsRead(targetId.value),
        messageStore.refreshUnreadCount()
      ])
      startPresencePolling()
    } catch (error) {
      const message = resolveErrorMessage(error, '聊天详情加载失败')
      if (messages.value.length) {
        uni.showToast({ title: message, icon: 'none' })
      } else {
        messages.value = []
        errorMessage.value = message
      }
    } finally {
      loading.value = false
      flushPendingRealtimePayloads()
    }
  }

  const appendOptimisticMessage = (payload: { content: string; msgType: number }) => {
    optimisticMessageSeq += 1
    const optimisticMessage = createOptimisticChatMessage({
      id: `local-${Date.now()}-${optimisticMessageSeq}`,
      senderId: currentUserId.value,
      senderName: authStore.displayName || '我',
      senderAvatar: currentUserAvatar.value,
      receiverId: targetId.value,
      content: payload.content,
      msgType: payload.msgType
    })
    messages.value = [...messages.value, optimisticMessage]
    return optimisticMessage
  }

  const removeMessageById = (id: string) => {
    messages.value = messages.value.filter((item) => item.id !== id)
  }

  const replaceMessageById = (id: string, nextMessage: NormalizedChatMessage) => {
    messages.value = messages.value.map((item) => item.id === id ? nextMessage : item)
  }

  const resolveSentMessage = (
    payload: ChatRealtimePayload | undefined,
    fallbackMessage: NormalizedChatMessage,
    fallbackContent: string,
    fallbackMsgType: number
  ) =>
    normalizeChatMessage({
      id: payload?.id ?? fallbackMessage.id,
      senderId: payload?.senderId ?? currentUserId.value,
      senderName: payload?.senderName ?? fallbackMessage.senderName,
      senderAvatar: payload?.senderAvatar ?? fallbackMessage.senderAvatar,
      receiverId: payload?.receiverId ?? targetId.value,
      content: payload?.content ?? fallbackContent,
      msgType: payload?.msgType ?? fallbackMsgType,
      sendTime: payload?.sendTime ?? new Date().toISOString()
    }, currentUserId.value)

  const findMatchingOptimisticMessage = (payload: ChatRealtimePayload) => {
    const content = String(payload.content ?? '')
    const msgType = Number(payload.msgType || 1)

    for (let index = messages.value.length - 1; index >= 0; index -= 1) {
      const message = messages.value[index]
      if (
        message.optimistic &&
        message.mine &&
        message.receiverId === targetId.value &&
        message.content === content &&
        message.msgType === msgType
      ) {
        return message
      }
    }

    return null
  }

  const reconcileOwnRealtimeMessage = (payload: ChatRealtimePayload) => {
    const optimisticMessage = findMatchingOptimisticMessage(payload)
    const baseMessage =
      optimisticMessage ||
      createOptimisticChatMessage({
        id: String(payload.id ?? `local-realtime-${Date.now()}`),
        senderId: currentUserId.value,
        senderName: authStore.displayName || '我',
        senderAvatar: currentUserAvatar.value,
        receiverId: targetId.value,
        content: String(payload.content ?? ''),
        msgType: Number(payload.msgType || 1)
      })
    const resolvedMessage = resolveSentMessage(
      payload,
      baseMessage,
      baseMessage.content,
      baseMessage.msgType
    )

    if (optimisticMessage) {
      replaceMessageById(optimisticMessage.id, resolvedMessage)
      return
    }

    if (resolvedMessage.id && messages.value.some((item) => item.id === resolvedMessage.id)) {
      return
    }

    messages.value = [...messages.value, resolvedMessage]
  }

  const appendIncomingRealtimeMessage = (payload: ChatRealtimePayload) => {
    const resolvedMessage = normalizeChatMessage(payload, currentUserId.value)
    if (resolvedMessage.id && messages.value.some((item) => item.id === resolvedMessage.id)) {
      return
    }
    messages.value = [...messages.value, resolvedMessage]
  }

  const applyRealtimePayload = (payload: ChatRealtimePayload) => {
    const senderId = String(payload.senderId ?? '')
    const receiverId = String(payload.receiverId ?? '')

    if (senderId === currentUserId.value && receiverId === targetId.value) {
      reconcileOwnRealtimeMessage(payload)
      return
    }

    appendIncomingRealtimeMessage(payload)
    void Promise.allSettled([
      markChatAsRead(targetId.value),
      messageStore.refreshUnreadCount()
    ])
  }

  function flushPendingRealtimePayloads() {
    if (!pendingRealtimePayloads.length) {
      return
    }

    const pending = pendingRealtimePayloads.splice(0)
    console.info('[ballshow-mobile][chat-detail]', 'realtime:flush-pending', {
      count: pending.length,
      targetId: targetId.value
    })
    pending.forEach(applyRealtimePayload)
  }

  const sendMessagePayload = async (
    payload: { content: string; msgType: number },
    optimisticMessage?: NormalizedChatMessage
  ) => {
    if (sending.value || !targetId.value) {
      return false
    }

    const trimmedContent = payload.content.trim()

    if (!trimmedContent) {
      uni.showToast({
        title: '请输入消息内容',
        icon: 'none'
      })
      return false
    }

    sending.value = true

    try {
      await ensureCurrentUserProfile()
      const response = await sendChatMessage({
        receiverId: targetId.value,
        content: trimmedContent,
        msgType: payload.msgType
      })
      const hasResolvedServerMessage = Boolean(
        response.data &&
        (
          response.data.id != null ||
          response.data.sendTime ||
          response.data.content
        )
      )
      if (optimisticMessage && hasResolvedServerMessage) {
        replaceMessageById(
          optimisticMessage.id,
          resolveSentMessage(response.data, optimisticMessage, trimmedContent, payload.msgType)
        )
      }
      return true
    } catch (error) {
      if (optimisticMessage) {
        removeMessageById(optimisticMessage.id)
      }
      uni.showToast({
        title: resolveErrorMessage(error, '消息发送失败'),
        icon: 'none'
      })
      return false
    } finally {
      sending.value = false
    }
  }

  const sendMessage = async () => {
    const draft = messageContent.value.trim()
    if (!draft) {
      uni.showToast({
        title: '请输入消息内容',
        icon: 'none'
      })
      return
    }

    messageContent.value = ''
    const optimisticMessage = appendOptimisticMessage({
      content: draft,
      msgType: 1
    })
    const success = await sendMessagePayload({
      content: draft,
      msgType: 1
    }, optimisticMessage)
    if (!success) {
      messageContent.value = draft
    }
  }

  const sendCustomMessage = async (content: string, msgType: number) => {
    const trimmedContent = content.trim()
    if (!trimmedContent) {
      return
    }

    const optimisticMessage = appendOptimisticMessage({
      content: trimmedContent,
      msgType
    })
    await sendMessagePayload({ content: trimmedContent, msgType }, optimisticMessage)
  }

  const isRelevantRealtimePayload = (payload: ChatRealtimePayload) => {
    if (!targetId.value || !currentUserId.value) {
      return false
    }

    if (payload.type === 'read') {
      return String(payload.readByUserId ?? '') === targetId.value
    }

    const senderId = String(payload.senderId ?? '')
    const receiverId = String(payload.receiverId ?? '')

    return (
      (senderId === targetId.value && receiverId === currentUserId.value) ||
      (senderId === currentUserId.value && receiverId === targetId.value)
    )
  }

  useSocketQueueSubscription<ChatRealtimePayload>(
    '/user/queue/chat',
    [currentUserId],
    () => Boolean(currentUserId.value),
    (payload) => {
      const senderId = String(payload.senderId ?? '')
      const receiverId = String(payload.receiverId ?? '')
      console.info('[ballshow-mobile][chat-detail]', 'realtime:received', {
        type: payload.type,
        id: payload.id,
        senderId,
        receiverId,
        targetId: targetId.value,
        currentUserId: currentUserId.value,
        loading: loading.value
      })

      if (payload.type === 'read' && String(payload.readByUserId ?? '') === targetId.value) {
        applyTargetOnline(true)
      }

      if (senderId === targetId.value && receiverId === currentUserId.value) {
        applyTargetOnline(payload.isOnline == null ? true : resolveOnlineFlag(payload.isOnline))
        if (payload.senderAvatar) {
          targetAvatar.value = resolveUserAvatarUrl(payload.senderAvatar)
        }
        if (payload.senderName) {
          targetName.value = payload.senderName
        }
      }

      if (!isRelevantRealtimePayload(payload)) {
        console.info('[ballshow-mobile][chat-detail]', 'realtime:ignored', {
          type: payload.type,
          senderId,
          receiverId,
          targetId: targetId.value,
          currentUserId: currentUserId.value
        })
        return
      }

      if (loading.value) {
        pendingRealtimePayloads.push(payload)
        console.info('[ballshow-mobile][chat-detail]', 'realtime:queued-during-load', {
          count: pendingRealtimePayloads.length,
          id: payload.id
        })
        return
      }

      applyRealtimePayload(payload)
    }
  )

  watch(socketConnected, (connected) => {
    if (connected) {
      void syncTargetPresence()
    }
  })

  const clearHistory = async () => {
    if (!targetId.value) {
      return
    }

    const confirmed = await confirmAction('确认清空与该联系人的聊天记录？')
    if (!confirmed) {
      return
    }

    try {
      await clearChatHistory(targetId.value)
      messages.value = []
      await messageStore.refreshUnreadCount()
      uni.showToast({
        title: '聊天记录已清空',
        icon: 'success'
      })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '清空聊天失败'),
        icon: 'none'
      })
    }
  }

  const toggleMute = async () => {
    if (!targetId.value) {
      return
    }

    try {
      await updateChatMute(targetId.value, !muted.value)
      muted.value = !muted.value
      uni.showToast({
        title: muted.value ? '已开启免打扰' : '已关闭免打扰',
        icon: 'success'
      })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '免打扰设置失败'),
        icon: 'none'
      })
    }
  }

  const togglePin = async () => {
    if (!targetId.value) {
      return
    }

    try {
      await updateChatPin(targetId.value, !pinned.value)
      pinned.value = !pinned.value
      uni.showToast({
        title: pinned.value ? '已置顶会话' : '已取消置顶',
        icon: 'success'
      })
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '置顶设置失败'),
        icon: 'none'
      })
    }
  }

  return {
    loading,
    sending,
    targetId,
    targetName,
    targetAvatar,
    targetOnline,
    errorMessage,
    messageContent,
    muted,
    pinned,
    messages,
    detailTitle,
    conversationType,
    displayTargetAvatar,
    displayTargetInitial,
    currentUserAvatar,
    currentUserInitial,
    showSuggestionChips,
    setTarget,
    buildDetailUrl,
    loadDetail,
    sendMessage,
    sendCustomMessage,
    clearHistory,
    toggleMute,
    togglePin,
    syncTargetPresence,
    stopPresencePolling
  }
}
