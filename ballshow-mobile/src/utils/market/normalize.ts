import type {
  MarketSellerInfo,
  MarketShoe,
  MarketShoeReview,
  MarketShoeVerifyResult,
  MarketTrade,
  MarketTradeRefund
} from '../../api/market'
import { formatDateTime } from '../format'
import {
  conditionLabelMap,
  payChannelLabelMap,
  refundStatusLabelMap,
  shoeStatusLabelMap,
  tradeStatusLabelMap,
  verifyVerdictLabelMap
} from './constants'
import {
  formatPrice,
  parseImageList,
  toScore,
  toStringArray,
  toText
} from './helpers'
import type {
  MarketTradeAction,
  NormalizedMarketRefund,
  NormalizedMarketReview,
  NormalizedMarketSeller,
  NormalizedMarketShoe,
  NormalizedMarketTrade,
  NormalizedMarketVerifyResult as ViewMarketVerifyResult
} from './types'

const resolveTradeActions = (trade: {
  status: string
  isBuyer: boolean
  isSeller: boolean
}): MarketTradeAction[] => {
  const actions: MarketTradeAction[] = []

  if (trade.status === '0' && trade.isBuyer) {
    actions.push({ key: 'pay', label: '模拟支付', tone: 'primary' })
    actions.push({ key: 'cancel', label: '取消交易', tone: 'ghost' })
  }

  if (trade.status === '1' && trade.isSeller) {
    actions.push({ key: 'ship', label: '模拟发货', tone: 'primary' })
  }

  if (trade.status === '1' && trade.isBuyer) {
    actions.push({ key: 'refund', label: '申请退款', tone: 'secondary' })
  }

  if (trade.status === '2' && trade.isBuyer) {
    actions.push({ key: 'confirm', label: '确认收货', tone: 'primary' })
  }

  if (trade.status === '3' && trade.isBuyer) {
    actions.push({ key: 'review', label: '去评价', tone: 'secondary' })
  }

  return actions
}

export const normalizeMarketShoe = (shoe: MarketShoe): NormalizedMarketShoe => {
  const images = parseImageList(shoe.images, shoe.coverImg)
  const status = toText(shoe.status, '0')

  return {
    shoeId: toText(shoe.shoeId, ''),
    shoeName: toText(shoe.shoeName, '未命名球鞋'),
    brand: toText(shoe.brand, '未知品牌'),
    model: toText(shoe.model, '未标注型号'),
    size: toText(shoe.size, '未标注尺码'),
    color: toText(shoe.color, '未标注配色'),
    priceText: formatPrice(shoe.price),
    originalPriceText: formatPrice(shoe.originalPrice, '未标注'),
    coverImg: toText(shoe.coverImg, images[0] || ''),
    images,
    condition: toText(shoe.condition, 'used'),
    conditionLabel: conditionLabelMap[toText(shoe.condition, 'used')] || '未知成色',
    description: toText(shoe.description, '卖家暂未补充更多说明'),
    sellerId: toText(shoe.sellerId, ''),
    status,
    statusLabel: shoeStatusLabelMap[status] || '未知状态',
    statusTone: status === '2' ? 'sold' : status === '1' ? 'busy' : 'sale',
    viewCount: toText(shoe.viewCount, '0'),
    stock: toText(shoe.stock, '1'),
    createTime: formatDateTime(shoe.createTime)
  }
}

export const normalizeMarketSeller = (seller: MarketSellerInfo): NormalizedMarketSeller => ({
  userId: toText(seller.userId, ''),
  nickName: toText(seller.nickName, 'BallShow 卖家'),
  avatar: toText(seller.avatar, ''),
  onSaleCount: toText(seller.onSaleCount, '0')
})

export const normalizeMarketReview = (review: MarketShoeReview): NormalizedMarketReview => {
  const rating = Number(review.rating || 0)

  return {
    reviewId: toText(review.reviewId, ''),
    tradeId: toText(review.tradeId, ''),
    shoeId: toText(review.shoeId, ''),
    userId: toText(review.userId, ''),
    userName: toText(review.userName, '匿名买家'),
    avatar: toText(review.avatar, ''),
    rating,
    ratingText: '★'.repeat(Math.max(0, Math.min(5, rating))) || '暂无评分',
    content: toText(review.content, '该用户未填写评价内容'),
    images: parseImageList(review.images),
    createTime: formatDateTime(review.createTime)
  }
}

