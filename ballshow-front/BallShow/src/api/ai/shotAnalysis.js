import request from '@/utils/request'

// 创建投篮AI分析任务（上传视频）
export function createShotAnalysisTask(file, params = {}) {
  const formData = new FormData()
  formData.append('file', file)
  if (params.matchId) formData.append('matchId', params.matchId)
  if (params.season) formData.append('season', params.season)
  if (params.frameInterval) formData.append('frameInterval', params.frameInterval)
  return request({
    url: '/basketball/shot-analysis/create',
    method: 'post',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180000
  })
}

// 查询任务状态
export function getShotAnalysisStatus(taskId) {
  return request({ url: `/basketball/shot-analysis/status/${taskId}`, method: 'get' })
}

// 获取检测事件列表
export function getShotAnalysisEvents(taskId) {
  return request({ url: `/basketball/shot-analysis/events/${taskId}`, method: 'get' })
}

// 批量更新标注
export function annotateShotAnalysis(data) {
  return request({ url: '/basketball/shot-analysis/annotate', method: 'put', data })
}

// 确认并写入热力图
export function confirmShotAnalysis(taskId) {
  return request({ url: `/basketball/shot-analysis/confirm/${taskId}`, method: 'post' })
}

// 查询任务列表
export function listShotAnalysisTask(query, options = {}) {
  return request({ url: '/basketball/shot-analysis/list', method: 'get', params: query, ...options })
}

// 删除任务
export function deleteShotAnalysis(taskIds) {
  return request({ url: `/basketball/shot-analysis/${taskIds}`, method: 'delete' })
}
