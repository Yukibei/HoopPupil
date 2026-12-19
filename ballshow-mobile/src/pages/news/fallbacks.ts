const newsPhotoFallbacks = [
  'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/placeholders/news-fallback-photo-1.webp',
  'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/placeholders/news-fallback-photo-2.webp',
  'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/placeholders/news-fallback-photo-3.webp'
] as const

const hashSeed = (seed: string) =>
  Array.from(seed).reduce((total, char, index) => total + char.charCodeAt(0) * (index + 1), 0)

export const pickNewsPhotoFallback = (seed?: string | number | null) => {
  const normalizedSeed = String(seed || '')
  const fallbackIndex = hashSeed(normalizedSeed) % newsPhotoFallbacks.length
  return newsPhotoFallbacks[fallbackIndex]
}

export const newsCardPhotoFallback = newsPhotoFallbacks[0]
