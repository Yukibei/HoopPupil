const SOURCE_LABEL_MAP = {
  nba_cdn: 'NBA \u5b98\u7f51',
  nba_schedule: 'NBA \u8d5b\u7a0b',
  rss_hupu: '\u864e\u6251',
  rss_hupu_cba: '\u864e\u6251 CBA',
  rss_sina: '\u65b0\u6d6a\u4f53\u80b2',
  rss_espn: 'ESPN',
  espn_news: 'ESPN',
  rss_cbs: 'CBS Sports',
  rss_yahoo: 'Yahoo Sports',
  rss_br: 'Bleacher Report',
  rss_qq: '\u817e\u8baf\u4f53\u80b2',
  rss_163: '\u7f51\u6613\u4f53\u80b2',
  rss_cba: 'CBA \u5b98\u7f51',
  realgm: 'RealGM',
  hoopshype: 'HoopsHype',
  bball_news: 'Basketball News',
  basketball_insiders: 'Basketball Insiders',
  hupu_trade: '\u864e\u6251\u4ea4\u6613\u533a',
  transfer: '\u8f6c\u4f1a\u52a8\u6001',
  weibo_hot: '\u5fae\u535a\u70ed\u641c'
}

const NEWS_TYPE_MAP = {
  preview: '\u8d5b\u4e8b\u9884\u544a',
  result: '\u6bd4\u8d5b\u7ed3\u679c',
  transfer: '\u8f6c\u4f1a\u52a8\u6001',
  general: '\u7efc\u5408'
}

export function formatSource(source) {
  return SOURCE_LABEL_MAP[source] || source || ''
}

export function getNewsTypeLabel(type) {
  return NEWS_TYPE_MAP[type] || NEWS_TYPE_MAP.general
}

export function normalizeNewsItem(item = {}) {
  const publishedTime = item.publishedTime || item.publish_time || item.createTime || ''
  return {
    ...item,
    newsId: pickNewsId(item),
    newsType: item.newsType || item.news_type || 'general',
    coverImg: item.coverImg || item.cover_img || '',
    viewCount: item.viewCount ?? item.view_count ?? 0,
    teamName: item.teamName || item.team_name || '',
    publishedTime,
    displayTime: formatDisplayTime(publishedTime),
    source: item.source || '',
    url: item.url || '',
    recordSource: item.recordSource || item.record_source || inferRecordSource(item)
  }
}

export function getNewsSortValue(item = {}) {
  return item.publishedTime || item.publish_time || item.createTime || ''
}

export function getNewsDetailId(item = {}) {
  const newsId = pickNewsId(item)
  if (newsId === undefined || newsId === null) return ''
  return /^\d+$/.test(String(newsId)) ? String(newsId) : ''
}

function isPresent(value) {
  return value !== undefined && value !== null && value !== ''
}

function pickNewsId(item = {}) {
  if (isPresent(item.newsId)) return item.newsId
  if (isPresent(item.news_id)) return item.news_id
  if (isPresent(item.id) && /^\d+$/.test(String(item.id))) return String(item.id)
  return item.id
}

function inferRecordSource(item = {}) {
  if (item.source || item.url || item.publish_time) return 'feed'
  return 'manual'
}

function formatDisplayTime(value) {
  if (!value) return ''
  return String(value).replace('T', ' ').slice(0, 16)
}
