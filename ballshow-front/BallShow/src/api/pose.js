import request from '@/utils/request'

const POSE_IMAGE_ANALYZE_TIMEOUT_MS = 180000

export function analyzeAction(data) {
  return request({
    url: '/pose/analyze',
    method: 'post',
    data,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: POSE_IMAGE_ANALYZE_TIMEOUT_MS
  })
}

export function matchStar(data) {
  return request({
    url: '/pose/match',
    method: 'post',
    data,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: POSE_IMAGE_ANALYZE_TIMEOUT_MS
  })
}

export function getPoseTask(taskId) {
  return request({
    url: '/pose/task/' + taskId,
    method: 'get'
  })
}

export function listPoseHistory(query) {
  return request({
    url: '/pose/history',
    method: 'get',
    params: query
  })
}

export function delPoseTask(taskIds) {
  return request({
    url: '/pose/task/' + taskIds,
    method: 'delete'
  })
}

export function analyzeEnhanced(data) {
  return request({
    url: '/pose/analyze/enhanced',
    method: 'post',
    data,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: POSE_IMAGE_ANALYZE_TIMEOUT_MS
  })
}

export function analyzeVideo(data) {
  return request({
    url: '/pose/analyze/video',
    method: 'post',
    data,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180000
  })
}

export function analyzeStgcn(data) {
  return request({
    url: '/pose/analyze/stgcn',
    method: 'post',
    data,
    headers: { 'Content-Type': 'multipart/form-data', silentError: true },
    timeout: 120000
  })
}

export function analyzeStgcnVideo(data) {
  return request({
    url: '/pose/analyze/stgcn/video',
    method: 'post',
    data,
    headers: { 'Content-Type': 'multipart/form-data', silentError: true },
    timeout: 180000
  })
}

export function analyzeDynamics(data) {
  return request({
    url: '/pose/dynamics',
    method: 'post',
    data,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180000
  })
}

export function analyzeShooting(data, templateName = 'standard_jump_shot') {
  return request({
    url: '/pose/shooting/analyze',
    method: 'post',
    params: { templateName: templateName },
    data,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180000
  })
}

export function buildShootingProfile(data) {
  return request({
    url: '/pose/shooting/profile',
    method: 'post',
    data,
    timeout: 180000
  })
}
