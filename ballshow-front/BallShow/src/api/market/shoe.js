import request from '@/utils/request'

// ==================== 球鞋商品 ====================

export function listShoe(query, options = {}) {
  return request({ url: '/market/shoe/list', method: 'get', params: query, ...options })
}

export function getShoe(shoeId) {
  return request({ url: '/market/shoe/' + shoeId, method: 'get' })
}

export function addShoe(data) {
  return request({ url: '/market/shoe', method: 'post', data })
}

export function updateShoe(data) {
  return request({ url: '/market/shoe', method: 'put', data })
}

export function delShoe(shoeIds) {
  return request({ url: '/market/shoe/' + shoeIds, method: 'delete' })
}

export function toggleShoeStatus(shoeId, status) {
  return request({ url: '/market/shoe/status/' + shoeId, method: 'put', data: { status } })
}

export function getSellerInfo(sellerId) {
  return request({ url: '/market/shoe/seller/' + sellerId, method: 'get' })
}

// ==================== 球鞋交易 ====================

export function getTradeToken() {
  return request({ url: '/market/shoe/trade/token', method: 'get' })
}

export function addTrade(data, idempotentToken) {
  return request({
    url: '/market/shoe/trade',
    method: 'post',
    data,
    headers: idempotentToken ? { 'X-Idempotent-Token': idempotentToken } : undefined
  })
}

export function listTrade(query) {
  return request({ url: '/market/shoe/trade/list', method: 'get', params: query })
}

export function updateTradeStatus(data) {
  return request({ url: '/market/shoe/trade/status', method: 'put', data })
}

// ==================== 球鞋评价 ====================

export function listReviews(shoeId) {
  return request({ url: '/market/shoe/review/list/' + shoeId, method: 'get' })
}

export function addReview(data) {
  return request({ url: '/market/shoe/review', method: 'post', data })
}

export function getAvgRating(shoeId) {
  return request({ url: '/market/shoe/review/rating/' + shoeId, method: 'get' })
}

// ==================== 球鞋收藏 ====================

export function toggleShoeFavorite(shoeId) {
  return request({ url: '/market/shoe/favorite/' + shoeId, method: 'post' })
}

export function checkShoeFavorite(shoeId) {
  return request({ url: '/market/shoe/favorite/check/' + shoeId, method: 'get' })
}

export function listMyFavorites() {
  return request({ url: '/market/shoe/favorite/list', method: 'get' })
}

export function getFavoriteCount(shoeId) {
  return request({ url: '/market/shoe/favorite/count/' + shoeId, method: 'get' })
}

// ==================== AI鉴定 ====================

export function verifyShoe(formData) {
  return request({
    url: '/market/shoe/verify',
    method: 'post',
    data: formData,
    timeout: 90000,
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}
