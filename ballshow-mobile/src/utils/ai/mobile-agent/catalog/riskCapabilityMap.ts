import type { MobileAgentRiskLevel } from '../actionTypes.js'

export interface MobileRiskKeywordRule {
  keywords: string[]
  riskLevel: MobileAgentRiskLevel
}

export const mobileRiskKeywordMap: MobileRiskKeywordRule[] = [
  {
    keywords: ['删除', '支付', '付款', '下单', '退款', '提交订单', '确认购买', '立即购买'],
    riskLevel: 'high'
  },
  {
    keywords: ['发帖', '发布', '上传', '提交', '保存', '报名', '上架', '出售'],
    riskLevel: 'medium'
  }
]
