import request from '@/utils/request'

/** 提交球探匹配 */
export function submitScoutMatch(data) {
  return request({
    url: '/scout/match',
    method: 'post',
    data,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000
  })
}

/** 获取球探报告 */
export function getScoutReport(reportId) {
  return request({ url: '/scout/report/' + reportId, method: 'get' })
}

/** 查询报告列表 */
export function listScoutReports(query) {
  return request({ url: '/scout/reports', method: 'get', params: query })
}

/** 删除报告 */
export function delScoutReport(reportIds) {
  return request({ url: '/scout/report/' + reportIds, method: 'delete' })
}

/** 球星列表 */
export function listNbaStars(query) {
  return request({ url: '/scout/stars', method: 'get', params: query })
}

/** 球星详情 */
export function getNbaStar(starId) {
  return request({ url: '/scout/star/' + starId, method: 'get' })
}
