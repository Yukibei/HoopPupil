import type { NewsRecord } from '../../api/news'

const sourceLabelMap: Record<string, string> = {
  nba_cdn: 'NBA 官方',
  nba_schedule: 'NBA 赛程',
  rss_hupu: '虎扑',
  rss_hupu_cba: '虎扑 CBA',
  rss_sina: '新浪体育',
  rss_espn: 'ESPN',
  rss_yahoo: 'Yahoo Sports',
  rss_br: 'Bleacher Report',
  rss_qq: '腾讯体育',
  rss_163: '网易体育',
  rss_cba: 'CBA 官方',
  realgm: 'RealGM',
  hoopshype: 'HoopsHype',
  bball_news: 'Basketball News',
  hupu_trade: '虎扑交易区',
  weibo_hot: '微博热搜'
}

const newsTypeLabelMap: Record<string, string> = {
  preview: '赛事预告',
  result: '比赛结果',
  transfer: '转会动态',
  general: '综合'
}

export interface NormalizedNewsItem {
  newsId: string
  title: string
  newsType: string
  newsTypeLabel: string
  content: string
  summary: string
  coverImg: string
  viewCount: number
  teamName: string
  publishedTime: string
  displayTime: string
  source: string
  sourceLabel: string
  url: string
  recordSource: string
}

export const normalizeNewsItem = (item: NewsRecord = {}): NormalizedNewsItem => {
  const publishedTime = item.publishedTime || item.publish_time || item.createTime || ''
  const newsId = String(item.newsId ?? item.news_id ?? item.id ?? '')
  const newsType = item.newsType || item.news_type || 'general'
  const source = item.source || ''
  const recordSource = item.recordSource || item.record_source || (source || item.url ? 'feed' : 'manual')

  return {
    newsId,
    title: item.title || '未命名资讯',
    newsType,
    newsTypeLabel: newsTypeLabelMap[newsType] || newsTypeLabelMap.general,
    content: item.content || '',
    summary: item.summary || '',
    coverImg: item.coverImg || item.cover_img || '',
    viewCount: Number(item.viewCount ?? item.view_count ?? 0),
    teamName: item.teamName || item.team_name || '',
    publishedTime,
    displayTime: formatDateTime(publishedTime),
    source,
    sourceLabel: sourceLabelMap[source] || source || 'BallShow',
    url: item.url || '',
    recordSource
  }
}

export const toNewsParagraphs = (text: string): string[] => {
  const normalized = text.trim()
  if (!normalized) {
    return []
  }

  return normalized
    .replace(/【原文链接】\s*https?:\/\/[^\s]+/g, '')
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean)
}

const formatDateTime = (value: string): string => {
  if (!value) {
    return '暂无时间'
  }

  return String(value).replace('T', ' ').slice(0, 16)
}
