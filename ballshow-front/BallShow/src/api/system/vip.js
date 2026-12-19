import request from '@/utils/request'

// 获取用户VIP状态
export function getVipStatus() {
  return request({
    url: '/user/vip/status',
    method: 'get'
  })
}
