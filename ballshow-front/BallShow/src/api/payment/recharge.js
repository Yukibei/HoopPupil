import request from '@/utils/request'

// 获取充值档位列表
export function getRechargeConfig() {
  return request({
    url: '/payment/recharge/config',
    method: 'get'
  })
}

// 创建充值申请
export function createRecharge(configId) {
  return request({
    url: '/payment/recharge/create',
    method: 'post',
    params: { configId }
  })
}

// 获取支付信息（收款码）
export function getPaymentInfo(amount) {
  return request({
    url: '/payment/recharge/payinfo',
    method: 'get',
    params: { amount }
  })
}

// 确认转账（上传凭证）
export function confirmTransfer(data) {
  return request({
    url: '/payment/recharge/confirm',
    method: 'post',
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    data
  })
}

// 获取用户充值记录
export function getRechargeList() {
  return request({
    url: '/payment/recharge/list',
    method: 'get'
  })
}

// 获取充值详情
export function getRechargeDetail(rechargeId) {
  return request({
    url: '/payment/recharge/detail',
    method: 'get',
    params: { rechargeId }
  })
}

// ========== 管理员接口 ==========

// 获取待审核列表
export function getPendingRecharges() {
  return request({
    url: '/payment/recharge/pending',
    method: 'get'
  })
}

// 审核通过
export function approveRecharge(rechargeId) {
  return request({
    url: '/payment/recharge/approve',
    method: 'post',
    params: { rechargeId }
  })
}

// 审核拒绝
export function rejectRecharge(rechargeId, reason) {
  return request({
    url: '/payment/recharge/reject',
    method: 'post',
    params: { rechargeId, reason }
  })
}

// 获取充值统计
export function getRechargeStatistics() {
  return request({
    url: '/payment/recharge/statistics',
    method: 'get'
  })
}

// 获取收款码列表
export function getPaymentQrcodes() {
  return request({
    url: '/payment/recharge/qrcodes',
    method: 'get'
  })
}

// 新增收款码
export function addPaymentQrcode(data) {
  return request({
    url: '/payment/recharge/qrcode/add',
    method: 'post',
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    data
  })
}

// 删除收款码
export function deletePaymentQrcode(qrcodeId) {
  return request({
    url: '/payment/recharge/qrcode/delete',
    method: 'post',
    params: { qrcodeId }
  })
}
