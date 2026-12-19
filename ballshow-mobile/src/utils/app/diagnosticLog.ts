type LogLevel = 'log' | 'warn' | 'error'

type AndroidLogClass = {
  i?: (tag: string, message: string) => number
  w?: (tag: string, message: string) => number
  e?: (tag: string, message: string) => number
}

type AppPlusRuntime = typeof globalThis & {
  plus?: {
    os?: { name?: string }
    android?: {
      importClass?: (className: string) => AndroidLogClass
    }
  }
}

const DEFAULT_TAG = 'BALLSHOW-DIAG'
let cachedAndroidLogClass: AndroidLogClass | null | undefined

const serializePayload = (payload: unknown) => {
  if (payload === undefined) {
    return ''
  }

  if (typeof payload === 'string') {
    return payload
  }

  try {
    return JSON.stringify(payload)
  } catch {
    return String(payload)
  }
}

const normalizeAndroidTag = (prefix: string) => {
  const raw = String(prefix || '')
    .replace(/[\[\]\s]/g, '')
    .replace(/[^A-Za-z0-9_.-]/g, '')
    .trim()

  return (raw || DEFAULT_TAG).slice(0, 23)
}

const resolveAndroidLogClass = () => {
  if (cachedAndroidLogClass !== undefined) {
    return cachedAndroidLogClass
  }

  cachedAndroidLogClass = null

  try {
    const runtime = globalThis as AppPlusRuntime
    const plus = runtime.plus
    if (plus?.os?.name?.toLowerCase() !== 'android') {
      return cachedAndroidLogClass
    }

    const importClass = plus.android?.importClass
    if (typeof importClass !== 'function') {
      return cachedAndroidLogClass
    }

    const logClass = importClass('android.util.Log')
    if (logClass) {
      cachedAndroidLogClass = logClass
    }
  } catch {
    cachedAndroidLogClass = null
  }

  return cachedAndroidLogClass
}

const emitAndroidLog = (tag: string, message: string, level: LogLevel) => {
  try {
    const androidLog = resolveAndroidLogClass()
    if (!androidLog) {
      return false
    }

    if (level === 'error' && typeof androidLog.e === 'function') {
      androidLog.e(tag, message)
      return true
    }

    if (level === 'warn' && typeof androidLog.w === 'function') {
      androidLog.w(tag, message)
      return true
    }

    if (typeof androidLog.i === 'function') {
      androidLog.i(tag, message)
      return true
    }
  } catch {
    return false
  }

  return false
}

export const writeDiagnosticLog = (
  prefix: string,
  tag: string,
  payload?: unknown,
  level: LogLevel = 'log'
) => {
  const serializedPayload = serializePayload(payload)
  const fullMessage = serializedPayload
    ? `${prefix} ${tag} ${serializedPayload}`
    : `${prefix} ${tag}`

  if (level === 'error') {
    payload === undefined ? console.error(fullMessage) : console.error(fullMessage, payload)
  } else if (level === 'warn') {
    payload === undefined ? console.warn(fullMessage) : console.warn(fullMessage, payload)
  } else {
    payload === undefined ? console.log(fullMessage) : console.log(fullMessage, payload)
  }

  emitAndroidLog(normalizeAndroidTag(prefix), fullMessage, level)
}
