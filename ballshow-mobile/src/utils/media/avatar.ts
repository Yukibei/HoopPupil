import { resolveDisplayImageUrl } from './display'

const LEGACY_DEFAULT_AVATAR_PATTERNS = [
  '/static/auth/user.png',
  '/static/auth/user.svg',
  '/auth/user.png',
  '/auth/user.svg',
  '/assets/images/profile.jpg',
  '/static/img/profile.jpg',
  '/profile/avatar/profile.jpg',
  '/profile/avatar/default.jpg',
  '/profile/avatar/default.png',
  '/profile/avatar/default.svg',
  '/profile/avatar/user.png',
  '/profile/avatar/user.svg'
] as const

const isLegacyDefaultAvatar = (value: string) => {
  const normalizedValue = value.trim().toLowerCase().split('?')[0]
  return LEGACY_DEFAULT_AVATAR_PATTERNS.some((pattern) => normalizedValue.endsWith(pattern))
}

export const resolveUserAvatarUrl = (value?: string | null, fallback = '') => {
  const rawValue = typeof value === 'string' ? value.trim() : ''

  if (!rawValue || isLegacyDefaultAvatar(rawValue)) {
    return fallback
  }

  const resolvedUrl = resolveDisplayImageUrl(rawValue, fallback)
  return resolvedUrl && isLegacyDefaultAvatar(resolvedUrl) ? fallback : resolvedUrl
}
