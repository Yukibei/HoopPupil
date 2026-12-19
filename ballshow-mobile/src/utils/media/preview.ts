import { resolveDisplayImageUrl } from './display.js'

export interface PreviewImageRequest {
  current: string
  urls: string[]
}

const uniqueImages = (items: string[]) => Array.from(new Set(items.filter((item) => item.length > 0)))

export const resolvePreviewImageRequest = (
  current: string,
  urls?: string[]
): PreviewImageRequest | null => {
  const resolvedCurrent = resolveDisplayImageUrl(current)

  if (!resolvedCurrent) {
    return null
  }

  const sourceUrls = urls?.length ? urls : [current]
  const resolvedUrls = uniqueImages([
    resolvedCurrent,
    ...sourceUrls.map((item) => resolveDisplayImageUrl(item, resolvedCurrent))
  ])

  return {
    current: resolvedCurrent,
    urls: resolvedUrls.length ? resolvedUrls : [resolvedCurrent]
  }
}
