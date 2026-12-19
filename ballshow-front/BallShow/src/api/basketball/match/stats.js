import request from '@/utils/request'

// 查询球员统计列表
export function listStats(query) {
  return request({
    url: '/basketball/stats/list',
    method: 'get',
    params: query
  })
}

// 查询详细
export function getStats(statId) {
  return request({
    url: '/basketball/stats/' + statId,
    method: 'get'
  })
}

// 新增统计
export function addStats(data) {
  return request({
    url: '/basketball/stats',
    method: 'post',
    data: data
  })
}

// 修改统计
export function updateStats(data) {
  return request({
    url: '/basketball/stats',
    method: 'put',
    data: data
  })
}

// 删除统计
export function delStats(statId) {
  return request({
    url: '/basketball/stats/' + statId,
    method: 'delete'
  })
}

// 查询赛季场均
export function getSeasonAvg(playerId) {
  return request({
    url: '/basketball/stats/season-avg/' + playerId,
    method: 'get'
  })
}
