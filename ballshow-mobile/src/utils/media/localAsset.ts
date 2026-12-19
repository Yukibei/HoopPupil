const LOCAL_ASSET_VERSION = '20260417-h5-static-fix-2'

const LOCAL_ASSET_PREFIXES = ['https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/', 'https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/img/'] as const

const shouldVersionLocalAsset = (value: string) =>
  LOCAL_ASSET_PREFIXES.some((prefix) => value.startsWith(prefix))

export const withLocalAssetVersion = (value: string) => {
  const normalizedValue = value.trim()
  if (!shouldVersionLocalAsset(normalizedValue)) {
    return normalizedValue
  }

  const separator = normalizedValue.includes('?') ? '&' : '?'
  return `${normalizedValue}${separator}v=${LOCAL_ASSET_VERSION}`
}
