import { request, type ApiBasicResponse, type ApiDataResponse } from '../http'

export interface FollowRelation {
  followId?: number | string
  followerId?: number | string
  followeeId?: number | string
  createTime?: string
  followeeNickName?: string
  followeeAvatar?: string
  followerNickName?: string
  followerAvatar?: string
}

export interface FollowStatsResponse extends ApiBasicResponse {
  followingCount?: number
  followerCount?: number
  isFollowing?: boolean
}

export interface ToggleFollowResponse extends ApiBasicResponse {
  followed?: boolean
}

export const toggleCommunityFollow = (userId: string | number) =>
  request<ToggleFollowResponse>({
    url: `/community/follow/${userId}`,
    method: 'POST'
  })

export const getCommunityFollowStats = (userId: string | number) =>
  request<FollowStatsResponse>({
    url: `/community/follow/count/${userId}`,
    method: 'GET'
  })

export const listCommunityFollowing = () =>
  request<ApiDataResponse<FollowRelation[]>>({
    url: '/community/follow/following',
    method: 'GET'
  })

export const listCommunityFollowers = () =>
  request<ApiDataResponse<FollowRelation[]>>({
    url: '/community/follow/followers',
    method: 'GET'
  })
