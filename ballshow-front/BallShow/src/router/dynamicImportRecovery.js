const RECOVERY_STORAGE_KEY = 'ballshow:vite-dynamic-import-recovery'
const RECOVERY_WINDOW_MS = 15000

const RECOVERABLE_ERROR_PATTERNS = [
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /Outdated Optimize Dep/i
]

export function getDynamicImportErrorMessage(error) {
  if (!error) {
    return ''
  }
  if (typeof error === 'string') {
    return error
  }
  if (typeof error.message === 'string') {
    return error.message
  }
  if (typeof error.payload?.message === 'string') {
    return error.payload.message
  }
  try {
    return JSON.stringify(error)
  } catch {
    return String(error)
  }
}

export function shouldRecoverFromDynamicImportError(error) {
  const message = getDynamicImportErrorMessage(error)
  return RECOVERABLE_ERROR_PATTERNS.some((pattern) => pattern.test(message))
}

function getCurrentFullPath(locationLike) {
  return `${locationLike.pathname || '/'}${locationLike.search || ''}${locationLike.hash || ''}`
}

function parseRecoveryRecord(rawValue) {
  if (!rawValue) {
    return null
  }
  try {
    const parsed = JSON.parse(rawValue)
    if (typeof parsed?.path !== 'string' || typeof parsed?.at !== 'number') {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function readRecoveryRecord(storage) {
  return parseRecoveryRecord(storage?.getItem?.(RECOVERY_STORAGE_KEY))
}

export function canAttemptDynamicImportRecovery(storage, targetPath, now = Date.now()) {
  const record = readRecoveryRecord(storage)
  if (!record) {
    return true
  }
  if (record.path !== targetPath) {
    return true
  }
  return now - record.at > RECOVERY_WINDOW_MS
}

export function markDynamicImportRecovery(storage, targetPath, now = Date.now()) {
  storage?.setItem?.(RECOVERY_STORAGE_KEY, JSON.stringify({ path: targetPath, at: now }))
}

export function clearDynamicImportRecovery(storage, targetPath) {
  const record = readRecoveryRecord(storage)
  if (!record) {
    return
  }
  if (!targetPath || record.path === targetPath) {
    storage?.removeItem?.(RECOVERY_STORAGE_KEY)
  }
}

export function createRecoveryHref(locationLike, targetPath) {
  return new URL(targetPath || getCurrentFullPath(locationLike), locationLike.origin).toString()
}

function recoverDynamicImport(error, targetPath, env, force = false) {
  if (!force && !shouldRecoverFromDynamicImportError(error)) {
    return false
  }

  const resolvedTargetPath = targetPath || getCurrentFullPath(env.location)
  if (!canAttemptDynamicImportRecovery(env.storage, resolvedTargetPath)) {
    return false
  }

  markDynamicImportRecovery(env.storage, resolvedTargetPath)
  env.location.assign(createRecoveryHref(env.location, resolvedTargetPath))
  return true
}

export function installDynamicImportRecovery(router, options = {}) {
  const runtimeWindow = options.window || (typeof window !== 'undefined' ? window : null)
  if (!runtimeWindow || !router) {
    return
  }

  const env = {
    window: runtimeWindow,
    location: runtimeWindow.location,
    storage: runtimeWindow.sessionStorage,
    ...options
  }

  if (!env.location || !env.storage || typeof env.window?.addEventListener !== 'function') {
    return
  }

  router.onError((error, to) => {
    recoverDynamicImport(error, to?.fullPath, env)
  })

  router.afterEach((to) => {
    clearDynamicImportRecovery(env.storage, to?.fullPath)
  })

  env.window.addEventListener('vite:preloadError', (event) => {
    event?.preventDefault?.()
    recoverDynamicImport(event?.payload || event, getCurrentFullPath(env.location), env, true)
  })
}
