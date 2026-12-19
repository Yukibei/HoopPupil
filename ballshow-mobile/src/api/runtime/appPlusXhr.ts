import { resolveRuntimePlatform } from '../../utils/platform.js'

type AppPlusRequestMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'OPTIONS' | 'HEAD'

interface AppPlusXhrOptions {
  url: string
  method: AppPlusRequestMethod
  data?: unknown
  timeout: number
  header: Record<string, string>
}

interface AppPlusXhrResponse<TResponse> {
  statusCode: number
  data: TResponse
}

interface NativeAppPlusXhr {
  readyState: number
  status: number
  responseText: string
  timeout: number
  onreadystatechange: (() => void) | null
  onerror: ((error?: { message?: string }) => void) | null
  ontimeout: (() => void) | null
  onabort: (() => void) | null
  open(method: string, url: string, async?: boolean): void
  setRequestHeader(name: string, value: string): void
  send(body?: string): void
  abort(): void
}

interface NativeAppPlusRuntimeScope {
  plus?: {
    net?: {
      XMLHttpRequest?: new () => NativeAppPlusXhr
    }
  }
}

const APP_PLUS_RUNTIME = 'app-plus'
const DONE_READY_STATE = 4

const resolveNativeXhrConstructor = () => {
  if (resolveRuntimePlatform() !== APP_PLUS_RUNTIME) {
    return null
  }

  const runtimeScope = globalThis as typeof globalThis & NativeAppPlusRuntimeScope
  return runtimeScope.plus?.net?.XMLHttpRequest ?? null
}

const resolveContentType = (header: Record<string, string>) =>
  header['Content-Type'] || header['content-type'] || ''

const shouldAttachBody = (method: AppPlusRequestMethod) => method !== 'GET' && method !== 'HEAD'

const serializeBody = (data: unknown, contentType: string) => {
  if (data === undefined || data === null) {
    return undefined
  }

  if (typeof data === 'string') {
    return data
  }

  if (contentType.includes('application/json')) {
    return JSON.stringify(data)
  }

  return String(data)
}

const parseResponseData = <TResponse>(responseText: string): TResponse => {
  if (responseText.trim().length === 0) {
    return undefined as TResponse
  }

  try {
    return JSON.parse(responseText) as TResponse
  } catch {
    return responseText as TResponse
  }
}

export const canUseAppPlusXhr = () => typeof resolveNativeXhrConstructor() === 'function'

export const performAppPlusXhr = <TResponse>(
  options: AppPlusXhrOptions
): Promise<AppPlusXhrResponse<TResponse>> =>
  new Promise((resolve, reject) => {
    const NativeXhr = resolveNativeXhrConstructor()

    if (!NativeXhr) {
      reject(new Error('当前运行环境不支持 App 原生请求'))
      return
    }

    const xhr = new NativeXhr()
    let settled = false

    const rejectOnce = (message: string) => {
      if (settled) {
        return
      }

      settled = true
      reject(new Error(message))
    }

    xhr.timeout = options.timeout
    xhr.onreadystatechange = () => {
      if (settled || xhr.readyState !== DONE_READY_STATE) {
        return
      }

      settled = true
      resolve({
        statusCode: xhr.status ?? 0,
        data: parseResponseData<TResponse>(xhr.responseText || '')
      })
    }
    xhr.onerror = (error) => {
      rejectOnce(error?.message || '网络请求失败')
    }
    xhr.ontimeout = () => {
      rejectOnce('网络请求超时')
    }
    xhr.onabort = () => {
      rejectOnce('网络请求已中断')
    }

    try {
      xhr.open(options.method, options.url, true)

      Object.entries(options.header).forEach(([key, value]) => {
        if (typeof value === 'string' && value.length > 0) {
          xhr.setRequestHeader(key, value)
        }
      })

      const contentType = resolveContentType(options.header)
      const body = shouldAttachBody(options.method) ? serializeBody(options.data, contentType) : undefined
      xhr.send(body)
    } catch (error) {
      if (error instanceof Error) {
        rejectOnce(error.message)
        return
      }

      rejectOnce('网络请求失败')
    }
  })
