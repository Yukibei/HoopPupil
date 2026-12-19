import type { NormalizedCommunityPost } from './community'
import { toNewsParagraphs, type NormalizedNewsItem } from './news'

const NEWS_COMMUNITY_DRAFT_KEY = 'BallShow-Mobile-News-Community-Draft'
const NEWS_POST_CONTENT_LIMIT = 1800
const RELATED_POST_LIMIT = 3
const keywordSplitPattern = /[\s,，.。!！?？:：;；/\\|｜\-—_【】()[\]<>《》]+/
const ignoredKeywords = new Set(['nba', '资讯', '比赛', '赛前', '赛后', '球队', 'BallShow'])

export interface NewsCommunityDraft {
  newsId: string
  title: string
  content: string
  coverImg: string
  teamName: string
  sourceLabel: string
  url: string
  createdAt: number
}

export const createNewsCommunityDraft = (news: NormalizedNewsItem): NewsCommunityDraft => ({
  newsId: news.newsId,
  title: news.title,
  content: buildNewsPostContent(news),
  coverImg: news.coverImg,
  teamName: news.teamName,
  sourceLabel: news.sourceLabel,
  url: news.url,
  createdAt: Date.now()
})

export const saveNewsCommunityDraft = (draft: NewsCommunityDraft) => {
  uni.setStorageSync(NEWS_COMMUNITY_DRAFT_KEY, draft)
}

export const consumeNewsCommunityDraft = (newsId?: string): NewsCommunityDraft | null => {
  const draft = uni.getStorageSync(NEWS_COMMUNITY_DRAFT_KEY) as NewsCommunityDraft | undefined

  if (!draft) {
    return null
  }

  if (newsId && String(draft.newsId) !== String(newsId)) {
    return null
  }

  uni.removeStorageSync(NEWS_COMMUNITY_DRAFT_KEY)
  return draft
}

export const findRelatedCommunityPosts = (
  news: NormalizedNewsItem,
  posts: NormalizedCommunityPost[]
): NormalizedCommunityPost[] => {
  const keywords = extractNewsKeywords(news)

  if (keywords.length === 0) {
    return []
  }

  return posts
    .map((post) => ({
      post,
      score: calculatePostRelationScore(post, keywords)
    }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, RELATED_POST_LIMIT)
    .map((item) => item.post)
}

const buildNewsPostContent = (news: NormalizedNewsItem): string => {
  const summary = news.summary.trim()
  const contentPreview = toNewsParagraphs(news.content).slice(0, 2).join('\n\n')

  const sections = [
    `【资讯转帖】${news.title}`,
    summary || contentPreview,
    news.teamName ? `相关球队：${news.teamName}` : '',
    news.sourceLabel ? `资讯来源：${news.sourceLabel}` : '',
    news.url ? `原文链接：${news.url}` : ''
  ].filter(Boolean)

  return truncateText(sections.join('\n\n'), NEWS_POST_CONTENT_LIMIT)
}

const extractNewsKeywords = (news: NormalizedNewsItem): string[] => {
  const candidates = [
    news.teamName,
    ...splitKeywords(news.title),
    ...splitKeywords(news.summary).slice(0, 3)
  ]

  return Array.from(
    new Set(
      candidates
        .map((item) => item.trim())
        .filter((item) => item.length >= 2)
        .filter((item) => !ignoredKeywords.has(item))
    )
  ).slice(0, 6)
}

const splitKeywords = (value: string): string[] => {
  return value
    .split(keywordSplitPattern)
    .map((item) => item.trim())
    .filter(Boolean)
}

const calculatePostRelationScore = (
  post: NormalizedCommunityPost,
  keywords: string[]
): number => {
  const content = post.content.toLowerCase()
  let score = 0

  for (const keyword of keywords) {
    const normalizedKeyword = keyword.toLowerCase()
    if (!content.includes(normalizedKeyword)) {
      continue
    }

    score += normalizedKeyword.length >= 4 ? 4 : 2
  }

  return score + post.likeCount * 0.05 + post.commentCount * 0.08
}

const truncateText = (value: string, limit: number): string => {
  if (value.length <= limit) {
    return value
  }

  return `${value.slice(0, limit - 3)}...`
}
