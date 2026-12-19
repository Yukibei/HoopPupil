import { getDemoAssetDefinition } from './demoAssetCatalog.js'

export async function fetchBuiltinDemoFile(assetKey, fetchImpl = (...args) => fetch(...args)) {
  const asset = getDemoAssetDefinition(assetKey)
  if (!asset) {
    throw new Error(`未找到内置演示素材: ${assetKey}`)
  }
  if (!asset.url) {
    throw new Error(`素材 ${assetKey} 不支持文件加载`)
  }

  const response = await fetchImpl(asset.url)
  if (!response?.ok) {
    throw new Error(`素材 ${assetKey} 加载失败`)
  }

  const blob = await response.blob()
  return new File([blob], asset.fileName || `${assetKey}.bin`, {
    type: asset.mimeType || blob.type || 'application/octet-stream'
  })
}
