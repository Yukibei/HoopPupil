export interface MarketPublishAgentDraftParams {
  draftType: 'agent'
  shoeName?: string
  brand?: string
  size?: string
  price?: string
  condition?: string
  description?: string
}

export interface MarketPublishAgentDraftQuery {
  draftType?: string
  shoeName?: string
  brand?: string
  size?: string
  price?: string
  condition?: string
  description?: string
}

export interface MarketPublishAgentFormTarget {
  shoeName: string
  brand: string
  size: string
  price: string
  condition: string
  description: string
}

const BRAND_RULES = [
  { value: 'Nike', keywords: ['nike', '耐克'] },
  { value: 'Jordan', keywords: ['jordan', '乔丹', 'aj'] },
  { value: 'Adidas', keywords: ['adidas', '阿迪', '阿迪达斯'] },
  { value: 'Li-Ning', keywords: ['li-ning', 'lining', '李宁'] },
  { value: 'ANTA', keywords: ['anta', '安踏'] }
] as const

const CONDITION_RULES = [
  { value: 'new', keywords: ['全新', '未穿', '未下地', '原盒全新'] },
  { value: 'like_new', keywords: ['近新', '九成新', '95新', '9成新', '只穿过一次'] },
  { value: 'used', keywords: ['二手', '实战过', '有磨损', '穿过'] }
] as const

const stripAgentNarration = (value: string) =>
  String(value || '')
    .trim()
    .replace(/^(?:小龙虾|openclaw|lobster)\s*(?:已)?(?:根据|按照|按)?(?:你的)?(?:口令|描述|要求)?(?:为你|帮你)?(?:生成|创建|整理|预填|准备)?(?:了|好)?(?:出售草稿|商品描述|成色概述|描述|文案)?[，,。:：\s-]*/iu, '')
    .replace(/^(?:根据|按照|按)(?:你的)?(?:口令|描述|要求)[，,。:：\s-]*/u, '')
    .replace(/^(?:已为你|我已为你|为你|帮你)(?:生成|创建|整理|预填|准备)(?:了|好)?(?:出售草稿|商品描述|成色概述|描述|文案)?[，,。:：\s-]*/u, '')
    .trim()

const cleanDraftText = (goal: string) =>
  stripAgentNarration(goal)
    .replace(/^(请|麻烦)?(帮我|我要|我想|我准备)?(发布|卖|出售|上架)(一双|双|我的)?(球鞋|鞋|商品)?[，,。:：\s]*/u, '')
    .trim()

const compactText = (value?: string, maxLength = 80) => {
  const normalized = String(value || '').trim().replace(/\s+/g, ' ')
  return normalized.length > maxLength ? normalized.slice(0, maxLength) : normalized
}

const readFirstMatch = (value: string, patterns: RegExp[]) => {
  for (const pattern of patterns) {
    const match = value.match(pattern)
    const captured = match?.find((item, index) => index > 0 && Boolean(item))
    if (captured) {
      return captured
    }
  }
  return ''
}

const resolveBrand = (value: string) => {
  const normalized = value.toLowerCase()
  return BRAND_RULES.find((rule) =>
    rule.keywords.some((keyword) => normalized.includes(keyword.toLowerCase()))
  )?.value
}

const resolveCondition = (value: string) =>
  CONDITION_RULES.find((rule) => rule.keywords.some((keyword) => value.includes(keyword)))?.value

const extractPrice = (value: string) =>
  readFirstMatch(value, [
    /(?:￥|¥)\s*(\d+(?:\.\d{1,2})?)/u,
    /(?:价格|售价|卖价)\s*[:：]?\s*(\d+(?:\.\d{1,2})?)/u,
    /(\d+(?:\.\d{1,2})?)\s*(?:元|块|rmb)/iu
  ])

const extractSize = (value: string) =>
  readFirstMatch(value, [
    /(?:尺码|码数|size)\s*[:：]?\s*([0-9]{1,2}(?:\.[0-9])?)/iu,
    /(?:us)\s*([0-9]{1,2}(?:\.[0-9])?)/iu,
    /([3-5][0-9](?:\.[0-9])?)\s*码/u
  ])

const stripDraftNoise = (value: string) =>
  stripAgentNarration(value)
    .replace(/(?:￥|¥)\s*\d+(?:\.\d{1,2})?/gu, '')
    .replace(/(?:价格|售价|卖价)\s*[:：]?\s*\d+(?:\.\d{1,2})?/gu, '')
    .replace(/\d+(?:\.\d{1,2})?\s*(?:元|块|rmb)/giu, '')
    .replace(/(?:尺码|码数|size)\s*[:：]?\s*[0-9]{1,2}(?:\.[0-9])?/giu, '')
    .replace(/(?:us)\s*[0-9]{1,2}(?:\.[0-9])?/giu, '')
    .replace(/[3-5][0-9](?:\.[0-9])?\s*码/gu, '')
    .replace(/全新|未穿|未下地|原盒全新|近新|九成新|95新|9成新|只穿过一次|二手|实战过|有磨损|穿过/gu, '')
    .replace(/[，,。；;]+/gu, ' ')
    .trim()

const decodeQueryValue = (value?: string) => {
  const normalized = String(value || '').trim()
  if (!normalized) {
    return ''
  }

  try {
    return decodeURIComponent(normalized)
  } catch {
    return normalized
  }
}

export const resolveMarketPublishAgentDraftParams = (goal: string): MarketPublishAgentDraftParams => {
  const cleaned = cleanDraftText(goal)
  const price = extractPrice(cleaned)
  const size = extractSize(cleaned)
  const brand = resolveBrand(cleaned)
  const condition = resolveCondition(cleaned)
  const shoeName = compactText(stripDraftNoise(cleaned), 36)

  return {
    draftType: 'agent',
    shoeName: shoeName || (brand ? `${brand} 篮球鞋` : undefined),
    brand,
    size: compactText(size, 12),
    price: compactText(price, 12),
    condition,
    description: cleaned ? compactText(stripAgentNarration(cleaned), 120) : undefined
  }
}

export const applyMarketPublishAgentDraft = (
  query: MarketPublishAgentDraftQuery | null | undefined,
  formState: MarketPublishAgentFormTarget
) => {
  if (query?.draftType !== 'agent') {
    return ''
  }

  const appliedFields: string[] = []
  const applyField = (key: keyof MarketPublishAgentFormTarget, label: string, maxLength = 80) => {
    const value = compactText(stripAgentNarration(decodeQueryValue(query[key])), maxLength)
    if (!value) {
      return
    }
    formState[key] = value
    appliedFields.push(label)
  }

  applyField('shoeName', '标题', 36)
  applyField('brand', '品牌', 20)
  applyField('size', '尺码', 12)
  applyField('price', '售价', 12)
  applyField('condition', '成色', 16)
  applyField('description', '描述', 140)

  return appliedFields.length
    ? `小龙虾已预填${appliedFields.join('、')}`
    : '小龙虾已打开出售草稿'
}
