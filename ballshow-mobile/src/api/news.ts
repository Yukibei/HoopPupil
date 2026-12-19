import { request, type ApiDataResponse, type ApiPagedResponse } from './http'
import type { CommunityPost } from './community'

export interface NewsRecord {
  id?: string | number
  newsId?: string | number
  news_id?: string | number
  title?: string
  newsType?: string
  news_type?: string
  content?: string
  summary?: string
  coverImg?: string
  cover_img?: string
  viewCount?: number
  view_count?: number
  teamName?: string
  team_name?: string
  publishedTime?: string
  publish_time?: string
  createTime?: string
  source?: string
  url?: string
  recordSource?: string
  record_source?: string
}

export interface NewsListQuery {
  pageNum?: number
  pageSize?: number
  title?: string
  newsType?: string
  teamId?: number | string
}

export interface NewsFeedResponse {
  items?: NewsRecord[]
  sources_status?: Record<string, unknown>
}

export const listNews = (query: NewsListQuery) =>
  request<ApiPagedResponse<NewsRecord>, NewsListQuery>({
    url: '/basketball/news/list',
    method: 'GET',
    data: query
  })

export const getNewsFeed = (limit = 12) =>
  request<ApiDataResponse<NewsFeedResponse>, { limit: number }>({
    url: '/basketball/news/feed',
    method: 'GET',
    data: {
      limit
    }
  })

export const getNews = (newsId: string | number) =>
  request<ApiDataResponse<NewsRecord>>({
    url: `/basketball/news/${newsId}`,
    method: 'GET'
  })

export const createNewsCommunityPost = (newsId: string | number) =>
  request<ApiDataResponse<CommunityPost>>({
    url: `/basketball/news/${newsId}/community/post`,
    method: 'POST'
  })

export const listRelatedNewsCommunityPosts = (
  newsId: string | number,
  limit = 3
) =>
  request<ApiDataResponse<CommunityPost[]>, { limit: number }>({
    url: `/basketball/news/${newsId}/community/posts`,
    method: 'GET',
    data: {
      limit
    }
  })
