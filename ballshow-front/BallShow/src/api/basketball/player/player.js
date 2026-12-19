import request from '@/utils/request'

// 查询球员管理列表
export function listPlayer(query, options = {}) {
  return request({
    url: '/basketball/player/list',
    method: 'get',
    params: query,
    ...options
  })
}

// 查询球员管理详细
export function getPlayer(playerId) {
  return request({
    url: '/basketball/player/' + playerId,
    method: 'get'
  })
}

// 新增球员管理
export function addPlayer(data) {
  return request({
    url: '/basketball/player',
    method: 'post',
    data: data
  })
}

// 修改球员管理
export function updatePlayer(data) {
  return request({
    url: '/basketball/player',
    method: 'put',
    data: data
  })
}

// 同步球员球队归属
export function syncPlayerTeams() {
  return request({
    url: '/basketball/player/sync-team-links',
    method: 'post'
  })
}

// 删除球员管理
export function delPlayer(playerId) {
  return request({
    url: '/basketball/player/' + playerId,
    method: 'delete'
  })
}
