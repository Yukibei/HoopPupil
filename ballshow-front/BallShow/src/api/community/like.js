import request from '@/utils/request'

export function toggleLike(targetType, targetId, options = {}) {
  return request({
    url: '/community/like/' + targetType + '/' + targetId,
    method: 'post',
    ...options
  })
}
