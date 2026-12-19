export type PayChannel = 'mock' | 'alipay' | 'transfer'

export interface CheckoutChannelOption {
  key: PayChannel
  label: string
  tag: string
  logoSrc: string
}

export interface CheckoutAddressForm {
  recipientName: string
  recipientPhone: string
  regionText: string
  addressDetail: string
}

const ADDRESS_SEPARATOR = '｜'

export const checkoutChannelOptions: CheckoutChannelOption[] = [
  {
    key: 'mock',
    label: '微信支付',
    tag: '沙箱',
    logoSrc: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/market/payment-logos/wechat-pay.svg'
  },
  {
    key: 'alipay',
    label: '支付宝',
    tag: '联调',
    logoSrc: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/market/payment-logos/alipay.svg'
  },
  {
    key: 'transfer',
    label: '银行卡',
    tag: '转账',
    logoSrc: 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/market/payment-logos/unionpay.png'
  }
]

export const createEmptyCheckoutAddressForm = (): CheckoutAddressForm => ({
  recipientName: '',
  recipientPhone: '',
  regionText: '',
  addressDetail: ''
})

export const composeCheckoutAddress = (form: CheckoutAddressForm) =>
  [
    form.recipientName.trim(),
    form.recipientPhone.trim(),
    form.regionText.trim(),
    form.addressDetail.trim()
  ].join(ADDRESS_SEPARATOR)

export const parseCheckoutAddress = (value?: string): CheckoutAddressForm => {
  const normalized = String(value || '').trim()
  if (!normalized) {
    return createEmptyCheckoutAddressForm()
  }

  const parts = normalized.split(ADDRESS_SEPARATOR).map((item) => item.trim())
  if (parts.length < 4) {
    return {
      recipientName: '',
      recipientPhone: '',
      regionText: '',
      addressDetail: normalized
    }
  }

  return {
    recipientName: parts[0] || '',
    recipientPhone: parts[1] || '',
    regionText: parts[2] || '',
    addressDetail: parts.slice(3).join(ADDRESS_SEPARATOR)
  }
}
