import { request, type ApiDataResponse } from '../http'

export interface CommunityGameBoxScorePlayer {
  playerId?: string
  playerName?: string
  playerNameZh?: string
  avatarUrl?: string
  teamId?: number | string
  teamAbbr?: string
  min?: string
  pts?: number | string
  reb?: number | string
  ast?: number | string
  stl?: number | string
  blk?: number | string
}

export interface CommunityGameBoxScore {
  gameId?: string
  players?: CommunityGameBoxScorePlayer[]
}

export interface CommunityGameRatingStats {
  avgScore?: number | string
  ratingCount?: number | string
}

export interface CommunityGamePlayerHotComment {
  authorName?: string
  comment?: string
  createTime?: string
}

export interface CommunityGamePlayerRatingStats {
  playerId?: string | number
  playerName?: string
  avgScore?: number | string
  ratingCount?: number | string
  hotComment?: CommunityGamePlayerHotComment
}

export interface CommunityGamePlayerRatingRecord {
  id?: string | number
  gameId?: string
  playerId?: string | number
  playerName?: string
  userId?: string | number
  score?: number | string
  comment?: string
  createTime?: string
}

export interface CommunityGamePlayerReview {
  id?: string | number
  playerId?: string | number
  playerName?: string
  userId?: string | number
  score?: number | string
  comment?: string
  createTime?: string
  authorName?: string
  authorAvatar?: string
}

export interface SubmitCommunityGamePlayerRatingPayload {
  score: number
  comment?: string
  playerName?: string
}

export interface CommunityGamePlayerDiscussionPost {
  postId?: string | number
  userId?: string | number
  nickName?: string
  avatar?: string
  content?: string
  createTime?: string
  likeCount?: number
  commentCount?: number
  liked?: boolean
  attachments?: import('./post').CommunityAttachment[]
}

export const getCommunityGameBoxScore = (gameId: string | number) =>
  request<ApiDataResponse<CommunityGameBoxScore>>({
    url: `/community/game/${gameId}/boxscore`,
    method: 'GET'
  })

export const getCommunityGameRatingStats = (gameId: string | number) =>
  request<ApiDataResponse<CommunityGameRatingStats>>({
    url: `/community/game/${gameId}/rating-stats`,
    method: 'GET'
  })

export const getCommunityGamePlayerRatingStats = (gameId: string | number) =>
  request<ApiDataResponse<CommunityGamePlayerRatingStats[]>>({
    url: `/community/game/${gameId}/player-rating-stats`,
    method: 'GET'
  })

export const getCommunityGameMyPlayerRatings = (gameId: string | number) =>
  request<ApiDataResponse<CommunityGamePlayerRatingRecord[]>>({
    url: `/community/game/${gameId}/my-player-ratings`,
    method: 'GET'
  })

export const getCommunityGamePlayerReviews = (
  gameId: string | number,
  playerId: string | number
) =>
  request<ApiDataResponse<CommunityGamePlayerReview[]>>({
    url: `/community/game/${gameId}/player/${playerId}/reviews`,
    method: 'GET'
  })

export const ensureCommunityGamePlayerDiscussionPost = (
  gameId: string | number,
  playerId: string | number,
  payload?: { playerName?: string }
) =>
  request<ApiDataResponse<CommunityGamePlayerDiscussionPost>, { playerName?: string }>({
    url: `/community/game/${gameId}/player/${playerId}/discussion-post`,
    method: 'POST',
    data: payload || {}
  })

export const submitCommunityGamePlayerRating = (
  gameId: string | number,
  playerId: string | number,
  payload: SubmitCommunityGamePlayerRatingPayload
) =>
  request<ApiDataResponse<unknown>, SubmitCommunityGamePlayerRatingPayload>({
    url: `/community/game/${gameId}/player/${playerId}/rate`,
    method: 'POST',
    data: payload
  })
