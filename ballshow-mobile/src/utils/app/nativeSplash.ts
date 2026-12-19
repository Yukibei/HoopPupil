import { resolveRuntimePlatform } from '../platform'
import { writeDiagnosticLog } from './diagnosticLog'

interface PlusNavigatorLike {
  closeSplashscreen?: () => void
  hasSplashscreen?: () => boolean
}

interface PlusRuntimeLike {
  navigator?: PlusNavigatorLike
}

type RuntimeScopeLike = typeof globalThis & {
  plus?: PlusRuntimeLike
}

const NATIVE_SPLASH_RETRY_MS = 180
const NATIVE_SPLASH_MAX_WAIT_MS = 12000
const NATIVE_SPLASH_LOG_PREFIX = '[ballshow-mobile][native-splash]'

let closeAttemptTimer: ReturnType<typeof setTimeout> | null = null
let closeAttemptStartedAt = 0
let closeAttemptReason = ''

const isAppRuntime = () => resolveRuntimePlatform() === 'app-plus'

const readNavigator = () => {
  const runtimeScope = globalThis as RuntimeScopeLike
  return runtimeScope.plus?.navigator
}

const clearCloseAttemptTimer = () => {
  if (!closeAttemptTimer) {
    return
  }

  clearTimeout(closeAttemptTimer)
  closeAttemptTimer = null
}

const resetCloseAttemptState = () => {
  clearCloseAttemptTimer()
  closeAttemptStartedAt = 0
  closeAttemptReason = ''
}

const logNativeSplash = (tag: string, payload?: unknown, level: 'log' | 'warn' | 'error' = 'log') => {
  writeDiagnosticLog(NATIVE_SPLASH_LOG_PREFIX, tag, payload, level)
}

const tryCloseNativeSplashscreen = () => {
  if (!isAppRuntime()) {
    resetCloseAttemptState()
    return true
  }

  const navigator = readNavigator()
  if (!navigator?.closeSplashscreen) {
    return false
  }

  try {
    navigator.closeSplashscreen()
    return navigator.hasSplashscreen ? !navigator.hasSplashscreen() : true
  } catch (error) {
    logNativeSplash('close failed', {
      message: error instanceof Error ? error.message : String(error)
    }, 'error')
    return false
  }
}

const scheduleNextCloseAttempt = () => {
  clearCloseAttemptTimer()
  closeAttemptTimer = setTimeout(() => {
    if (tryCloseNativeSplashscreen()) {
      logNativeSplash('closed', { reason: closeAttemptReason || 'unknown' })
      resetCloseAttemptState()
      return
    }

    if (Date.now() - closeAttemptStartedAt >= NATIVE_SPLASH_MAX_WAIT_MS) {
      logNativeSplash('close timed out', {
        reason: closeAttemptReason || 'unknown',
        timeoutMs: NATIVE_SPLASH_MAX_WAIT_MS
      }, 'warn')
      resetCloseAttemptState()
      return
    }

    scheduleNextCloseAttempt()
  }, NATIVE_SPLASH_RETRY_MS)
}

export const requestNativeSplashClose = (reason: string) => {
  if (!isAppRuntime()) {
    return
  }

  logNativeSplash('close requested', { reason })
  const pendingReason = closeAttemptReason
  closeAttemptReason = reason
  if (tryCloseNativeSplashscreen()) {
    logNativeSplash('closed immediately', { reason })
    resetCloseAttemptState()
    return
  }

  if (closeAttemptStartedAt > 0) {
    logNativeSplash('close already pending', {
      reason,
      pendingReason
    })
    return
  }

  closeAttemptStartedAt = Date.now()
  scheduleNextCloseAttempt()
}

export const cancelNativeSplashCloseRequest = () => {
  resetCloseAttemptState()
}
