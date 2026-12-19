import type { UserProfile } from '../api/account/index.js'

const TOKEN_KEY = 'Admin-Token'
const REFRESH_TOKEN_KEY = 'BallShow-Mobile-Refresh-Token'
const USER_PROFILE_KEY = 'BallShow-Mobile-Profile'
const NOTIFICATION_PREFERENCE_KEY = 'BallShow-Mobile-Notification-Preference'

export interface NotificationPreference {
  recommend: boolean
  analysis: boolean
}

const DEFAULT_NOTIFICATION_PREFERENCE: NotificationPreference = {
  recommend: true,
  analysis: true
}

export const getToken = (): string => {
  const token = uni.getStorageSync(TOKEN_KEY) as string | undefined
  return token ?? ''
}

export const setToken = (token: string) => {
  uni.setStorageSync(TOKEN_KEY, token)
}

export const clearToken = () => {
  uni.removeStorageSync(TOKEN_KEY)
}

export const getRefreshToken = (): string => {
  const token = uni.getStorageSync(REFRESH_TOKEN_KEY) as string | undefined
  return token ?? ''
}

export const setRefreshToken = (token: string) => {
  uni.setStorageSync(REFRESH_TOKEN_KEY, token)
}

export const clearRefreshToken = () => {
  uni.removeStorageSync(REFRESH_TOKEN_KEY)
}

export const getCachedUserProfile = (): UserProfile | null => {
  const profile = uni.getStorageSync(USER_PROFILE_KEY) as UserProfile | undefined
  return profile ?? null
}

export const setCachedUserProfile = (profile: UserProfile) => {
  uni.setStorageSync(USER_PROFILE_KEY, profile)
}

export const clearCachedUserProfile = () => {
  uni.removeStorageSync(USER_PROFILE_KEY)
}

export const getNotificationPreference = (): NotificationPreference => {
  const stored = uni.getStorageSync(NOTIFICATION_PREFERENCE_KEY) as Partial<NotificationPreference> | undefined

  return {
    recommend:
      typeof stored?.recommend === 'boolean'
        ? stored.recommend
        : DEFAULT_NOTIFICATION_PREFERENCE.recommend,
    analysis:
      typeof stored?.analysis === 'boolean'
        ? stored.analysis
        : DEFAULT_NOTIFICATION_PREFERENCE.analysis
  }
}

export const setNotificationPreference = (preference: NotificationPreference) => {
  uni.setStorageSync(NOTIFICATION_PREFERENCE_KEY, preference)
}
