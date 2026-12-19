import request from '@/utils/request'

// 两球员数据对比
export function comparePlayers(playerIdA, playerIdB) {
  return request({
    url: '/basketball/pk/compare',
    method: 'get',
    params: { playerIdA, playerIdB }
  })
}

// 获取两球员逐场趋势数据
export function getTrend(playerIdA, playerIdB, stat, limit) {
  return request({
    url: '/basketball/pk/trend',
    method: 'get',
    params: { playerIdA, playerIdB, stat, limit }
  })
}
