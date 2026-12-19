import { computed, ref, watch } from 'vue'
import { listChatUsers, listMessageContacts, type ChatUser, type MessageContact } from '../../api/community'
import { buildChatDetailUrl } from '../../hooks/message/chatDetailRoute'
import { useSocketQueueSubscription } from '../../hooks/message/chatRealtime'
import { useAuthStore } from '../../store/auth'
import { useMessageStore } from '../../store/message'
import { getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { resolveErrorMessage } from '../../utils/format'
import { resolveUserAvatarUrl } from '../../utils/media/avatar'
import { socketConnected } from '../../utils/realtime/stomp'

export interface NormalizedMessageContact {
  id: string
  name: string
  avatar: string
  isOnline: boolean
  content: string
  unreadCount: number
  sendTime: string
  isMuted: boolean
  isPinned: boolean
}

interface LoadMessagePageOptions {
  force?: boolean
}

const resolveOnlineFlag = (value?: number | boolean | null) => value === true || Number(value || 0) === 1
const CONTACT_REFRESH_INTERVAL_MS = 30000
const CONTACT_CACHE_TTL_MS = 20000
const CONTACT_ONLINE_GRACE_MS = 45000

let cachedContacts: NormalizedMessageContact[] = []
let cachedContactsAt = 0
let cachedContactsToken = ''
let sharedLoadPromise: Promise<NormalizedMessageContact[]> | null = null
const contactOnlineSeenAt = new Map<string, number>()

const resolveStableOnline = (id: string, value?: number | boolean | null) => {
  const online = resolveOnlineFlag(value)
  if (online) {
    contactOnlineSeenAt.set(id, Date.now())
    return true
  }
  return Date.now() - (contactOnlineSeenAt.get(id) || 0) < CONTACT_ONLINE_GRACE_MS
}

const normalizeContact = (contact: MessageContact): NormalizedMessageContact => ({
  id: String(contact.contactId ?? contact.id ?? ''),
  name: contact.contactNickName || '未命名联系人',
  avatar: resolveUserAvatarUrl(contact.contactAvatar),
  isOnline: resolveStableOnline(String(contact.contactId ?? contact.id ?? ''), contact.isOnline),
  content: contact.content || '暂无消息内容',
  unreadCount: Number(contact.unreadCount || 0),
  sendTime: formatDateTime(contact.sendTime),
  isMuted: Number(contact.isMuted || 0) === 1,
  isPinned: Number(contact.isPinned || 0) === 1
})

const normalizeUserFallbackContact = (user: ChatUser): NormalizedMessageContact => {
  const id = String(user.userId ?? '')
  return {
    id,
    name: user.nickName || '社区用户',
    avatar: resolveUserAvatarUrl(user.avatar),
    isOnline: resolveStableOnline(id, user.isOnline),
    content: '还没有聊天记录，点击发起会话',
    unreadCount: 0,
    sendTime: '可发起会话',
    isMuted: false,
    isPinned: false
  }
}

export const useMessagePage = () => {
  const authStore = useAuthStore()
  const messageStore = useMessageStore()
  const loading = ref(false)
  const errorMessage = ref('')
  const contacts = ref<NormalizedMessageContact[]>([])
  const isLoggedIn = computed(() => authStore.isLoggedIn)
  let refreshTimer: ReturnType<typeof setInterval> | null = null

  const resetContactCache = () => {
    cachedContacts = []
    cachedContactsAt = 0
    cachedContactsToken = ''
    sharedLoadPromise = null
    contacts.value = []
  }

  const applyContacts = (nextContacts: NormalizedMessageContact[]) => {
    contacts.value = nextContacts
    cachedContacts = nextContacts
    cachedContactsAt = Date.now()
    cachedContactsToken = authStore.token
  }

  const hydrateContactsFromCache = () => {
    if (
      cachedContactsToken !== authStore.token ||
      Date.now() - cachedContactsAt > CONTACT_CACHE_TTL_MS
    ) {
      return false
    }

    contacts.value = cachedContacts
    return cachedContacts.length > 0
  }

  const fetchContacts = async () => {
    const [contactsResponse] = await Promise.all([
      listMessageContacts(),
      messageStore.refreshUnreadCount()
    ])

    const normalizedContacts = (contactsResponse.data || [])
      .map(normalizeContact)
      .sort((left, right) => {
        if (left.isPinned !== right.isPinned) {
          return left.isPinned ? -1 : 1
        }
        return right.unreadCount - left.unreadCount
      })
    if (normalizedContacts.length > 0) {
      return normalizedContacts
    }

    try {
      const usersResponse = await listChatUsers()
      return (usersResponse.data || [])
        .map(normalizeUserFallbackContact)
        .filter((item) => item.id.length > 0)
        .sort((left, right) => Number(right.isOnline) - Number(left.isOnline))
    } catch (error) {
      console.warn('[ballshow-mobile][message] fallback users load failed', error)
      return normalizedContacts
    }
  }

  const refreshContactsSilently = () => {
    if (sharedLoadPromise || loading.value) {
      return
    }

    sharedLoadPromise = fetchContacts()
    void sharedLoadPromise
      .then(applyContacts)
      .catch((error) => {
        if (!contacts.value.length) {
          errorMessage.value = resolveErrorMessage(error, '消息列表加载失败')
        }
      })
      .finally(() => {
        sharedLoadPromise = null
      })
  }

  const openLogin = () => {
    openLoginPage({
      redirect: getCurrentPageUrl()
    })
  }

  const loadMessagePage = async (options: LoadMessagePageOptions = {}) => {
    authStore.bootstrap()

    if (!authStore.isLoggedIn) {
      resetContactCache()
      errorMessage.value = ''
      messageStore.clearUnreadCount()
      return
    }

    if (cachedContactsToken && cachedContactsToken !== authStore.token) {
      resetContactCache()
    }

    const hasFreshCache = hydrateContactsFromCache()
    if (hasFreshCache && !options.force) {
      errorMessage.value = ''
      refreshContactsSilently()
      return
    }

    loading.value = contacts.value.length === 0
    errorMessage.value = ''

    try {
      if (!sharedLoadPromise) {
        sharedLoadPromise = fetchContacts()
      }

      applyContacts(await sharedLoadPromise)
    } catch (error) {
      if (!contacts.value.length) {
        errorMessage.value = resolveErrorMessage(error, '消息列表加载失败')
      }
    } finally {
      sharedLoadPromise = null
      loading.value = false
    }
  }

  watch(socketConnected, (connected) => {
    if (connected && isLoggedIn.value) {
      void loadMessagePage({ force: true })
    }
  })

  useSocketQueueSubscription(
    '/user/queue/chat',
    [isLoggedIn],
    () => isLoggedIn.value,
    () => {
      if (!loading.value) {
        void loadMessagePage({ force: true })
      }
    }
  )

  const startAutoRefresh = () => {
    if (refreshTimer || !isLoggedIn.value) {
      return
    }

    refreshTimer = setInterval(() => {
      if (!loading.value) {
        void loadMessagePage({ force: true })
      }
    }, CONTACT_REFRESH_INTERVAL_MS)
  }

  const stopAutoRefresh = () => {
    if (!refreshTimer) {
      return
    }

    clearInterval(refreshTimer)
    refreshTimer = null
  }

  const openContact = (contact: NormalizedMessageContact) => {
    if (contact.id) {
      uni.navigateTo({
        url: buildChatDetailUrl(contact.id, contact.name, contact.avatar, 'contact', contact.isOnline)
      })
    }
  }

  return {
    loading,
    errorMessage,
    contacts,
    openLogin,
    loadMessagePage,
    startAutoRefresh,
    stopAutoRefresh,
    openContact
  }
}

const formatDateTime = (value?: string): string => {
  if (!value) {
    return '暂无时间'
  }

  return String(value).replace('T', ' ').slice(0, 16)
}
