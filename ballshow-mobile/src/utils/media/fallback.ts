import { appMediaFallback } from '../brand'

const APP_MEDIA_FALLBACK_MARKERS = ['media-fallback-app', 'media-fallback.svg', 'media-fallback.'] as const

export const isAppMediaFallbackUrl = (value?: string | null) => {
  const normalizedValue = typeof value === 'string' ? value.trim() : ''

  if (normalizedValue.length === 0) {
    return false
  }

  if (normalizedValue === appMediaFallback) {
    return true
  }

  return APP_MEDIA_FALLBACK_MARKERS.some((marker) => normalizedValue.includes(marker))
}
