import request from '@/utils/request'

// 收藏/取消收藏
export function toggleFavorite(targetType, targetId, data) {
  return request({
    url: `/community/favorite/${targetType}/${targetId}`,
    method: 'post',
    params: data
  })
}

// 收藏列表
export function getFavoriteList(targetType) {
  return request({
    url: '/community/favorite/list',
    method: 'get',
    params: { targetType }
  })
}

// 检查是否已收藏
export function checkFavorite(targetType, targetId) {
  return request({
    url: `/community/favorite/check/${targetType}/${targetId}`,
    method: 'get'
  })
}
