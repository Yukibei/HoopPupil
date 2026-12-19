import request from '@/utils/request'

export function preparePayment(data) {
  return request({
    url: '/market/trade/pay',
    method: 'post',
    data
  })
}

export function queryPayStatus(tradeId) {
  return request({
    url: '/market/trade/pay/status',
    method: 'get',
    params: { tradeId }
  })
}

export function applyRefund(data) {
  return request({
    url: '/market/trade/refund',
    method: 'post',
    data
  })
}

export function listRefunds(query) {
  return request({
    url: '/market/trade/refund/list',
    method: 'get',
    params: query
  })
}

export function auditRefund(data) {
  return request({
    url: '/market/trade/refund/audit',
    method: 'put',
    data
  })
}
