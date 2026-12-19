import type { AssistantStreamHandlers } from './types.js'
import { decodeArrayBuffer } from './streamCodec.js'
import { emitAssistantEvents, warnAssistantStreamParseIssues } from './streamEventEmitter.js'
import { parseAssistantStreamBuffer } from './streamParser.js'

type UnauthorizedHandler = () => void

interface UniRequestTaskLike {
  abort?: () => void
  onHeadersReceived?: (cb: (res: { statusCode?: number; header?: Record<string, string> }) => void) => void
  onChunkReceived?: (cb: (res: { data: ArrayBuffer | Uint8Array | string }) => void) => void
}

const readUniResponseText = (data: unknown) =>
  typeof data === 'string'
    ? data
    : data
      ? decodeArrayBuffer(data as ArrayBuffer)
      : ''

const readContentType = (header?: Record<string, string>) =>
  String(header?.['Content-Type'] || header?.['content-type'] || '')

export const runUniChunkedStream = (
  url: string,
  body: string,
  headers: Record<string, string>,
  handlers: AssistantStreamHandlers,
  handleUnauthorized: UnauthorizedHandler
) =>
  new Promise<void>((resolve, reject) => {
    let buffer = ''
    let headerReceived = false
    let unauthorizedHandled = false
    let lastStatusCode = 0
    let lastContentType = ''
    let chunkCount = 0
    let emittedChunkEvents = 0
    let abortedBySignal = false

    const settle = (fn: () => void) => {
      try {
        fn()
      } catch (error) {
        reject(error)
      }
    }

    const task = uni.request({
      url,
      method: 'POST',
      header: headers,
      data: body,
      // @ts-ignore enableChunked 在 App-Plus (HX 3.8.4+) 与 mp-weixin (2.20.2+) 支持
      enableChunked: true,
      responseType: 'text',
      success: async (res) => {
        if (abortedBySignal) {
          resolve()
          return
        }

        if (chunkCount === 0) {
          const raw = readUniResponseText(res.data)
          if (!headerReceived) {
            lastStatusCode = Number(res.statusCode || 0)
            lastContentType = readContentType(res.header as Record<string, string> | undefined)
          }

          if (lastStatusCode === 401) {
            handleUnauthorized()
            reject(new Error('登录状态已过期，请重新登录'))
            return
          }

          if (lastContentType.includes('application/json')) {
            try {
              const payload = JSON.parse(raw) as { code?: number; msg?: string }
              if (payload?.code === 401) {
                handleUnauthorized()
                reject(new Error(payload.msg || '登录状态已过期，请重新登录'))
                return
              }
              if (typeof payload?.code === 'number' && payload.code !== 200) {
                reject(new Error(payload.msg || 'AI 管家请求失败'))
                return
              }
            } catch {
              // 非标准 JSON，走原文本解析。
            }
          }

          if (lastStatusCode && lastStatusCode >= 400) {
            reject(new Error(`AI 管家请求失败，状态码：${lastStatusCode}`))
            return
          }

          if (!raw.trim()) {
            reject(new Error('AI 管家返回为空，请稍后重试'))
            return
          }

          await emitAssistantEvents(raw, handlers.onEvent, { requireEvent: true })
          resolve()
          return
        }

        settle(async () => {
          emittedChunkEvents += await emitAssistantEvents(buffer, handlers.onEvent, {
            requireEvent: emittedChunkEvents === 0
          })
          buffer = ''
          resolve()
        })
      },
      fail: (err) => {
        const message = String((err as { errMsg?: string })?.errMsg || '')
        if (abortedBySignal || message.includes('abort')) {
          resolve()
          return
        }
        reject(new Error(message || 'AI 管家请求失败'))
      }
    }) as unknown as UniRequestTaskLike

    const signal = handlers.signal as
      | (AbortSignal & { addEventListener?: AbortSignal['addEventListener'] })
      | undefined
    if (signal) {
      if (signal.aborted) {
        abortedBySignal = true
        task?.abort?.()
      } else if (typeof signal.addEventListener === 'function') {
        signal.addEventListener('abort', () => {
          abortedBySignal = true
          task?.abort?.()
        })
      }
    }

    task?.onHeadersReceived?.((res) => {
      headerReceived = true
      lastStatusCode = Number(res.statusCode || 0)
      lastContentType = readContentType(res.header)
      if (lastStatusCode === 401 && !unauthorizedHandled) {
        unauthorizedHandled = true
        handleUnauthorized()
        reject(new Error('登录状态已过期，请重新登录'))
        task?.abort?.()
      }
    })

    task?.onChunkReceived?.(async (res) => {
      if (unauthorizedHandled || abortedBySignal) {
        return
      }
      chunkCount += 1
      const text = readUniResponseText(res.data)
      if (!text) {
        return
      }

      buffer += text
      const parsed = parseAssistantStreamBuffer(buffer)
      buffer = parsed.rest
      warnAssistantStreamParseIssues(parsed.issues)
      for (const event of parsed.events) {
        try {
          await handlers.onEvent?.(event)
          emittedChunkEvents += 1
        } catch (error) {
          reject(error as Error)
          task?.abort?.()
          return
        }
      }
    })
  })
