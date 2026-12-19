import { replaceCommunityPostImageUrl } from './communityPostImagePool.js'

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp']
const VIDEO_EXTENSIONS = ['mp4', 'mov', 'avi', 'm4v', 'webm']

function parseMediaUrls(mediaUrls) {
  if (!mediaUrls) return []
  if (Array.isArray(mediaUrls)) return mediaUrls.filter(Boolean)
  if (typeof mediaUrls !== 'string') return []
  try {
    const parsed = JSON.parse(mediaUrls)
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return mediaUrls.split(',').map((item) => item.trim()).filter(Boolean)
  }
}

function getExtension(url = '') {
  const cleanUrl = String(url).split('?')[0].split('#')[0]
  const index = cleanUrl.lastIndexOf('.')
  if (index < 0) return ''
  return cleanUrl.slice(index + 1).toLowerCase()
}

export function inferAttachmentType(url = '') {
  const extension = getExtension(url)
  if (IMAGE_EXTENSIONS.includes(extension)) return 'image'
  if (VIDEO_EXTENSIONS.includes(extension)) return 'video'
  return 'unknown'
}

function normalizeAttachment(item, seed = '') {
  if (!item?.url) return null
  const resolvedUrl = replaceCommunityPostImageUrl(item.url, seed || item.url)
  const resolvedThumbnail = replaceCommunityPostImageUrl(item.thumbnailUrl || '', `${seed || item.url}:thumbnail`) || resolvedUrl
  const type = item.fileType || inferAttachmentType(resolvedUrl)
  return {
    url: resolvedUrl,
    thumbnailUrl: resolvedThumbnail,
    name: item.fileName || item.name || resolvedUrl.split('/').pop() || 'attachment',
    type
  }
}

export function normalizeCommunityAttachments(post) {
  const seedBase = [
    post?.postId,
    post?.id,
    post?.userId,
    post?.createTime,
    post?.content
  ].filter(Boolean).join(':') || 'community-post'
  const backendAttachments = Array.isArray(post?.attachments) ? post.attachments : []
  if (backendAttachments.length) {
    return backendAttachments.map((item, index) => normalizeAttachment(item, `${seedBase}:${index}`)).filter(Boolean)
  }
  return parseMediaUrls(post?.mediaUrls)
    .map((url, index) => normalizeAttachment({ url }, `${seedBase}:${index}`))
    .filter(Boolean)
}

export function toPostMediaUrlsJson(attachments = []) {
  const urls = attachments.map((item) => item?.url).filter(Boolean)
  return urls.length ? JSON.stringify(urls) : ''
}
