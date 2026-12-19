import request from '@/utils/request'

// 专栏文章列表
export function listArticle(query) {
  return request({ url: '/community/article/list', method: 'get', params: query })
}

// 专栏文章详情
export function getArticle(articleId) {
  return request({ url: '/community/article/' + articleId, method: 'get' })
}

// 新增专栏文章
export function addArticle(data) {
  return request({ url: '/community/article', method: 'post', data })
}

// 编辑专栏文章
export function updateArticle(data) {
  return request({ url: '/community/article', method: 'put', data })
}

// 删除专栏文章
export function removeArticle(articleId) {
  return request({ url: '/community/article/' + articleId, method: 'delete' })
}
