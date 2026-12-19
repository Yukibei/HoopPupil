export type RuntimePlatform = 'h5' | 'mp-weixin' | 'app-plus' | 'unknown'

export const resolveRuntimePlatform = (): RuntimePlatform => {
  // #ifdef MP-WEIXIN
  return 'mp-weixin'
  // #endif
  // #ifdef APP-PLUS
  return 'app-plus'
  // #endif
  // #ifdef H5
  return 'h5'
  // #endif
  return 'unknown'
}

export const getRuntimePlatformLabel = () => {
  const platform = resolveRuntimePlatform()

  if (platform === 'mp-weixin') {
    return '微信小程序'
  }

  if (platform === 'app-plus') {
    return 'App'
  }

  if (platform === 'h5') {
    return 'H5'
  }

  return '当前平台'
}

export const supportsLivePoseTraining = () => {
  const platform = resolveRuntimePlatform()
  return platform === 'h5' || platform === 'app-plus'
}

export const shouldUseSafeH5Effects = () => {
  if (resolveRuntimePlatform() !== 'h5' || !import.meta.env.DEV) {
    return false
  }

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false
  }

  const params = new URLSearchParams(window.location.search)
  if (params.get('safeEffects') === '0') {
    return false
  }

  if (params.get('safeEffects') === '1') {
    return true
  }

  const ua = navigator.userAgent.toLowerCase()
  const isWindows = ua.includes('windows')
  const isChromium = ua.includes('chrome') || ua.includes('edg') || ua.includes('chromium')

  return isWindows && isChromium
}
