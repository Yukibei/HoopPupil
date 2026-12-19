import { getResourceUrl } from '@/utils/common'

const INLINE_URL_RE = /^(blob:|data:)/i
const OSS_BASE_URL = 'https://ballshow.oss-cn-beijing.aliyuncs.com'
const OSS_HOST = 'ballshow.oss-cn-beijing.aliyuncs.com'
const BARE_UPLOAD_FILE_RE = /^\d{14}[A-Z]\d+\.[a-z0-9]+$/i
const UPLOAD_PATH_RE = /(\/upload\/\d{4}\/\d{2}\/\d{2}\/(\d{14}[A-Z]\d+\.[a-z0-9]+))(?=[?#]|$)/i

function decodeResourceParam(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function extractUploadFileName(rawUrl: string): string {
  if (!rawUrl) return ''

  const directMatch = rawUrl.match(UPLOAD_PATH_RE)
  if (directMatch?.[2]) return directMatch[2]

  const resourceMatch = rawUrl.match(/[?&]resource=([^&#]+)/)
  if (resourceMatch?.[1]) {
    const resource = decodeResourceParam(resourceMatch[1])
    const nestedMatch = resource.match(UPLOAD_PATH_RE)
    if (nestedMatch?.[2]) return nestedMatch[2]
  }

  try {
    const parsed = new URL(rawUrl, window.location.origin)
    const resource = parsed.searchParams.get('resource')
    if (resource) {
      const decoded = decodeResourceParam(resource)
      const nestedMatch = decoded.match(UPLOAD_PATH_RE)
      if (nestedMatch?.[2]) return nestedMatch[2]
    }
    const pathMatch = `${parsed.pathname}${parsed.search}${parsed.hash}`.match(UPLOAD_PATH_RE)
    if (pathMatch?.[2]) return pathMatch[2]
  } catch {
    return ''
  }

  return ''
}

function extractProfilePath(rawUrl: string): string {
  if (!rawUrl) return ''
  if (rawUrl.startsWith('/profile/')) return rawUrl
  if (rawUrl.startsWith('profile/')) return `/${rawUrl}`
  if (rawUrl.startsWith('/dev-api/profile/')) return rawUrl.replace(/^\/dev-api/, '')

  const resourceMatch = rawUrl.match(/[?&]resource=([^&#]+)/)
  if (resourceMatch?.[1]) {
    const resource = decodeResourceParam(resourceMatch[1])
    if (resource.startsWith('/profile/')) return resource
  }

  try {
    const parsed = new URL(rawUrl, window.location.origin)
    const resource = parsed.searchParams.get('resource')
    if (resource) {
      const decoded = decodeResourceParam(resource)
      if (decoded.startsWith('/profile/')) return decoded
    }
    if (parsed.pathname.startsWith('/dev-api/profile/')) {
      return parsed.pathname.replace(/^\/dev-api/, '')
    }
    if (parsed.pathname.startsWith('/profile/')) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`
    }
  } catch {
    return ''
  }

  return ''
}

function isBareUploadFilename(rawUrl: string): boolean {
  return BARE_UPLOAD_FILE_RE.test(rawUrl)
}

function buildOssUrlFromFilename(fileName: string): string {
  if (!isBareUploadFilename(fileName)) return ''
  const year = fileName.slice(0, 4)
  const month = fileName.slice(4, 6)
  const day = fileName.slice(6, 8)
  return `${OSS_BASE_URL}/upload/${year}/${month}/${day}/${fileName}`
}

export function normalizePortraitValue(rawUrl?: string | null): string {
  const value = rawUrl?.trim() || ''
  if (!value || INLINE_URL_RE.test(value)) return value

  const uploadFileName = extractUploadFileName(value)
  if (uploadFileName) return uploadFileName

  const profilePath = extractProfilePath(value)
  if (profilePath) return profilePath

  return value
}

export function resolvePortraitAssetUrl(rawUrl?: string | null): string {
  const value = normalizePortraitValue(rawUrl)
  if (!value || INLINE_URL_RE.test(value)) return value
  if (isBareUploadFilename(value)) return buildOssUrlFromFilename(value)
  if (value.startsWith('/profile/') || value.startsWith('/dev-api/')) return value
  if (/^https?:\/\//i.test(value)) return value
  return getResourceUrl(value)
}

export function resolvePortraitClothUrl(rawUrl?: string | null): string {
  const assetUrl = resolvePortraitAssetUrl(rawUrl)
  if (!assetUrl) return ''
  if (/^(blob:|data:)/i.test(assetUrl)) return assetUrl
  if (!/^https?:\/\//i.test(assetUrl)) return assetUrl
  try {
    const parsed = new URL(assetUrl)
    if (parsed.host === OSS_HOST) {
      return `/oss-proxy${parsed.pathname}${parsed.search}${parsed.hash}`
    }
  } catch {
    return assetUrl
  }
  return assetUrl
}

export function pickPortraitPersistValue(payload?: { fileName?: string; url?: string } | null): string {
  const fileName = normalizePortraitValue(payload?.fileName || '')
  const url = normalizePortraitValue(payload?.url || '')
  if (fileName && !isBareUploadFilename(fileName)) return fileName
  if (url) return url
  return fileName
}
