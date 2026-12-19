import { runtimeEnv } from '../env.js'
import { isNativeLocalMediaPath } from '../media/localPath.js'
import { normalizeRuntimeUrl } from '../network/runtimeUrl.js'

const LEGACY_PROFILE_PREFIXES = ['/gallery/', '/avatar/', '/upload/'] as const

const normalizeLegacyMediaPath = (url: string) => {
  if (url.startsWith('/profile/')) {
    return url
  }

  if (LEGACY_PROFILE_PREFIXES.some((prefix) => url.startsWith(prefix))) {
    return `/profile${url}`
  }

  return url
}

const joinWithApiBase = (apiBaseUrl: string, url: string) => {
  const normalizedBase = apiBaseUrl.replace(/\/+$/, '')
  const normalizedUrl = normalizeLegacyMediaPath(url)

  if (normalizedBase.startsWith('/') && normalizedUrl.startsWith(`${normalizedBase}/`)) {
    return normalizedUrl
  }

  if (normalizedUrl.startsWith('/')) {
    return `${normalizedBase}${normalizedUrl}`
  }

  return `${normalizedBase}/${normalizedUrl}`
}

export const resolveAiMediaUrl = (value: unknown): string => {
  if (value === null || value === undefined || value === '') {
    return ''
  }

  const url = String(value)
  if (!url) {
    return ''
  }

  if (url.startsWith('http://') || url.startsWith('https://')) {
    return normalizeRuntimeUrl(url)
  }

  if (isNativeLocalMediaPath(url)) {
    return url
  }

  const apiBaseUrl = runtimeEnv.apiBaseUrl
  return normalizeRuntimeUrl(joinWithApiBase(apiBaseUrl, url))
}