export const normalizeMarketTrade = (
  trade: MarketTrade,
  currentUserId: string
): NormalizedMarketTrade => {
  const buyerId = toText(trade.buyerId, '')
  const sellerId = toText(trade.sellerId, '')
  const status = toText(trade.status, '0')
  const isBuyer = buyerId !== '' && buyerId === currentUserId
  const isSeller = sellerId !== '' && sellerId === currentUserId

  return {
    tradeId: toText(trade.tradeId, ''),
    shoeId: toText(trade.shoeId, ''),
    shoeName: toText(trade.shoeName, '未命名球鞋'),
    coverImg: toText(trade.coverImg, ''),
    brand: toText(trade.brand, '未知品牌'),
    size: toText(trade.size, '未标注尺码'),
    condition: toText(trade.condition, 'used'),
    conditionLabel:
      conditionLabelMap[toText(trade.condition, 'used')] || '未知成色',
    priceText: formatPrice(trade.price),
    status,
    statusLabel: tradeStatusLabelMap[status] || '未知状态',
    orderNo: toText(trade.orderNo, '待生成'),
    payChannel: toText(trade.payChannel, 'mock'),
    payChannelLabel: payChannelLabelMap[toText(trade.payChannel, 'mock')] || '未知渠道',
    payTime: formatDateTime(trade.payTime, '未支付'),
    expireTime: formatDateTime(trade.expireTime, '未设置'),
    createTime: formatDateTime(trade.createTime),
    shipNo: toText(trade.shipNo, '待填写'),
    address: toText(trade.address, '未填写地址'),
    roleLabel: isBuyer ? '我是买家' : isSeller ? '我是卖家' : '参与交易',
    isBuyer,
    isSeller,
    actions: resolveTradeActions({ status, isBuyer, isSeller })
  }
}

export const normalizeMarketRefund = (
  refund: MarketTradeRefund,
  currentUserId: string
): NormalizedMarketRefund => {
  const buyerId = toText(refund.buyerId, '')
  const sellerId = toText(refund.sellerId, '')
  const status = toText(refund.status, '0')
  const tradeStatus = toText(refund.tradeStatus, '')
  const isBuyer = buyerId !== '' && buyerId === currentUserId
  const isSeller = sellerId !== '' && sellerId === currentUserId

  return {
    refundId: toText(refund.refundId, ''),
    tradeId: toText(refund.tradeId, ''),
    orderNo: toText(refund.orderNo, '待生成'),
    shoeName: toText(refund.shoeName, '未命名球鞋'),
    amountText: formatPrice(refund.amount),
    reason: toText(refund.reason, '买家未填写退款原因'),
    status,
    statusLabel: refundStatusLabelMap[status] || '未知状态',
    auditRemark: toText(refund.auditRemark, '暂无审核备注'),
    auditTime: formatDateTime(refund.auditTime, '待审核'),
    refundTime: formatDateTime(refund.refundTime, '待完成'),
    createTime: formatDateTime(refund.createTime),
    tradeStatus,
    tradeStatusLabel: tradeStatusLabelMap[tradeStatus] || '未知交易状态',
    roleLabel: isBuyer ? '我是买家' : isSeller ? '我是卖家' : '参与退款',
    isBuyer,
    isSeller,
    canAudit: isSeller && status === '0'
  }
}

export const normalizeMarketVerifyResult = (
  result: MarketShoeVerifyResult
): ViewMarketVerifyResult => {
  const verdict = toText(result.verdict, 'suspect')
  const confidence = toScore(result.confidence)
  const candidates = (result.candidateStyles || []).map((item) => ({
    label: toText(item.label, '未知候选'),
    brand: toText(item.brand, '未知品牌'),
    styleName: toText(item.styleName, '未知鞋款')
  }))

  return {
    verdict,
    verdictLabel: verifyVerdictLabelMap[verdict] || '待人工复核',
    verdictTone: verdict === 'real' ? 'safe' : verdict === 'fake' ? 'danger' : 'warn',
    confidence,
    confidenceText: `${confidence}%`,
    brand: toText(result.brand, '未知品牌'),
    series: toText(result.series, '未知系列'),
    styleName: toText(result.styleName, '待识别款式'),
    styleCode: toText(result.styleCode, '未识别'),
    colorway: toText(result.colorway, '未识别'),
    matchedCatalog: toText(result.matchedCatalog, '未命中参考目录'),
    serviceModel: toText(result.model, '未知模型'),
    styleSummary: toText(result.styleSummary, '当前图片已完成初步鞋款识别。'),
    authenticitySummary: toText(result.authenticitySummary, '当前图片已完成初步真伪研判。'),
    remark: toText(result.remark, '建议结合更多角度图片与人工复核继续判断。'),
    imageCount: toText(result.imageCount, '0'),
    referenceCatalogLabel: Boolean(result.referenceCatalogUsed) ? '已启用' : '未命中',
    referencePoints: toStringArray(result.referencePoints),
    observedHighlights: toStringArray(result.observedHighlights),
    riskPoints: toStringArray(result.riskPoints),
    features: (result.features || []).map((item) => {
      const score = toScore(item.score)
      return {
        name: toText(item.name, '未命名维度'),
        score,
        scoreText: `${score}%`
      }
    }),
    candidates
  }
}
