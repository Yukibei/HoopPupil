import request from '@/utils/request'

// 提交人工纠偏记录
export function submitFeedback(data) {
  return request({ url: '/reid/feedback', method: 'post', data })
}

// 查询纠偏记录列表
export function listFeedback(query) {
  return request({ url: '/reid/feedback/list', method: 'get', params: query })
}

// 获取纠偏统计数据
export function getFeedbackStats() {
  return request({ url: '/reid/feedback/stats', method: 'get' })
}
