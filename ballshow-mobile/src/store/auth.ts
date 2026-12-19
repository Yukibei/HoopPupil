import { defineStore } from 'pinia'
import {
  fetchCaptchaImage,
  fetchUserInfo,
  getUserProfile,
  loginByPassword,
  logout,
  type LoginPayload,
  type UserProfile,
  type UserProfileDetail
} from '../api/account'
import {
  clearCachedUserProfile,
  clearRefreshToken,
  clearToken,
  getCachedUserProfile,
  getToken,
  setRefreshToken,
  setCachedUserProfile,
  setToken
} from '../utils/storage'
import { connectSocket, disconnectSocket } from '../utils/realtime/stomp'
import { registerSessionInvalidHandler, registerSessionRefreshHandler } from '../utils/session'

export type AppTabKey =
  | 'home'
  | 'training'
  | 'ai'
  | 'basketball'
  | 'community'
  | 'mine'
  | 'news'
  | 'message'

interface AuthState {
  token: string
  profile: UserProfile | null
  roles: string[]
  permissions: string[]
  activeTab: AppTabKey
  bootstrapped: boolean
}

const defaultTab: AppTabKey = 'home'
let sessionHandlerRegistered = false

const normalizeProfileText = (value?: string | null) => {
  const normalizedValue = String(value || '').trim()
  return normalizedValue.length > 0 ? normalizedValue : ''
}

const mergeProfileDetail = (baseProfile: UserProfile, detailProfile?: UserProfileDetail | null): UserProfile => ({
  ...baseProfile,
  userId: detailProfile?.userId ?? baseProfile.userId,
  userName: normalizeProfileText(detailProfile?.userName) || baseProfile.userName,
  nickName: normalizeProfileText(detailProfile?.nickName) || baseProfile.nickName,
  avatar: normalizeProfileText(detailProfile?.avatar) || baseProfile.avatar
})

const shouldRefreshCachedProfile = (profile: UserProfile | null) => {
  if (profile === null) {
    return true
  }

  return normalizeProfileText(profile.avatar).length === 0
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    token: getToken(),
    profile: getCachedUserProfile(),
    roles: [],
    permissions: [],
    activeTab: defaultTab,
    bootstrapped: false
  }),
  getters: {
    isLoggedIn: (state) => state.token.length > 0,
    displayName: (state) => state.profile?.nickName || state.profile?.userName || '智瞳篮途用户'
  },
  actions: {
    ensureSessionInvalidHandler() {
      if (sessionHandlerRegistered) {
        return
      }

      registerSessionInvalidHandler(() => {
        this.resetSession('session-invalidated')
      })
      registerSessionRefreshHandler((token) => {
        this.token = token
        this.bootstrapped = true
        connectSocket(token)
      })
      sessionHandlerRegistered = true
    },
    bootstrap(force = false) {
      this.ensureSessionInvalidHandler()

      if (this.bootstrapped && !force) {
        return
      }

      this.token = getToken()
      this.profile = getCachedUserProfile()
      this.bootstrapped = true

      if (this.token.length > 0 && shouldRefreshCachedProfile(this.profile)) {
        void this.fetchProfile().catch(() => undefined)
      }
    },
    setActiveTab(tab: AppTabKey) {
      this.activeTab = tab
    },
    async signIn(payload: LoginPayload) {
      this.ensureSessionInvalidHandler()

      const response = await loginByPassword(payload)
      this.token = response.token
      this.bootstrapped = true
      setToken(response.token)
      setRefreshToken(response.refreshToken)

      try {
        await this.fetchProfile()
      } catch (error) {
        this.resetSession('sign-in-profile-sync-failed')
        throw (error instanceof Error ? error : new Error('登录后同步资料失败，请重试'))
      }
    },
    async fetchProfile() {
      this.ensureSessionInvalidHandler()

      const response = await fetchUserInfo()
      let resolvedProfile = response.user

      try {
        const profileDetailResponse = await getUserProfile()
        resolvedProfile = mergeProfileDetail(response.user, profileDetailResponse.data)
      } catch {
        resolvedProfile = response.user
      }

      this.profile = resolvedProfile
      this.roles = response.roles || []
      this.permissions = response.permissions || []
      setCachedUserProfile(resolvedProfile)
      return response
    },
    async refreshCaptcha() {
      return fetchCaptchaImage()
    },
    async signOut() {
      try {
        if (this.token.length > 0) {
          await logout()
        }
      } finally {
        this.resetSession('sign-out')
      }
    },
    switchTab(tab: AppTabKey, path: string) {
      this.activeTab = tab
      uni.reLaunch({ url: path })
    },
    resetSession(reason = 'unknown') {
      console.warn(
        '[ballshow-mobile][auth]',
        `[session] resetSession reason=${reason} hasToken=${this.token.length > 0 ? '1' : '0'}`
      )
      this.token = ''
      this.profile = null
      this.roles = []
      this.permissions = []
      this.activeTab = defaultTab
      this.bootstrapped = false
      clearToken()
      clearRefreshToken()
      clearCachedUserProfile()
      // token 失效后必须断开 stomp，否则旧连接会继续用过期 Authorization，
      // 导致下次 ensureSocketConnected 复用旧 client 永远连不上。
      disconnectSocket(`auth.resetSession:${reason}`)
    }
  }
})
