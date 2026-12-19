import { MARKET_PAGE_ROUTES } from '../../utils/pageRoutes'
import { marketLiveUpdateLocalAvatars } from '../../utils/media/localGallery'

export interface MarketActionEntry {
  key: string
  title: string
  description: string
  tag: string
  url: string
  requiresLogin?: boolean
}

export interface MarketGuideEntry {
  key: string
  title: string
  description: string
  tag: string
  meta: string
}

export interface MarketTrustPoint {
  key: string
  glyph: string
  title: string
  description: string
}

export interface MarketLiveUpdate {
  key: string
  actor: string
  initial: string
  action: string
  target: string
  time: string
  avatarUrl?: string
}

export const marketPrimaryEntries: MarketActionEntry[] = [
  {
    key: 'publish',
    title: '发布球鞋',
    description: '快速上传图片、填写价格并进入在售管理。',
    tag: '卖家入口',
    url: MARKET_PAGE_ROUTES.publish,
    requiresLogin: true
  },
  {
    key: 'trades',
    title: '我的交易',
    description: '继续处理待付款、待发货和确认收货等动作。',
    tag: '订单闭环',
    url: MARKET_PAGE_ROUTES.trades,
    requiresLogin: true
  },
  {
    key: 'verify',
    title: 'AI 鉴定',
    description: '上传多角度图片，先做真假与款式核验。',
    tag: '辅助工具',
    url: MARKET_PAGE_ROUTES.verify,
    requiresLogin: true
  }
]

export const marketUtilityEntries: MarketActionEntry[] = [
  {
    key: 'trend',
    title: '价格趋势',
    description: '查看轻量走势与最近交易，帮助移动端做快速判断。',
    tag: '趋势参考',
    url: MARKET_PAGE_ROUTES.trend,
    requiresLogin: true
  },
  {
    key: 'publish-list',
    title: '我的发布',
    description: '回看在售、已售和草稿商品，继续轻量管理。',
    tag: '卖家视角',
    url: MARKET_PAGE_ROUTES.myPublish,
    requiresLogin: true
  },
  {
    key: 'refunds',
    title: '退款中心',
    description: '集中查看售后进度，保证交易状态清晰。',
    tag: '售后处理',
    url: MARKET_PAGE_ROUTES.refunds,
    requiresLogin: true
  }
]

export const marketGuideEntries: MarketGuideEntry[] = [
  {
    key: 'response',
    title: '申请后先看审核进度',
    description: '发起退款后会先进入卖家或平台审核，处理进度会持续同步在售后中心里。',
    tag: '流程说明',
    meta: '通常 48 小时内推进'
  },
  {
    key: 'arrival',
    title: '通过后一般 1-3 天到账',
    description: '退款成功后会原路退回支付账户，银行卡到账通常会比钱包渠道再慢一点。',
    tag: '到账时效',
    meta: '原路退回'
  },
  {
    key: 'evidence',
    title: '争议款先补细节图片',
    description: '鞋盒、鞋标、瑕疵细节和开箱照片越完整，售后判断和沟通就越顺畅。',
    tag: '举证建议',
    meta: '建议先留存'
  }
]

export const marketTrustPoints: MarketTrustPoint[] = [
  {
    key: 'auth',
    glyph: '鉴',
    title: '多重鉴别',
    description: '逐件查验，拒绝瑕疵'
  },
  {
    key: 'delivery',
    glyph: '护',
    title: '专业清洗',
    description: '纳米护理，焕然如新'
  },
  {
    key: 'after-sale',
    glyph: '盾',
    title: '极速发货',
    description: '多仓直发，安全支付'
  }
]

export const marketLiveUpdates: MarketLiveUpdate[] = [
  {
    key: 'lebron-rise',
    actor: '林克',
    initial: '林',
    action: '成功鉴定并上架了一双',
    target: 'Kobe 6',
    time: '刚刚',
    avatarUrl: marketLiveUpdateLocalAvatars[0]
  },
  {
    key: 'jordan-auth',
    actor: '张三',
    initial: '张',
    action: '出售了',
    target: 'Jordan 1 Lost & Found',
    time: '2分钟前',
    avatarUrl: marketLiveUpdateLocalAvatars[1]
  },
  {
    key: 'refund-open',
    actor: 'Kevin',
    initial: 'K',
    action: '收藏了',
    target: 'GT Cut 3',
    time: '5分钟前',
    avatarUrl: marketLiveUpdateLocalAvatars[2]
  },
  {
    key: 'swap-open',
    actor: '李宁宁',
    initial: '李',
    action: '发起了一项新的',
    target: '交换申请',
    time: '12分钟前',
    avatarUrl: marketLiveUpdateLocalAvatars[3]
  }
]
