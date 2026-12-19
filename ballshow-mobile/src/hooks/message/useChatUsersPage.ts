import { computed, ref } from 'vue'
import { listChatUsers, type ChatUser } from '../../api/community'
import { buildChatDetailUrl } from './chatDetailRoute'
import { useAuthStore } from '../../store/auth'
import { resolveUserAvatarUrl } from '../../utils/media/avatar'
import { resolveErrorMessage } from '../../utils/format'

export interface NormalizedChatUser {
  userId: string
  nickName: string
  avatar: string
  isOnline: boolean
}

const resolveOnlineFlag = (value?: number | boolean | null) => value === true || Number(value || 0) === 1

const normalizeChatUser = (user: ChatUser): NormalizedChatUser => ({
  userId: String(user.userId ?? ''),
  nickName: user.nickName || '社区用户',
  avatar: resolveUserAvatarUrl(user.avatar),
  isOnline: resolveOnlineFlag(user.isOnline)
})

export const useChatUsersPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const errorMessage = ref('')
  const keyword = ref('')
  const users = ref<NormalizedChatUser[]>([])

  const isLoggedIn = computed(() => authStore.isLoggedIn)
  const filteredUsers = computed(() => {
    const currentKeyword = keyword.value.trim().toLowerCase()
    if (!currentKeyword) {
      return users.value
    }

    return users.value.filter((item) => item.nickName.toLowerCase().includes(currentKeyword))
  })

  const buildDetailUrl = (user: NormalizedChatUser) =>
    buildChatDetailUrl(user.userId, user.nickName, user.avatar, 'contact', user.isOnline)

  const loadChatUsers = async () => {
    authStore.bootstrap()

    if (!authStore.isLoggedIn) {
      users.value = []
      errorMessage.value = ''
      return
    }

    loading.value = true
    errorMessage.value = ''

    try {
      const response = await listChatUsers()
      users.value = (response.data || []).map(normalizeChatUser)
    } catch (error) {
      users.value = []
      errorMessage.value = resolveErrorMessage(error, '聊天对象加载失败')
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    errorMessage,
    keyword,
    users,
    filteredUsers,
    isLoggedIn,
    buildDetailUrl,
    loadChatUsers
  }
}
