/** 球鞋市场 - 公共枚举映射 */

export const CONDITION_MAP = {
  new: { label: '全新', type: 'success' },
  like_new: { label: '几乎全新', type: 'primary' },
  used: { label: '二手', type: 'warning' }
}

export const SHOE_STATUS_MAP = { '0': '上架', '1': '下架', '2': '已售' }
export const SHOE_STATUS_TYPE = { '0': 'success', '1': 'info', '2': 'danger' }

export const TRADE_STATUS_MAP = { '0': '待付款', '1': '已付款', '2': '已发货', '3': '已完成', '4': '已取消' }
export const TRADE_STATUS_TYPE = { '0': 'warning', '1': 'primary', '2': '', '3': 'success', '4': 'info' }

export const PAY_CHANNEL_MAP = { mock: '模拟支付', alipay: '支付宝', transfer: '转账' }
export const REFUND_STATUS_MAP = { '0': '待审核', '1': '已同意', '2': '已拒绝', '3': '已退款' }
export const REFUND_STATUS_TYPE = { '0': 'warning', '1': 'info', '2': 'danger', '3': 'success' }

export const BRANDS = ['Nike', 'Adidas', 'Jordan', 'Under Armour', '李宁', '安踏', '其他']
export const SIZES = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46']
