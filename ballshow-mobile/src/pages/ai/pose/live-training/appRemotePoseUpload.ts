export interface PreparedAppRemotePoseUpload {
  uploadPath: string
  compressed: boolean
  fallbackReason: string
}

const APP_REMOTE_POSE_COMPRESSED_PATH = '_doc/pose-live-training-remote.jpg'
const APP_REMOTE_POSE_COMPRESSED_WIDTH = '720px'
const APP_REMOTE_POSE_COMPRESSED_QUALITY = 55
const APP_REMOTE_POSE_COMPRESSED_RETRY_DELAY_MS = 80

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const resolveCompressedOutputPath = () => {
  const runtime = globalThis as typeof globalThis & {
    plus?: {
      io?: { convertLocalFileSystemURL?: (path: string) => string }
    }
  }
  const resolved = runtime.plus?.io?.convertLocalFileSystemURL?.(APP_REMOTE_POSE_COMPRESSED_PATH)
  return typeof resolved === 'string' && resolved.trim()
    ? resolved.trim()
    : APP_REMOTE_POSE_COMPRESSED_PATH
}

const resolvePlusErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim()
  }
  if (typeof error === 'string' && error.trim()) {
    return error.trim()
  }
  if (error && typeof error === 'object') {
    const candidate = (error as { message?: unknown }).message
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim()
    }
  }
  return fallback
}

const canUsePlusCompressImage = () => {
  const runtime = globalThis as typeof globalThis & {
    plus?: {
      zip?: {
        compressImage?: (
          options: Record<string, unknown>,
          successCB?: (result: unknown) => void,
          errorCB?: (error: unknown) => void
        ) => void
      }
    }
  }
  return typeof runtime.plus?.zip?.compressImage === 'function'
}

const compressImageOnce = (sourcePath: string) =>
  new Promise<string>((resolve, reject) => {
    const runtime = globalThis as typeof globalThis & {
      plus?: {
        zip?: {
          compressImage?: (
            options: Record<string, unknown>,
            successCB?: (result: unknown) => void,
            errorCB?: (error: unknown) => void
          ) => void
        }
      }
    }
    const compressImage = runtime.plus?.zip?.compressImage
    if (typeof compressImage !== 'function') {
      reject(new Error('plus.zip.compressImage unavailable'))
      return
    }
    try {
      compressImage(
        {
          src: sourcePath,
          dst: APP_REMOTE_POSE_COMPRESSED_PATH,
          overwrite: true,
          format: 'jpg',
          quality: APP_REMOTE_POSE_COMPRESSED_QUALITY,
          width: APP_REMOTE_POSE_COMPRESSED_WIDTH,
          height: 'auto'
        },
        () => resolve(resolveCompressedOutputPath()),
        (error) => reject(new Error(resolvePlusErrorMessage(error, '快照压缩失败')))
      )
    } catch (error) {
      reject(new Error(resolvePlusErrorMessage(error, '快照压缩失败')))
    }
  })

export const prepareAppRemotePoseUploadPath = async (sourcePath: string): Promise<PreparedAppRemotePoseUpload> => {
  const cleanPath = String(sourcePath || '').trim()
  if (!cleanPath) {
    return {
      uploadPath: '',
      compressed: false,
      fallbackReason: 'empty-source-path'
    }
  }

  if (!canUsePlusCompressImage()) {
    return {
      uploadPath: cleanPath,
      compressed: false,
      fallbackReason: 'compress-unavailable'
    }
  }

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return {
        uploadPath: await compressImageOnce(cleanPath),
        compressed: true,
        fallbackReason: ''
      }
    } catch (error) {
      if (attempt === 0) {
        await sleep(APP_REMOTE_POSE_COMPRESSED_RETRY_DELAY_MS)
        continue
      }
      return {
        uploadPath: cleanPath,
        compressed: false,
        fallbackReason: resolvePlusErrorMessage(error, '快照压缩失败')
      }
    }
  }

  return {
    uploadPath: cleanPath,
    compressed: false,
    fallbackReason: '快照压缩失败'
  }
}
