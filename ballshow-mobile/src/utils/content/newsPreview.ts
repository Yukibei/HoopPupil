import type { NormalizedNewsItem } from './news'

const NEWS_PREVIEW_SNAPSHOT_KEY = 'BALLSHOW_MOBILE_NEWS_PREVIEW_SNAPSHOT'

export const persistNewsPreviewSnapshot = (news: NormalizedNewsItem) => {
  if (!news.newsId) {
    return
  }

  uni.setStorageSync(NEWS_PREVIEW_SNAPSHOT_KEY, news)
}

export const readNewsPreviewSnapshot = (newsId?: string) => {
  const snapshot = uni.getStorageSync(NEWS_PREVIEW_SNAPSHOT_KEY) as NormalizedNewsItem | undefined
  if (!snapshot?.newsId) {
    return null
  }

  if (newsId && String(snapshot.newsId) !== String(newsId)) {
    return null
  }

  return snapshot
}

export const clearNewsPreviewSnapshot = () => {
  uni.removeStorageSync(NEWS_PREVIEW_SNAPSHOT_KEY)
}
