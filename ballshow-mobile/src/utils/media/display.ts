import { appMediaFallback } from '../brand'
import { runtimeEnv } from '../env'
import { normalizeRuntimeUrl, shouldUseAppPlusMediaFallback } from '../network/runtimeUrl'
import { resolveRuntimePlatform } from '../platform'
import { withLocalAssetVersion } from './localAsset'
import { isNativeLocalMediaPath, isWebSafeLocalMediaPath } from './localPath'

const LOCAL_IMAGE_PREFIXES = ['/', './', '../'] as const
const BALLSHOW_OSS_HOST = 'ballshow.oss-cn-beijing.aliyuncs.com'
const BALLSHOW_OSS_PREFIXES = [
  'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/',
  'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/img/'
] as const

const resolveApiBasePathname = (value: string) => {
  if (!value) {
    return ''
  }

  if (value.startsWith('/')) {
    return value.replace(/\/+$/, '')
  }

  try {
    return new URL(value).pathname.replace(/\/+$/, '')
  } catch {
    return ''
  }
}

const resolveHostname = (value: string) => {
  try {
    return new URL(value).hostname.toLowerCase()
  } catch {
    return ''
  }
}

const isBallshowOssAsset = (value: string) =>
  BALLSHOW_OSS_PREFIXES.some((prefix) => value.startsWith(prefix))

const allowedMiniProgramHosts = new Set(
  ['hooppupil.me', 'api.hooppupil.me', BALLSHOW_OSS_HOST, resolveHostname(runtimeEnv.apiBaseUrl)].filter(
    (item) => item.length > 0
  )
)

const isAllowedMiniProgramRemoteHost = (hostname: string) =>
  Array.from(allowedMiniProgramHosts).some((item) => hostname === item || hostname.endsWith(`.${item}`))

export const resolveDisplayImageUrl = (value?: string | null, fallback = appMediaFallback) => {
  const fallbackImage = withLocalAssetVersion(fallback || appMediaFallback)
  const normalizedValue = typeof value === 'string' ? value.trim() : ''
  const normalizedApiBaseUrl = runtimeEnv.apiBaseUrl.replace(/\/+$/, '')
  const normalizedApiBasePath = resolveApiBasePathname(normalizedApiBaseUrl)

  if (normalizedValue.length === 0) {
    return fallbackImage
  }

  if (normalizedValue.startsWith('http://') || normalizedValue.startsWith('https://')) {
    const resolvedUrl = normalizeRuntimeUrl(normalizedValue)

    if (isBallshowOssAsset(resolvedUrl)) {
      return withLocalAssetVersion(resolvedUrl)
    }

    if (shouldUseAppPlusMediaFallback(resolvedUrl)) {
      return fallbackImage
    }

    const platform = resolveRuntimePlatform()
    const hostname = resolveHostname(resolvedUrl)

    if (platform !== 'mp-weixin') {
      return resolvedUrl
    }

    return isAllowedMiniProgramRemoteHost(hostname) ? resolvedUrl : fallbackImage
  }

  if (isNativeLocalMediaPath(normalizedValue)) {
    if (resolveRuntimePlatform() === 'h5' && !isWebSafeLocalMediaPath(normalizedValue)) {
      return fallbackImage
    }

    return normalizedValue
  }

  if (normalizedValue.startsWith('./') || normalizedValue.startsWith('../')) {
    return normalizedValue
  }

  if (normalizedValue.startsWith('/court/')) {
    return `/static${normalizedValue}`
  }

  if (normalizedValue.startsWith('/')) {
    if (
      normalizedApiBasePath &&
      (normalizedValue === normalizedApiBasePath || normalizedValue.startsWith(`${normalizedApiBasePath}/`))
    ) {
      return normalizeRuntimeUrl(normalizedValue)
    }

    return normalizeRuntimeUrl(`${normalizedApiBaseUrl}${normalizedValue}`)
  }

  if (!LOCAL_IMAGE_PREFIXES.some((prefix) => normalizedValue.startsWith(prefix))) {
    return normalizeRuntimeUrl(`${normalizedApiBaseUrl}/${normalizedValue}`)
  }

  return normalizedValue
}
