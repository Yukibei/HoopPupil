import request from '@/utils/request'

// 获取我的画像
export function getUserProfile() {
  return request({
    url: '/basketball/profile',
    method: 'get'
  })
}

// 更新画像
export function updateUserProfile(data) {
  return request({
    url: '/basketball/profile',
    method: 'put',
    data: data
  })
}

// 获取当前用户检索统计
export function getUserProfileStats() {
  return request({
    url: '/basketball/profile/stats',
    method: 'get'
  })
}
