import { resolveRuntimePlatform } from '../platform'

interface NativeBitmapSaveOptions {
  overwrite?: boolean
  format?: 'png' | 'jpg'
  quality?: number
}

interface NativeBitmapRuntime {
  loadBase64Data(
    data: string,
    successCallback: () => void,
    errorCallback: (error?: { message?: string }) => void
  ): void
  save(
    path: string,
    options: NativeBitmapSaveOptions,
    successCallback: () => void,
    errorCallback: (error?: { message?: string }) => void
  ): void
  clear(): void
}

interface NativeBitmapFactory {
  new (id: string): NativeBitmapRuntime
}

interface PlusRuntimeLike {
  io: {
    convertLocalFileSystemURL(path: string): string
  }
  nativeObj: {
    Bitmap: NativeBitmapFactory
  }
}

interface MiniProgramFileSystemManager {
  writeFile(options: {
    filePath: string
    data: string
    encoding: 'base64'
    success?: () => void
    fail?: (error?: { errMsg?: string }) => void
  }): void
}

interface MiniProgramRuntimeLike {
  env: {
    USER_DATA_PATH: string
  }
  getFileSystemManager(): MiniProgramFileSystemManager
}

interface CaptchaPayload {
  base64Data: string
  fileExtension: 'gif' | 'png' | 'jpg'
  mimeType: 'image/gif' | 'image/png' | 'image/jpeg'
}

const DATA_URL_PATTERN = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/i

const buildCaptchaDataUrl = (payload: CaptchaPayload) => `data:${payload.mimeType};base64,${payload.base64Data}`

const resolveCaptchaFileExtension = (mimeType: string): CaptchaPayload['fileExtension'] => {
  if (mimeType === 'image/png') {
    return 'png'
  }

  if (mimeType === 'image/jpeg') {
    return 'jpg'
  }

  return 'gif'
}

const normalizeCaptchaPayload = (rawValue: string): CaptchaPayload => {
  const normalizedValue = rawValue.trim()
  const dataUrlMatch = normalizedValue.match(DATA_URL_PATTERN)

  if (!dataUrlMatch) {
    return {
      base64Data: normalizedValue,
      fileExtension: 'gif',
      mimeType: 'image/gif'
    }
  }

  const mimeType =
    dataUrlMatch[1].toLowerCase() === 'image/png'
      ? 'image/png'
      : dataUrlMatch[1].toLowerCase() === 'image/jpeg'
        ? 'image/jpeg'
        : 'image/gif'

  return {
    base64Data: dataUrlMatch[2],
    fileExtension: resolveCaptchaFileExtension(mimeType),
    mimeType
  }
}

const resolvePlusRuntime = (): PlusRuntimeLike | null => {
  if (resolveRuntimePlatform() !== 'app-plus') {
    return null
  }

  const runtimeScope = globalThis as typeof globalThis & { plus?: PlusRuntimeLike }
  return runtimeScope.plus ?? null
}

const resolveMiniProgramRuntime = (): MiniProgramRuntimeLike | null => {
  if (resolveRuntimePlatform() !== 'mp-weixin') {
    return null
  }

  const runtimeScope = globalThis as typeof globalThis & { wx?: MiniProgramRuntimeLike }
  return runtimeScope.wx ?? null
}

const buildCaptchaFilePath = () => `_doc/captcha/captcha-${Date.now()}.png`

const buildMiniProgramCaptchaPath = (
  runtime: MiniProgramRuntimeLike,
  payload: CaptchaPayload
) => `${runtime.env.USER_DATA_PATH}/captcha-${Date.now()}.${payload.fileExtension}`

const resolveMiniProgramCaptchaSource = (
  runtime: MiniProgramRuntimeLike,
  payload: CaptchaPayload
) =>
  new Promise<string>((resolve) => {
    const fallbackSource = buildCaptchaDataUrl(payload)
    const targetPath = buildMiniProgramCaptchaPath(runtime, payload)

    runtime.getFileSystemManager().writeFile({
      filePath: targetPath,
      data: payload.base64Data,
      encoding: 'base64',
      success: () => {
        resolve(targetPath)
      },
      fail: () => {
        resolve(fallbackSource)
      }
    })
  })

export const resolveCaptchaImageSource = async (base64: string) => {
  const normalizedBase64 = base64.trim()

  if (normalizedBase64.length === 0) {
    return ''
  }

  const payload = normalizeCaptchaPayload(normalizedBase64)
  const fallbackSource = buildCaptchaDataUrl(payload)
  const plusRuntime = resolvePlusRuntime()

  if (plusRuntime) {
    const bitmap = new plusRuntime.nativeObj.Bitmap(`captcha_${Date.now()}`)
    const targetPath = buildCaptchaFilePath()

    return new Promise<string>((resolve) => {
      bitmap.loadBase64Data(
        payload.base64Data,
        () => {
          bitmap.save(
            targetPath,
            {
              overwrite: true,
              format: 'png',
              quality: 100
            },
            () => {
              const resolvedPath = plusRuntime.io.convertLocalFileSystemURL(targetPath)
              bitmap.clear()
              resolve(resolvedPath || targetPath)
            },
            () => {
              bitmap.clear()
              resolve(fallbackSource)
            }
          )
        },
        () => {
          bitmap.clear()
          resolve(fallbackSource)
        }
      )
    })
  }

  const miniProgramRuntime = resolveMiniProgramRuntime()
  if (miniProgramRuntime) {
    return resolveMiniProgramCaptchaSource(miniProgramRuntime, payload)
  }

  return fallbackSource
}
