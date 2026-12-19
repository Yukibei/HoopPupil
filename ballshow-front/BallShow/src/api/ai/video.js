import request from '@/utils/request'

export function createAiVideo(data) {
  return request({
    url: '/basketball/ai-video/create',
    method: 'post',
    data: data
  })
}

/** 创建AI创意视频任务（支持文字/图片/视频输入） */
export function createCreativeVideo(data) {
  return request({
    url: '/basketball/ai-video/create-creative',
    method: 'post',
    data: data
  })
}

export function getAiVideoStatus(videoId) {
  return request({
    url: '/basketball/ai-video/status/' + videoId,
    method: 'get',
    silentError: true
  })
}

export function listMyAiVideo(query, { silentError = false } = {}) {
  return request({
    url: '/basketball/ai-video/list',
    method: 'get',
    params: query,
    silentError
  })
}

export function removeAiVideo(videoIds) {
  return request({
    url: '/basketball/ai-video/' + videoIds,
    method: 'delete'
  })
}

/** 下载视频文件 */
export function downloadVideo(videoId) {
  return request({
    url: '/basketball/ai-video/download/' + videoId,
    method: 'get',
    responseType: 'blob'
  })
}

export function getClipTaskStatus(taskId) {
  return request({
    url: '/basketball/ai-video/clip-task/status/' + taskId,
    method: 'get',
    silentError: true,
    timeout: 15000
  })
}

/** 上传比赛原片，识别可审核的进球片段。 */
export function analyzeClipTask(data) {
  return request({
    url: '/basketball/ai-video/clip-task/analyze',
    method: 'post',
    data,
    timeout: 300000
  })
}

export async function createClipPreview(file, signal) {
  const data = new FormData()
  data.append('video', file)
  const blob = await request({
    url: '/basketball/ai-video/clip-task/preview',
    method: 'post',
    data,
    signal,
    responseType: 'blob',
    silentError: true,
    timeout: 300000,
    headers: { repeatSubmit: false }
  })
  if (blob.size && blob.type === 'video/mp4') return blob
  const error = await blob.text().then(JSON.parse).catch(() => null)
  throw new Error(error?.msg || '视频服务没有返回可播放的预览。')
}

/**
 * 提交审核后的片段，触发成片导出。
 * @param {number|string} taskId
 * @param {object} composeConfig 见方案文档 §1.4 ClipComposeConfig
 */
export function composeClipTask(taskId, composeConfig) {
  const params = new URLSearchParams()
  params.append('composeConfig', JSON.stringify(composeConfig))
  return request({
    url: '/basketball/ai-video/clip-task/compose/' + taskId,
    method: 'post',
    data: params,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  })
}

/** 下载已导出的高光集锦。 */
export function downloadClipTask(taskId) {
  return request({
    url: '/basketball/ai-video/clip-task/download/' + taskId,
    method: 'get',
    responseType: 'blob'
  })
}
