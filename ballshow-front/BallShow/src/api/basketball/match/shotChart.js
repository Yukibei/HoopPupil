import request from '@/utils/request'

// 查询列表
export function listShotChart(query) {
  return request({
    url: '/basketball/shot-chart/list',
    method: 'get',
    params: query
  })
}

// 查询分区汇总（热区渲染用）
export function getZoneSummary(query) {
  return request({
    url: '/basketball/shot-chart/zone-summary',
    method: 'get',
    params: query
  })
}

// 新增记录
export function addShotChart(data) {
  return request({
    url: '/basketball/shot-chart',
    method: 'post',
    data: data
  })
}

// 删除
export function delShotChart(shotId) {
  return request({
    url: '/basketball/shot-chart/' + shotId,
    method: 'delete'
  })
}

// 获取热力图聚合数据
export function getHeatmapData(query) {
  return request({
    url: '/basketball/shot-chart/heatmap',
    method: 'get',
    params: query
  })
}
