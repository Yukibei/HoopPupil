import { ref } from 'vue'
import { getCommunityFollowStats } from '../../api/community'
import { getUserProfile, type SocialProvider, type UserProfileDetail } from '../../api/account'
import { useAuthStore } from '../../store/auth'
import { useMessageStore } from '../../store/message'

interface LoadProfileOptions {
  force?: boolean
}

interface MinePageCache {
  token: string
  profile: UserProfileDetail | null
  roleGroup: string
  postGroup: string
  socialProviders: SocialProvider[]
  followingCount: number
  followerCount: number
  updatedAt: number
}

const PROFILE_CACHE_TTL_MS = 30000

let cachedMinePage: MinePageCache | null = null
let sharedProfilePromise: Promise<void> | null = null

export const useMinePage = () => {
  const authStore = useAuthStore()
  const messageStore = useMessageStore()
  const loading = ref(false)
  const errorMessage = ref('')
  const profile = ref<UserProfileDetail | null>(null)
  const roleGroup = ref('')
  const postGroup = ref('')
  const socialProviders = ref<SocialProvider[]>([])
  const followingCount = ref(0)
  const followerCount = ref(0)

  const applyCache = (cache: MinePageCache) => {
    profile.value = cache.profile
    roleGroup.value = cache.roleGroup
    postGroup.value = cache.postGroup
    socialProviders.value = cache.socialProviders
    followingCount.value = cache.followingCount
    followerCount.value = cache.followerCount
  }

  const hydrateFromCache = () => {
    if (
      !cachedMinePage ||
      cachedMinePage.token !== authStore.token ||
      Date.now() - cachedMinePage.updatedAt > PROFILE_CACHE_TTL_MS
    ) {
      return false
    }

    applyCache(cachedMinePage)
    return Boolean(cachedMinePage.profile)
  }

  const saveCache = () => {
    cachedMinePage = {
      token: authStore.token,
      profile: profile.value,
      roleGroup: roleGroup.value,
      postGroup: postGroup.value,
      socialProviders: socialProviders.value,
      followingCount: followingCount.value,
      followerCount: followerCount.value,
      updatedAt: Date.now()
    }
  }

  const handleProfileLoadError = (error: unknown) => {
    const message = error instanceof Error ? error.message : '个人资料加载失败'

    if (message.includes('401') || message.includes('重新登录')) {
      authStore.resetSession()
      profile.value = null
      resetProfileExtras()
      cachedMinePage = null
      errorMessage.value = '登录状态已失效，请重新登录'
      return
    }

    if (!profile.value) {
      errorMessage.value = message
    }
  }

  const resetProfileExtras = () => {
    roleGroup.value = ''
    postGroup.value = ''
    socialProviders.value = []
    followingCount.value = 0
    followerCount.value = 0
  }

  const loadFollowStats = async (userId: number | string | undefined) => {
    if (!userId) {
      followingCount.value = 0
      followerCount.value = 0
      return
    }

    try {
      const response = await getCommunityFollowStats(userId)
      followingCount.value = Number(response.followingCount || 0)
      followerCount.value = Number(response.followerCount || 0)
    } catch {
      followingCount.value = 0
      followerCount.value = 0
    }
  }

  const loadProfile = async (options: LoadProfileOptions = {}) => {
    if (!authStore.isLoggedIn) {
      profile.value = null
      errorMessage.value = ''
      resetProfileExtras()
      messageStore.clearUnreadCount()
      cachedMinePage = null
      return
    }

    const hasFreshCache = hydrateFromCache()
    if (hasFreshCache && !options.force) {
      errorMessage.value = ''
      return
    }

    if (sharedProfilePromise) {
      try {
        await sharedProfilePromise
        hydrateFromCache()
      } catch (error) {
        handleProfileLoadError(error)
      }
      return
    }

    loading.value = profile.value === null
    errorMessage.value = ''

    sharedProfilePromise = (async () => {
      const response = await getUserProfile()
      profile.value = response.data || null
      roleGroup.value = response.roleGroup || ''
      postGroup.value = response.postGroup || ''
      socialProviders.value = response.socialProviders || []

      await Promise.all([
        loadFollowStats(response.data?.userId),
        messageStore.refreshUnreadCount()
      ])
      saveCache()
    })()

    try {
      await sharedProfilePromise
    } catch (error) {
      handleProfileLoadError(error)
    } finally {
      sharedProfilePromise = null
      loading.value = false
    }
  }

  return {
    loading,
    errorMessage,
    profile,
    roleGroup,
    postGroup,
    socialProviders,
    followingCount,
    followerCount,
    loadProfile
  }
}
