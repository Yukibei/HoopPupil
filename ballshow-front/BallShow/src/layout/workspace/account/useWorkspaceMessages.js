import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import useUserStore from '@/store/modules/user'
import useBballProfileStore from '@/store/modules/bballProfile'
import { getContacts, getUnreadCount } from '@/api/community/chat'
import { getToken } from '@/utils/auth'
import { connect, subscribe, connected } from '@/utils/websocket'
import { resolveUnreadCountAfterSync, subscribeChatUnreadSync } from '@/utils/communityChatUnreadSync'
import { buildChatRouteLocation, isIncomingUnreadChatMessage, pickLatestUnreadContact } from '../../components/navbarChatSupport'

export function useWorkspaceMessages() {
  const user = useUserStore()
  const profile = useBballProfileStore()
  const router = useRouter()
  const unreadCount = ref(0)
  const chatAlerting = ref(false)
  let fetched = false
  let subscription = null
  let subscribeTimer
  let refreshTimer
  let interval
  let unsubscribeSync

  function applyUnreadCount(value) {
    const count = Math.max(Number(value) || 0, 0)
    if (fetched && count > unreadCount.value) chatAlerting.value = true
    if (!count) chatAlerting.value = false
    unreadCount.value = count
    fetched = true
  }
  async function fetchUnread() {
    try { const response = await getUnreadCount(); applyUnreadCount(response.data) } catch { /* 下次同步继续读取未读数。 */ }
  }
  function clearSubscription() {
    clearTimeout(subscribeTimer)
    subscription?.unsubscribe()
    subscription = null
  }
  function subscribeChannel() {
    clearTimeout(subscribeTimer)
    if (subscription) return
    if (connected.value) {
      subscription = subscribe('/user/queue/chat', message => {
        if (!isIncomingUnreadChatMessage(message, user.id)) return
        chatAlerting.value = true
        fetchUnread()
      })
    }
    if (!subscription) subscribeTimer = setTimeout(subscribeChannel, 800)
  }
  async function goChat() {
    chatAlerting.value = false
    let location = buildChatRouteLocation(null)
    if (unreadCount.value > 0) {
      try {
        const response = await getContacts()
        location = buildChatRouteLocation(pickLatestUnreadContact(response.data || []))
      } catch { /* 联系人不可用时仍可进入私信列表。 */ }
    }
    await router.push(location)
  }
  onMounted(() => {
    profile.fetchProfile()
    fetchUnread()
    const token = getToken()
    if (token && !connected.value) connect(token)
    subscribeChannel()
    unsubscribeSync = subscribeChatUnreadSync(detail => {
      applyUnreadCount(resolveUnreadCountAfterSync(unreadCount.value, detail))
      clearTimeout(refreshTimer)
      refreshTimer = setTimeout(fetchUnread, detail?.refreshDelay ?? 240)
    })
    interval = setInterval(() => { if (!document.hidden) fetchUnread() }, 60000)
  })
  watch(connected, value => { if (value) subscribeChannel(); else clearSubscription() })
  onUnmounted(() => {
    clearInterval(interval)
    clearTimeout(refreshTimer)
    unsubscribeSync?.()
    clearSubscription()
  })
  return { unreadCount, chatAlerting, goChat }
}
