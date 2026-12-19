import type { MarketOption } from './types'

export const marketBrandOptions: MarketOption[] = [
  { label: '全部品牌', value: 'all' },
  { label: 'Nike', value: 'Nike' },
  { label: 'Jordan', value: 'Jordan' },
  { label: 'Adidas', value: 'Adidas' },
  { label: '李宁', value: 'Li-Ning' },
  { label: '安踏', value: 'ANTA' }
]

export const marketConditionOptions: MarketOption[] = [
  { label: '全部成色', value: 'all' },
  { label: '全新', value: 'new' },
  { label: '近新', value: 'like_new' },
  { label: '二手', value: 'used' }
]

export const marketPublishStatusOptions: MarketOption[] = [
  { label: '全部状态', value: 'all' },
  { label: '在售', value: '0' },
  { label: '暂不可售', value: '1' },
  { label: '已售', value: '2' }
]

export const marketRefundStatusOptions: MarketOption[] = [
  { label: '全部退款', value: 'all' },
  { label: '待审核', value: '0' },
  { label: '处理中', value: '1' },
  { label: '已拒绝', value: '2' },
  { label: '已退款', value: '3' }
]

export const marketReviewRatingOptions = [5, 4, 3, 2, 1]

export const conditionLabelMap: Record<string, string> = {
  new: '全新',
  like_new: '近新',
  used: '二手'
}

export const shoeStatusLabelMap: Record<string, string> = {
  '0': '在售',
  '1': '暂不可售',
  '2': '已售'
}

export const tradeStatusLabelMap: Record<string, string> = {
  '0': '待付款',
  '1': '已付款',
  '2': '已发货',
  '3': '已完成',
  '4': '已取消'
}

export const refundStatusLabelMap: Record<string, string> = {
  '0': '待审核',
  '1': '处理中',
  '2': '已拒绝',
  '3': '已退款'
}

export const payChannelLabelMap: Record<string, string> = {
  mock: '模拟支付',
  alipay: '支付宝',
  transfer: '线下转账'
}

export const verifyVerdictLabelMap: Record<string, string> = {
  real: '可信度较高',
  suspect: '存在疑点',
  fake: '高风险'
}
