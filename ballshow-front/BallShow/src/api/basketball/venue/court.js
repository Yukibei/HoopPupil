import request from '@/utils/request'
import { isHttp } from '@/utils/validate'

const COURT_TRAINING_PREFIX = '/court-api'
const COURT_TRAINING_ROUTE = '/court'

// ==================== 球场管理 ====================

// 查询球场列表
export function listCourt(query) {
  return request({
    url: '/basketball/court/list',
    method: 'get',
    params: query
  })
}

// 查询球场详情
export function getCourt(courtId) {
  return request({
    url: '/basketball/court/' + courtId,
    method: 'get'
  })
}

// 新增球场
export function addCourt(data) {
  return request({
    url: '/basketball/court',
    method: 'post',
    data: data
  })
}

// 修改球场
export function updateCourt(data) {
  return request({
    url: '/basketball/court',
    method: 'put',
    data: data
  })
}

// 删除球场
export function delCourt(courtIds) {
  return request({
    url: '/basketball/court/' + courtIds,
    method: 'delete'
  })
}

// ==================== 场地预约 ====================

// 查询预约列表
export function listBooking(query) {
  return request({
    url: '/basketball/booking/list',
    method: 'get',
    params: query
  })
}

// 查询可用时段
export function getAvailableSlots(query) {
  return request({
    url: '/basketball/booking/available',
    method: 'get',
    params: query
  })
}

// 创建预约
export function addBooking(data) {
  return request({
    url: '/basketball/booking',
    method: 'post',
    data: data
  })
}

// 取消预约
export function cancelBooking(bookingId) {
  return request({
    url: '/basketball/booking/cancel/' + bookingId,
    method: 'put'
  })
}

function normalizeCourtPath(url) {
  if (!url || typeof url !== 'string') return ''
  if (isHttp(url)) return url
  return url.startsWith('/') ? url : `/${url}`
}

export function resolveCourtAssetUrl(url) {
  const path = normalizeCourtPath(url)
  if (!path || isHttp(path)) return path
  // 用户可能通过 nginx(81) 访问，但 court-api 代理在 Vite(80)
  // 直接使用相对路径，让浏览器按当前 origin 解析
  return path
}

function toCourtTrainingPath(path) {
  if (!path.startsWith(COURT_TRAINING_ROUTE)) return path
  return `${COURT_TRAINING_PREFIX}${path.slice(COURT_TRAINING_ROUTE.length)}`
}

function fromCourtTrainingPath(path) {
  if (!path.startsWith(COURT_TRAINING_PREFIX)) return path
  return `${COURT_TRAINING_ROUTE}${path.slice(COURT_TRAINING_PREFIX.length)}`
}

export function resolveCourtTrainingAssetUrls(url) {
  const path = normalizeCourtPath(url)
  if (!path) return []
  if (isHttp(path)) return [path]
  const rawPath = fromCourtTrainingPath(path)
  const proxiedPath = toCourtTrainingPath(rawPath)
  const candidates = [
    resolveCourtAssetUrl(proxiedPath),
    resolveCourtAssetUrl(rawPath)
  ]
  return Array.from(new Set(candidates.filter(Boolean)))
}

export function resolveCourtTrainingAssetUrl(url) {
  return resolveCourtTrainingAssetUrls(url)[0] || ''
}

export function getCourtTacticalReviewViewerUrl() {
  return resolveCourtTrainingAssetUrl('/court/tactical-review')
}

export function analyzeCourtVideoV2(file, options = {}) {
  const formData = new FormData()
  formData.append('file', file)

  return request({
    baseURL: '',
    url: `${COURT_TRAINING_PREFIX}/analyze-video-v2`,
    method: 'post',
    data: formData,
    params: {
      frame_interval: options.frameInterval ?? 1,
      court_type: options.courtType ?? 'indoor',
      court_side: options.courtSide ?? 'auto',
      player_model: options.playerModel ?? 'models/bpdv1.pt',
      enable_scoring: options.enableScoring ?? true
    },
    timeout: 600000,
    headers: {
      repeatSubmit: false,
      'Content-Type': 'multipart/form-data'
    }
  })
}
