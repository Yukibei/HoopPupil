import request from '@/utils/request'

// 查询报告列表
export function listReport(query, options = {}) {
  return request({
    url: '/basketball/ai-report/list',
    method: 'get',
    params: query,
    ...options
  })
}

// 读取当前用户的已保存解读与证据快照
export function getReportTask(reportId) {
  return request({
    url: '/basketball/ai-report/task/' + reportId,
    method: 'get',
    timeout: 30000
  })
}
