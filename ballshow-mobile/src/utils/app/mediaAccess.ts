import { extractErrorMessage } from '../format'
import { resolveRuntimePlatform } from '../platform'

export type AppMediaKind = 'camera' | 'microphone'

interface AppPermissionRequestErrorLike {
  message?: string
}

interface AppPermissionRequestResultLike {
  granted?: string[]
  deniedPresent?: string[]
  deniedAlways?: string[]
}

interface AppPlusRuntimeLike {
  plus?: {
    os?: {
      name?: string
    }
    android?: {
      requestPermissions?: (
        permissions: string[],
        successCB?: (result: AppPermissionRequestResultLike) => void,
        errorCB?: (error: AppPermissionRequestErrorLike) => void
      ) => void
    }
  }
}

export interface AppMediaPermissionResult {
  granted: boolean
  denied: AppMediaKind[]
  permanentlyDenied: AppMediaKind[]
  errorMessage: string
}

const APP_ANDROID_PERMISSION_MAP: Record<AppMediaKind, string> = {
  camera: 'android.permission.CAMERA',
  microphone: 'android.permission.RECORD_AUDIO'
}

const PERMISSION_LABEL_MAP: Record<AppMediaKind, string> = {
  camera: '摄像头',
  microphone: '麦克风'
}

const resolveAppPlusRuntime = () => {
  // #ifdef APP-PLUS
  return (globalThis as typeof globalThis & AppPlusRuntimeLike).plus || null
  // #endif
  return null
}

const isAppPlusAndroidRuntime = () => {
  if (resolveRuntimePlatform() !== 'app-plus') {
    return false
  }

  const runtime = resolveAppPlusRuntime()
  return String(runtime?.os?.name || '').toLowerCase() === 'android'
}

const uniqueKinds = (kinds: AppMediaKind[]) =>
  Array.from(new Set(kinds))

const resolvePermissionKinds = (permissions: string[] = []) => {
  const permissionSet = new Set(permissions)
  return (Object.keys(APP_ANDROID_PERMISSION_MAP) as AppMediaKind[]).filter((kind) =>
    permissionSet.has(APP_ANDROID_PERMISSION_MAP[kind])
  )
}

const joinPermissionLabels = (kinds: AppMediaKind[]) => {
  const labels = uniqueKinds(kinds).map((kind) => PERMISSION_LABEL_MAP[kind])
  if (labels.length <= 1) {
    return labels[0] || '设备'
  }

  return `${labels.slice(0, -1).join('、')}和${labels[labels.length - 1]}`
}

export const buildMediaPermissionDeniedMessage = (
  kinds: AppMediaKind[],
  result?: Partial<AppMediaPermissionResult>
) => {
  const deniedKinds = [
    ...(result?.denied || []),
    ...(result?.permanentlyDenied || [])
  ] as AppMediaKind[]
  const targetKinds = deniedKinds.length > 0 ? deniedKinds : kinds
  const labels = joinPermissionLabels(targetKinds)

  if ((result?.permanentlyDenied?.length || 0) > 0) {
    return `请在系统设置中开启${labels}权限后重试。`
  }

  return `请允许${labels}权限后重试。`
}

export const requestAppMediaPermissions = async (
  kinds: AppMediaKind[]
): Promise<AppMediaPermissionResult> => {
  const normalizedKinds = uniqueKinds(kinds)
  if (normalizedKinds.length === 0 || !isAppPlusAndroidRuntime()) {
    return {
      granted: true,
      denied: [],
      permanentlyDenied: [],
      errorMessage: ''
    }
  }

  const runtime = resolveAppPlusRuntime()
  const requestPermissions = runtime?.android?.requestPermissions
  if (typeof requestPermissions !== 'function') {
    return {
      granted: true,
      denied: [],
      permanentlyDenied: [],
      errorMessage: ''
    }
  }

  return new Promise((resolve) => {
    requestPermissions(
      normalizedKinds.map((kind) => APP_ANDROID_PERMISSION_MAP[kind]),
      (result) => {
        const denied = resolvePermissionKinds(result?.deniedPresent)
        const permanentlyDenied = resolvePermissionKinds(result?.deniedAlways)
        resolve({
          granted: denied.length === 0 && permanentlyDenied.length === 0,
          denied,
          permanentlyDenied,
          errorMessage: ''
        })
      },
      (error) => {
        resolve({
          granted: false,
          denied: normalizedKinds,
          permanentlyDenied: [],
          errorMessage: String(error?.message || '权限请求失败').trim()
        })
      }
    )
  })
}

export const buildMediaCaptureErrorMessage = (
  error: unknown,
  options: {
    featureLabel: string
    kinds: AppMediaKind[]
  }
) => {
  const rawMessage = extractErrorMessage(error)
  const normalizedMessage = rawMessage.toLowerCase()
  const errorName =
    error instanceof Error
      ? error.name.toLowerCase()
      : String((error as { name?: string } | null)?.name || '').toLowerCase()
  const labels = joinPermissionLabels(options.kinds)

  if (
    errorName.includes('notallowed') ||
    errorName.includes('permission') ||
    normalizedMessage.includes('permission denied') ||
    normalizedMessage.includes('permission dismissed')
  ) {
    return `${options.featureLabel}需要${labels}权限，请在系统设置中允许后重试。`
  }

  if (
    errorName.includes('notfound') ||
    normalizedMessage.includes('requested device not found')
  ) {
    return `当前设备没有可用${labels}，请检查系统设备后重试。`
  }

  if (
    errorName.includes('notreadable') ||
    errorName.includes('trackstart') ||
    normalizedMessage.includes('could not start video source') ||
    normalizedMessage.includes('device in use')
  ) {
    return `${labels}可能正被其他应用占用，请关闭后重试。`
  }

  if (errorName.includes('security')) {
    return `${options.featureLabel}当前运行环境无法访问${labels}。`
  }

  if (errorName.includes('overconstrained')) {
    return `${options.featureLabel}请求的设备参数不可用，请稍后重试。`
  }

  if (errorName.includes('abort')) {
    return `${options.featureLabel}启动被中断，请重试。`
  }

  if (rawMessage) {
    return rawMessage
  }

  return `${options.featureLabel}启动失败，请检查${labels}权限和系统设置。`
}
