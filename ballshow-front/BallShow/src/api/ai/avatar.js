import request from '@/utils/request'

// 生成头像（FormData: image文件 + style字符串）
export function generateAvatar(data) {
  return request({
    url: '/ai/avatar/generate',
    method: 'post',
    data: data,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000
  })
}

// 查询头像任务状态
export function getAvatarTask(avatarId) {
  return request({
    url: '/ai/avatar/task/' + avatarId,
    method: 'get'
  })
}

// 我的头像列表
export function listAvatar(query) {
  return request({
    url: '/ai/avatar/list',
    method: 'get',
    params: query
  })
}

// 设为头像
export function applyAvatar(avatarId) {
  return request({
    url: '/ai/avatar/apply/' + avatarId,
    method: 'post'
  })
}

// 删除头像
export function delAvatar(avatarIds) {
  return request({
    url: '/ai/avatar/' + avatarIds,
    method: 'delete'
  })
}

// AI球衣生成（基于已完成头像二次编辑）
export function generateJersey(data) {
  return request({
    url: '/ai/avatar/jersey',
    method: 'post',
    params: data,
    timeout: 60000
  })
}
