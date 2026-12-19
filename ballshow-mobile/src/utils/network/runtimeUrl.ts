import { resolveRuntimePlatform } from '../platform.js'

const APP_PLUS_MEDIA_BLOCKED_HOSTS = ['lh3.googleusercontent.com'] as const

const isAbsoluteHttpUrl = (value: string) => value.startsWith('http://') || value.startsWith('https://')

const parseUrl = (value: string) => {
  try {
    return new URL(value)
  } catch {
    return null
  }
}

const matchesHost = (hostname: string, expectedHost: string) =>
  hostname === expectedHost || hostname.endsWith(`.${expectedHost}`)

const isAppPlusRuntime = () => resolveRuntimePlatform() === 'app-plus'

export const normalizeRuntimeUrl = (value: string) => value

export const shouldUseAppPlusMediaFallback = (value: string) => {
  if (!isAppPlusRuntime() || !isAbsoluteHttpUrl(value)) {
    return false
  }

  const url = parseUrl(value)

  if (!url) {
    return false
  }

  const hostname = url.hostname.toLowerCase()
  return APP_PLUS_MEDIA_BLOCKED_HOSTS.some((expectedHost) => matchesHost(hostname, expectedHost))
}
