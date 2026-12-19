import request from '@/utils/request'

// 查询球队管理列表
export function listTeam(query, options = {}) {
  return request({
    url: '/basketball/team/list',
    method: 'get',
    params: query,
    ...options
  })
}

// 查询球队管理详细
export function getTeam(teamId) {
  return request({
    url: '/basketball/team/' + teamId,
    method: 'get'
  })
}

// 新增球队管理
export function addTeam(data) {
  return request({
    url: '/basketball/team',
    method: 'post',
    data: data
  })
}

// 修改球队管理
export function updateTeam(data) {
  return request({
    url: '/basketball/team',
    method: 'put',
    data: data
  })
}

// 查询全部球队（下拉选项用）
export function listTeamAll() {
  return request({
    url: '/basketball/team/list',
    method: 'get'
  })
}

// 删除球队管理
export function delTeam(teamId) {
  return request({
    url: '/basketball/team/' + teamId,
    method: 'delete'
  })
}
