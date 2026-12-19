export interface LobsterAgentImageAttachment {
  id: string
  filePath: string
  fileName: string
  mediaType: 'image'
}

export interface LobsterAgentAttachmentBundle {
  bundleId: string
  createdAt: number
  sourcePrompt?: string
  images: LobsterAgentImageAttachment[]
}

export interface LobsterAgentAttachmentQuery {
  lobsterAttachmentId?: string
  lobsterAttachmentCount?: string
  lobsterAutoRun?: string
}

const STORAGE_PREFIX = 'ballshow:lobster-agent-attachments:'
const MAX_IMAGE_COUNT = 6

const createBundleId = () => `lobster-assets-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

const getStorageKey = (bundleId: string) => `${STORAGE_PREFIX}${bundleId}`

const compactPrompt = (value?: string) => {
  const normalized = String(value || '').trim().replace(/\s+/g, ' ')
  return normalized.length > 120 ? normalized.slice(0, 120) : normalized
}

const resolveFileName = (filePath: string, index: number) => {
  const pathPart = String(filePath || '').split('?')[0].split('/').filter(Boolean).pop()
  return pathPart || `lobster-image-${index + 1}.jpg`
}

export const createLobsterImageAttachments = (filePaths: string[]): LobsterAgentImageAttachment[] =>
  filePaths
    .filter((filePath) => String(filePath || '').trim().length > 0)
    .slice(0, MAX_IMAGE_COUNT)
    .map((filePath, index) => ({
      id: `image-${Date.now()}-${index}`,
      filePath,
      fileName: resolveFileName(filePath, index),
      mediaType: 'image'
    }))

export const saveLobsterAgentAttachmentBundle = (
  images: LobsterAgentImageAttachment[],
  sourcePrompt?: string
) => {
  const safeImages = images.slice(0, MAX_IMAGE_COUNT)
  if (safeImages.length === 0) {
    return ''
  }

  const bundle: LobsterAgentAttachmentBundle = {
    bundleId: createBundleId(),
    createdAt: Date.now(),
    sourcePrompt: compactPrompt(sourcePrompt),
    images: safeImages
  }
  uni.setStorageSync(getStorageKey(bundle.bundleId), bundle)
  return bundle.bundleId
}

export const readLobsterAgentAttachmentBundle = (bundleId?: string) => {
  const safeBundleId = String(bundleId || '').trim()
  if (!safeBundleId) {
    return null
  }

  const bundle = uni.getStorageSync(getStorageKey(safeBundleId)) as LobsterAgentAttachmentBundle | null
  return bundle?.bundleId === safeBundleId && Array.isArray(bundle.images) ? bundle : null
}

export const clearLobsterAgentAttachmentBundle = (bundleId?: string) => {
  const safeBundleId = String(bundleId || '').trim()
  if (safeBundleId) {
    uni.removeStorageSync(getStorageKey(safeBundleId))
  }
}

export const buildLobsterAttachmentRouteParams = (
  bundleId?: string,
  imageCount = 0,
  autoRun = true
): LobsterAgentAttachmentQuery => {
  if (!bundleId || imageCount <= 0) {
    return {}
  }

  return {
    lobsterAttachmentId: bundleId,
    lobsterAttachmentCount: String(imageCount),
    lobsterAutoRun: autoRun ? '1' : '0'
  }
}

export const readLobsterAttachmentQuery = (
  query: LobsterAgentAttachmentQuery | null | undefined
) => ({
  bundleId: String(query?.lobsterAttachmentId || '').trim(),
  imageCount: Number(query?.lobsterAttachmentCount || 0) || 0,
  autoRun: query?.lobsterAutoRun === '1'
})

export const readFirstLobsterImageFromQuery = (
  query: LobsterAgentAttachmentQuery | null | undefined
) => {
  const { bundleId, autoRun } = readLobsterAttachmentQuery(query)
  const bundle = readLobsterAgentAttachmentBundle(bundleId)
  const image = bundle?.images[0] || null
  return {
    bundleId,
    autoRun,
    image,
    images: bundle?.images || []
  }
}

export const describeLobsterImages = (count: number) => `${Math.max(0, count)} 张图片`
