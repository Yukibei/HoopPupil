import type { CommunityAttachment, CommunityComment, CommunityPost } from '../../api/community'

export const communityImageUploadExtensions: ReadonlyArray<string> = ['jpg', 'jpeg', 'png', 'webp']
export const communityVideoUploadExtensions: ReadonlyArray<string> = ['mp4', 'mov']

const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp']
const videoExtensions = ['mp4', 'mov', 'avi', 'm4v', 'webm']

export interface NormalizedAttachment {
  url: string
  thumbnailUrl: string
  name: string
  type: 'image' | 'video' | 'unknown'
}

export interface NormalizedCommunityPost {
  postId: string
  userId: string
  nickName: string
  avatar: string
  content: string
  createTime: string
  likeCount: number
  commentCount: number
  liked: boolean
  attachments: NormalizedAttachment[]
}

export interface NormalizedCommunityComment {
  commentId: string
  postId: string
  userId: string
  parentId: string
  nickName: string
  avatar: string
  content: string
  createTime: string
  likeCount: number
  liked: boolean
  attachments: NormalizedAttachment[]
}

export const normalizeCommunityPost = (post: CommunityPost): NormalizedCommunityPost => ({
  postId: String(post.postId),
  userId: String(post.userId ?? ''),
  nickName: post.nickName || '匿名用户',
  avatar: post.avatar || '',
  content: post.content || '',
  createTime: formatDateTime(post.createTime),
  likeCount: Number(post.likeCount || 0),
  commentCount: Number(post.commentCount || 0),
  liked: Boolean(post.liked),
  attachments: normalizeCommunityAttachments(post)
})

export const normalizeCommunityComment = (
  comment: CommunityComment
): NormalizedCommunityComment => ({
  commentId: String(comment.commentId),
  postId: String(comment.postId),
  userId: String(comment.userId ?? ''),
  parentId: String(comment.parentId ?? ''),
  nickName: comment.nickName || '匿名用户',
  avatar: comment.avatar || '',
  content: comment.content || '',
  createTime: formatDateTime(comment.createTime),
  likeCount: Number(comment.likeCount || 0),
  liked: Boolean(comment.liked),
  attachments: normalizeCommunityAttachments(comment)
})

export const normalizeCommunityAttachments = (post: Pick<CommunityPost | CommunityComment, 'attachments' | 'mediaUrls'>) => {
  const backendAttachments = Array.isArray(post.attachments) ? post.attachments : []
  if (backendAttachments.length > 0) {
    return backendAttachments.map(normalizeAttachment).filter(Boolean) as NormalizedAttachment[]
  }

  return parseMediaUrls(post.mediaUrls)
    .map((url) => normalizeAttachment({ url }))
    .filter(Boolean) as NormalizedAttachment[]
}

export const toPostMediaUrlsJson = (attachments: NormalizedAttachment[]) => {
  const urls = attachments.map((item) => item.url).filter(Boolean)
  return urls.length > 0 ? JSON.stringify(urls) : ''
}

const normalizeAttachment = (attachment: CommunityAttachment) => {
  if (!attachment.url) {
    return null
  }

  const type = inferAttachmentType(attachment.url, attachment.fileType)

  return {
    url: attachment.url,
    thumbnailUrl: attachment.thumbnailUrl || attachment.url,
    name: attachment.fileName || attachment.name || attachment.url.split('/').pop() || 'attachment',
    type
  }
}

const parseMediaUrls = (mediaUrls: string | string[] | undefined): string[] => {
  if (!mediaUrls) {
    return []
  }

  if (Array.isArray(mediaUrls)) {
    return mediaUrls.filter(Boolean)
  }

  try {
    const parsed = JSON.parse(mediaUrls)
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return mediaUrls
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }
}

const inferAttachmentType = (url: string, rawType?: string): 'image' | 'video' | 'unknown' => {
  if (rawType === 'image' || rawType === 'video') {
    return rawType
  }

  const extension = url.split('?')[0].split('#')[0].split('.').pop()?.toLowerCase() || ''
  if (imageExtensions.includes(extension)) {
    return 'image'
  }

  if (videoExtensions.includes(extension)) {
    return 'video'
  }

  return 'unknown'
}

const formatDateTime = (value?: string): string => {
  if (!value) {
    return '暂无时间'
  }

  return String(value).replace('T', ' ').slice(0, 16)
}
