import type { UploadedMarketImage } from './types'
import { resolveDisplayImageUrl } from '../media/display'
import { marketFallbackLocalImage } from '../media/localGallery'

export const toText = (value: unknown, fallback: string) => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }

  return String(value)
}

export const formatPrice = (value: unknown, fallback = '¥0.00') => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }

  const amount = Number(value)
  return Number.isNaN(amount) ? `¥${value}` : `¥${amount.toFixed(2)}`
}

export const parseImageList = (images?: string, coverImg?: string) => {
  const imageList = (images || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  if (imageList.length > 0) {
    return imageList
  }

  return coverImg ? [coverImg] : []
}

export const toStringArray = (value: unknown) => {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item || '').trim())
      .filter(Boolean)
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    return [value.trim()]
  }

  return []
}

export const toScore = (value: unknown) => {
  const score = Number(value)
  if (Number.isNaN(score)) {
    return 0
  }

  return Math.max(0, Math.min(100, Math.round(score)))
}

export const buildMarketImageValue = (images: UploadedMarketImage[]) =>
  images
    .map((item) => item.url.trim())
    .filter(Boolean)
    .join(',')

export const createMarketUploadItem = (url: string, name: string): UploadedMarketImage => ({
  url,
  displayUrl: resolveDisplayImageUrl(url, marketFallbackLocalImage),
  name
})

export const buildMockShipNo = (tradeId: string) =>
  `MOCKSHIP-${tradeId || 'X'}-${Date.now()}`
