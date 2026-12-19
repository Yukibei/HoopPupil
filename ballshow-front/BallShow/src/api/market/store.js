import request from '@/utils/request'

export function getStoreCatalog() {
  return request({ url: '/market/store/catalog', method: 'get' })
}

export function closeStoreOrder(orderNo) {
  return request({ url: `/market/store/orders/${encodeURIComponent(orderNo)}/close`, method: 'post', data: {} })
}

export function getStoreOrderToken() {
  return request({ url: '/market/shoe/trade/token', method: 'get' })
}

export function createStoreOrder(data, token) {
  return request({
    url: '/market/store/orders',
    method: 'post',
    data,
    headers: { 'X-Idempotent-Token': token }
  })
}

export function listStoreOrders(params = {}) {
  return request({ url: '/market/store/orders', method: 'get', params })
}

export function payStoreOrder(orderNo) {
  return request({ url: `/market/store/orders/${encodeURIComponent(orderNo)}/pay`, method: 'post', data: {} })
}
