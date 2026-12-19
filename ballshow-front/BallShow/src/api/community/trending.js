import request from '@/utils/request'

// 热搜榜列表（实时动态）
export function listTrending(query) {
  return request({ url: '/community/trending/list', method: 'get', params: query })
}

// 热搜榜列表（深度专栏）
export function listDeepTrending(query) {
  return request({ url: '/community/trending/deep/list', method: 'get', params: query })
}

// 全量热搜（包含两种分类）
export function listAllTrending(query) {
  return request({ url: '/community/trending/all', method: 'get', params: query })
}
