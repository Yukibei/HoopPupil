import request from '@/utils/request'

// 优先使用 env 指定直连 URL，绕过 Vite 代理（避免大文件 multipart 上传 ERR_CONNECTION_RESET）
const UPLOAD_URL = import.meta.env.VITE_APP_VIDEO_UPLOAD_URL || '/reid/video/submit'

// 提交视频检索任务
export function submitVideoSearch(file, frameInterval) {
  const formData = new FormData()
  formData.append('file', file)
  if (frameInterval) formData.append('frameInterval', frameInterval)
  return request({
    url: UPLOAD_URL,
    baseURL: UPLOAD_URL.startsWith('http') ? '' : undefined,
    method: 'post',
    data: formData,
    headers: { 'Content-Type': false },
    timeout: 120000
  })
}

// 查询视频检索任务状态
export function getVideoTask(taskId) {
  return request({ url: '/reid/video/task/' + taskId, method: 'get' })
}

// 获取视频时间线结果
export function getVideoTimeline(taskId) {
  return request({ url: '/reid/video/task/' + taskId + '/timeline', method: 'get' })
}

// 查询视频检索历史
export function listVideoHistory(query) {
  return request({ url: '/reid/video/history', method: 'get', params: query })
}

// 删除视频检索任务
export function delVideoTask(taskIds) {
  return request({ url: '/reid/video/task/' + taskIds, method: 'delete' })
}
