import { resolveRuntimePlatform } from '../../utils/platform.js'

type AppPlusRequestMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'OPTIONS' | 'HEAD'

interface AppPlusFetchOptions {
  url: string
  method: AppPlusRequestMethod
  data?: unknown
  timeout: number
  header: Record<string, string>
}

interface AppPlusFetchResponse<TResponse> {
  statusCode: number
  data: TResponse
}

const APP_PLUS_RUNTIME = 'app-plus'

const supportsAppPlusFetch = () =>
  resolveRuntimePlatform() === APP_PLUS_RUNTIME &&
  typeof fetch === 'function' &&
  typeof AbortController !== 'undefined'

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

  return data as BodyInit
}

const parseResponseData = async <TResponse>(response: Response): Promise<TResponse> => {
  const contentType = response.headers.get('content-type') || ''

  if (contentType.includes('application/json')) {
    return await response.json() as TResponse
  }

  const text = await response.text()

  try {
    return JSON.parse(text) as TResponse
  } catch {
    return text as TResponse
  }
}

export const canUseAppPlusFetch = () => supportsAppPlusFetch()

export const performAppPlusFetch = async <TResponse>(
  options: AppPlusFetchOptions
): Promise<AppPlusFetchResponse<TResponse>> => {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), options.timeout)

  try {
    const contentType = resolveContentType(options.header)
    const response = await fetch(options.url, {
      method: options.method,
      headers: options.header,
      body: shouldAttachBody(options.method) ? serializeBody(options.data, contentType) : undefined,
      signal: controller.signal
    })

    const responseData = await parseResponseData<TResponse>(response)

    return {
      statusCode: response.status,
      data: responseData
    }
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new Error('网络请求超时')
      }

      throw error
    }

    throw new Error('网络请求失败')
  } finally {
    clearTimeout(timeoutId)
  }
}
