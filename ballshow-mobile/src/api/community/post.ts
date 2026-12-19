import { request, uploadFile, type ApiBasicResponse, type ApiDataResponse, type ApiPagedResponse } from '../http'

export interface CommunityAttachment {
  fileId?: number | string
  url?: string
  thumbnailUrl?: string
  fileName?: string
  name?: string
  fileType?: string
  fileSize?: number
  contentType?: string
}

export interface CommunityPost {
  postId: number | string
  userId?: number | string
  nickName?: string
  avatar?: string
  content?: string
  createTime?: string
  likeCount?: number
  commentCount?: number
  liked?: boolean
  mediaUrls?: string | string[]
  attachments?: CommunityAttachment[]
}

export interface CommunityComment {
  commentId: number | string
  postId: number | string
  userId?: number | string
  parentId?: number | string
  nickName?: string
  avatar?: string
  content?: string
  createTime?: string
  likeCount?: number
  liked?: boolean
  mediaUrls?: string | string[]
  attachments?: CommunityAttachment[]
}

interface UploadAttachmentResponse extends ApiBasicResponse {
  data: CommunityAttachment
}

export interface CommunityFavorite {
  id?: number | string
  userId?: number | string
  targetType?: string
  targetId?: number | string
  targetContent?: string
  targetUserId?: number | string
  targetUserName?: string
  targetUserAvatar?: string
  extraData?: string
  createTime?: string
}

export interface CommunityPostQuery {
  pageNum?: number
  pageSize?: number
  userId?: number | string
  postType?: string | number
  postCategory?: string
  relatedGameId?: number | string
}

export interface CommunityCommentQuery {
  pageNum?: number
  pageSize?: number
  postId?: number | string
  parentId?: number | string
}

export interface CreateCommunityPostPayload {
  content: string
  postType: 'text' | 'image' | 'video'
  postCategory: 'realtime'
  mediaUrls?: string
  relatedGameId?: string | number
}

export interface CreateCommunityCommentPayload {
  postId: number | string
  content: string
  parentId?: number | string
  mediaUrls?: string
}

export type CommunityLikeTargetType = 'post' | 'comment' | 'video'

export interface CommunityLikeToggleResponse extends ApiBasicResponse {
  liked?: boolean
}

export type CommunityFavoriteTargetType = 'post' | 'comment' | 'user'

const buildFavoriteQuery = (params: Record<string, string | number | undefined>) => {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && String(value).length > 0)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&')

  return query.length > 0 ? `?${query}` : ''
}

export const listCommunityPosts = (query: CommunityPostQuery) =>
  request<ApiPagedResponse<CommunityPost>, CommunityPostQuery>({
    url: '/community/post/list',
    method: 'GET',
    data: query
  })

export const getCommunityPost = (postId: string | number) =>
  request<ApiDataResponse<CommunityPost>>({
    url: `/community/post/${postId}`,
    method: 'GET'
  })

export const createCommunityPost = (payload: CreateCommunityPostPayload) =>
  request<ApiBasicResponse, CreateCommunityPostPayload>({
    url: '/community/post',
    method: 'POST',
    data: payload,
    successCodes: [200, 201]
  })

export const uploadCommunityAttachment = (filePath: string) =>
  uploadFile<UploadAttachmentResponse>({
    url: '/community/post/attachment/upload',
    filePath,
    // Keep this field name aligned with BballPostController#uploadAttachment(@RequestParam("file")).
    name: 'file'
  })

export const listCommunityComments = (query: CommunityCommentQuery) =>
  request<ApiPagedResponse<CommunityComment>, CommunityCommentQuery>({
    url: '/community/comment/list',
    method: 'GET',
    data: query
  })

export const createCommunityComment = (payload: CreateCommunityCommentPayload) =>
  request<ApiBasicResponse, CreateCommunityCommentPayload>({
    url: '/community/comment',
    method: 'POST',
    data: payload
  })

export const toggleCommunityLike = (
  targetType: CommunityLikeTargetType,
  targetId: string | number
) =>
  request<CommunityLikeToggleResponse>({
    url: `/community/like/${targetType}/${targetId}`,
    method: 'POST'
  })

export const toggleCommunityFavorite = (
  targetType: CommunityFavoriteTargetType,
  targetId: string | number,
  payload?: {
    targetContent?: string
    targetUserId?: string | number
    targetUserName?: string
    targetUserAvatar?: string
  }
) =>
  request<ApiDataResponse<boolean>>({
    url: `/community/favorite/${targetType}/${targetId}${buildFavoriteQuery({
      targetContent: payload?.targetContent,
      targetUserId: payload?.targetUserId,
      targetUserName: payload?.targetUserName,
      targetUserAvatar: payload?.targetUserAvatar
    })}`,
    method: 'POST'
  })

export const listCommunityFavorites = (targetType?: CommunityFavoriteTargetType) =>
  request<ApiDataResponse<CommunityFavorite[]>>({
    url: `/community/favorite/list${buildFavoriteQuery({ targetType })}`,
    method: 'GET'
  })

export const checkCommunityFavorite = (
  targetType: CommunityFavoriteTargetType,
  targetId: string | number
) =>
  request<ApiDataResponse<boolean>>({
    url: `/community/favorite/check/${targetType}/${targetId}`,
    method: 'GET'
  })
