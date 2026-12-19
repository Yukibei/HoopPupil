export interface MarketOption {
  label: string
  value: string
}

export interface UploadedMarketImage {
  url: string
  displayUrl?: string
  name: string
}

export interface NormalizedMarketShoe {
  shoeId: string
  shoeName: string
  brand: string
  model: string
  size: string
  color: string
  priceText: string
  originalPriceText: string
  coverImg: string
  images: string[]
  condition: string
  conditionLabel: string
  description: string
  sellerId: string
  status: string
  statusLabel: string
  statusTone: 'sale' | 'busy' | 'sold'
  viewCount: string
  stock: string
  createTime: string
}

export interface NormalizedMarketSeller {
  userId: string
  nickName: string
  avatar: string
  onSaleCount: string
}

export interface NormalizedMarketReview {
  reviewId: string
  tradeId: string
  shoeId: string
  userId: string
  userName: string
  avatar: string
  rating: number
  ratingText: string
  content: string
  images: string[]
  createTime: string
}

export interface MarketTradeAction {
  key: 'pay' | 'cancel' | 'ship' | 'confirm' | 'review' | 'refund'
  label: string
  tone: 'primary' | 'secondary' | 'ghost'
}

export interface NormalizedMarketTrade {
  tradeId: string
  shoeId: string
  shoeName: string
  coverImg: string
  brand: string
  size: string
  condition: string
  conditionLabel: string
  priceText: string
  status: string
  statusLabel: string
  orderNo: string
  payChannel: string
  payChannelLabel: string
  payTime: string
  expireTime: string
  createTime: string
  shipNo: string
  address: string
  roleLabel: string
  isBuyer: boolean
  isSeller: boolean
  actions: MarketTradeAction[]
}

export interface NormalizedMarketRefund {
  refundId: string
  tradeId: string
  orderNo: string
  shoeName: string
  amountText: string
  reason: string
  status: string
  statusLabel: string
  auditRemark: string
  auditTime: string
  refundTime: string
  createTime: string
  tradeStatus: string
  tradeStatusLabel: string
  roleLabel: string
  isBuyer: boolean
  isSeller: boolean
  canAudit: boolean
}

export interface NormalizedMarketVerifyFeature {
  name: string
  score: number
  scoreText: string
}

export interface NormalizedMarketVerifyCandidate {
  label: string
  brand: string
  styleName: string
}

export interface NormalizedMarketVerifyResult {
  verdict: string
  verdictLabel: string
  verdictTone: 'safe' | 'warn' | 'danger'
  confidence: number
  confidenceText: string
  brand: string
  series: string
  styleName: string
  styleCode: string
  colorway: string
  matchedCatalog: string
  serviceModel: string
  styleSummary: string
  authenticitySummary: string
  remark: string
  imageCount: string
  referenceCatalogLabel: string
  referencePoints: string[]
  observedHighlights: string[]
  riskPoints: string[]
  features: NormalizedMarketVerifyFeature[]
  candidates: NormalizedMarketVerifyCandidate[]
}
