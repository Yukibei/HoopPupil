import request from '@/utils/request'

// 获取积分余额
export function balance() {
  return request({
    url: '/payment/credit/balance',
    method: 'get'
  })
}

// 获取积分流水
export function records() {
  return request({
    url: '/payment/credit/records',
    method: 'get'
  })
}

// 赠送积分（管理员）
export function gift(userId, amount, remark) {
  return request({
    url: '/payment/credit/gift',
    method: 'post',
    params: { userId, amount, remark }
  })
}
