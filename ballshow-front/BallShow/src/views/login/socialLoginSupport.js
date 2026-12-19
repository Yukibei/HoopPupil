export const SOCIAL_LOGIN_SUCCESS = 'SOCIAL_LOGIN_SUCCESS'
export const SOCIAL_AUTH_SUCCESS = 'SOCIAL_AUTH_SUCCESS'

const SOCIAL_MESSAGE_TYPES = new Set([
  SOCIAL_LOGIN_SUCCESS,
  SOCIAL_AUTH_SUCCESS
])

export function parseSocialAllowedOrigins(rawOrigins) {
  return String(rawOrigins || '')
    .split(',')
    .map(item => item.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean)
}

export function isAllowedSocialOrigin(origin, allowedOrigins, currentOrigin) {
  if (!origin) return false
  if (!allowedOrigins.length) {
    return origin === currentOrigin
  }
  return allowedOrigins.includes(origin) || origin === currentOrigin
}

export function isSocialMessageType(type) {
  return SOCIAL_MESSAGE_TYPES.has(type)
}

export function shouldCancelSocialPopup({ hasPending, isFinalizing = false }) {
  return Boolean(hasPending) && !isFinalizing
}
