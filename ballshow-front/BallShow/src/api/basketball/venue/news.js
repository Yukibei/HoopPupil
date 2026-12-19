import request from '@/utils/request'

const FEED_REQUEST_TIMEOUT_MS = 65000

// 查询资讯列表（本地）
export function listNews(query, options = {}) {
  return request({
    url: '/basketball/news/list',
    method: 'get',
    params: query,
    ...options
  })
}

// 获取实时聚合资讯（Python 数据源，首次可能较慢）
export function getNewsFeed(params, options = {}) {
  return request({ url: '/basketball/news/feed', method: 'get', params, timeout: FEED_REQUEST_TIMEOUT_MS, ...options })
}

export function getNewsArticle(source, url) {
  return request({ url: '/basketball/news/article', method: 'get', params: { source, url }, timeout: 35000 })
}

// 查询资讯详情
export function getNews(newsId) {
  return request({
    url: '/basketball/news/' + newsId,
    method: 'get'
  })
}

// 新增资讯
export function addNews(data) {
  return request({
    url: '/basketball/news',
    method: 'post',
    data: data
  })
}

// 修改资讯
export function updateNews(data) {
  return request({
    url: '/basketball/news',
    method: 'put',
    data: data
  })
}

// 删除资讯
export function delNews(newsIds) {
  return request({
    url: '/basketball/news/' + newsIds,
    method: 'delete'
  })
}
