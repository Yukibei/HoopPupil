const POST_IMAGE_FILES = [
  '3dd91dd7.jpg',
  '85564bd2.jpg',
  'a9c306ea.jpg',
  'b6093478.jpg',
  'OIP%20(1).webp',
  'OIP%20(10).webp',
  'OIP%20(11).webp',
  'OIP%20(12).webp',
  'OIP%20(13).webp',
  'OIP%20(14).webp',
  'OIP%20(2).webp',
  'OIP%20(3).webp',
  'OIP%20(4).webp',
  'OIP%20(5).webp',
  'OIP%20(6).webp',
  'OIP%20(7).webp',
  'OIP%20(8).webp',
  'OIP%20(9).webp',
  'OIP.webp',
  '%E4%B8%8B%E8%BD%BD%20(1).webp',
  '%E4%B8%8B%E8%BD%BD%20(2).webp',
  '%E4%B8%8B%E8%BD%BD%20(3).webp',
  '%E4%B8%8B%E8%BD%BD%20(4).webp',
  '%E4%B8%8B%E8%BD%BD%20(5).webp',
  '%E4%B8%8B%E8%BD%BD.webp'
]

const POST_IMAGE_PREFIX = '/\u5e16\u5b50\u56fe\u7247/'
const AVATAR_IMAGE_PREFIX = '/\u5934\u50cf\u56fe\u7247/'
const COMMUNITY_PUBLIC_PREFIXES = [POST_IMAGE_PREFIX, AVATAR_IMAGE_PREFIX]
const POST_IMAGE_FALLBACK_PATTERNS = [
  '/images/nba-logos/',
  'nba-logos/',
  '/\u7f8e\u804c\u7beenba\u7403\u961f\u961f\u5fbd\u6807\u5fd7/',
  '/profile/basketball/dm_20260313211557_',
  '/profile/basketball/dm_'
]

export function isCommunityPublicAssetPath(url = '') {
  return COMMUNITY_PUBLIC_PREFIXES.some((prefix) => String(url || '').startsWith(prefix))
}

export function isCommunityPostFallbackUrl(url = '') {
  const normalized = safeDecode(String(url || '')).toLowerCase()
  return POST_IMAGE_FALLBACK_PATTERNS.some((pattern) => normalized.includes(pattern))
}

export const isTeamLogoAttachmentUrl = isCommunityPostFallbackUrl

export function pickCommunityPostImage(seed = '') {
  const index = hashSeed(String(seed || 'community-post')) % POST_IMAGE_FILES.length
  return `${POST_IMAGE_PREFIX}${POST_IMAGE_FILES[index]}`
}

export function replaceCommunityPostImageUrl(url = '', seed = '') {
  return isCommunityPostFallbackUrl(url) ? pickCommunityPostImage(seed || url) : url
}

export function resolveCommunityAssetUrl(url = '', baseApi = '') {
  if (!url) return ''
  if (/^(https?:\/\/|blob:|data:)/i.test(url)) return url
  const normalizedUrl = replaceCommunityPostImageUrl(url, url)
  if (isCommunityPublicAssetPath(normalizedUrl)) return normalizedUrl
  return baseApi ? `${baseApi}${String(normalizedUrl).startsWith('/') ? '' : '/'}${normalizedUrl}` : normalizedUrl
}

function hashSeed(value = '') {
  let hash = 0
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0
  }
  return hash
}

function safeDecode(value = '') {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
