import { resolveRuntimePlatform } from '../../../utils/platform'

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1'])

type VoiceRecognitionRuntime = 'app-plus' | 'browser' | 'unsupported'

export interface BrowserSpeechRecognitionAlternative {
  transcript?: string
}

export interface BrowserSpeechRecognitionResultLike {
  0?: BrowserSpeechRecognitionAlternative
}

export interface BrowserSpeechRecognitionResultEventLike {
  results: ArrayLike<BrowserSpeechRecognitionResultLike>
}

export interface BrowserSpeechRecognitionErrorEventLike {
  error?: string
  name?: string
}

export interface BrowserSpeechRecognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: BrowserSpeechRecognitionResultEventLike) => void) | null
  onerror: ((event: BrowserSpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

export type BrowserSpeechRecognitionCtor = new () => BrowserSpeechRecognition

export interface VoiceRecognitionSupportContext {
  runtime: VoiceRecognitionRuntime
  ctor: BrowserSpeechRecognitionCtor | null
  apiSupported: boolean
  secureContext: boolean
  localOrigin: boolean
  usable: boolean
  unavailableReason: string
}

interface AppPlusSpeechErrorLike {
  code?: number
  message?: string
}

interface AppPlusSpeechModule {
  startRecognize: (
    options?: Record<string, unknown>,
    successCB?: (result: string) => void,
    errorCB?: (error: AppPlusSpeechErrorLike) => void
  ) => void
  stopRecognize: () => void
}

interface AppPlusRuntimeLike {
  plus?: {
    speech?: AppPlusSpeechModule
  }
}

export interface VoiceRecognitionController {
  support: VoiceRecognitionSupportContext
  start: () => void
  stop: () => void
  destroy: () => void
}

interface CreateVoiceRecognitionControllerOptions {
  onResult: (result: string) => void
  onError: (error: unknown) => void
  onStateChange: (recording: boolean) => void
}

const APP_PLUS_AUTH_ERROR_CODE = -3004

const resolveAppPlusSpeechError = (error: unknown): { code: number; message: string } => {
  if (!error) {
    return { code: 0, message: '' }
  }

  if (typeof error === 'string') {
    const codeMatch = error.match(/-?\d+/)
    return {
      code: codeMatch ? Number(codeMatch[0]) : 0,
      message: error.trim()
    }
  }

  const appPlusError = error as AppPlusSpeechErrorLike & {
    errMsg?: string
    reason?: string
    detail?: string
  }
  const message = String(
    appPlusError.message || appPlusError.errMsg || appPlusError.reason || appPlusError.detail || ''
  ).trim()

  if (typeof appPlusError.code === 'number' && Number.isFinite(appPlusError.code)) {
    return {
      code: appPlusError.code,
      message
    }
  }

  const codeMatch = message.match(/-?\d+/)
  return {
    code: codeMatch ? Number(codeMatch[0]) : 0,
    message
  }
}

const resolveBrowserSupport = (
  win: (Window & typeof globalThis) | undefined
) => {
  const ctor = ((win as Window & {
    SpeechRecognition?: BrowserSpeechRecognitionCtor
    webkitSpeechRecognition?: BrowserSpeechRecognitionCtor
  } | undefined)?.SpeechRecognition ||
    (win as Window & {
      SpeechRecognition?: BrowserSpeechRecognitionCtor
      webkitSpeechRecognition?: BrowserSpeechRecognitionCtor
    } | undefined)?.webkitSpeechRecognition ||
    null) as BrowserSpeechRecognitionCtor | null
  const hostname = String(win?.location?.hostname || '').toLowerCase()
  const secureContext = Boolean(win?.isSecureContext)
  const localOrigin = LOCAL_HOSTNAMES.has(hostname)
  const apiSupported = Boolean(ctor)
  const usable = apiSupported && (secureContext || localOrigin)
  return {
    ctor,
    apiSupported,
    secureContext,
    localOrigin,
    usable
  }
}

const resolveAppPlusSpeechModule = (): AppPlusSpeechModule | null => {
  // #ifdef APP-PLUS
  const runtime = globalThis as typeof globalThis & AppPlusRuntimeLike
  return runtime.plus?.speech || null
  // #endif
  return null
}

export const resolveVoiceRecognitionSupport = (
  win: (Window & typeof globalThis) | undefined
): VoiceRecognitionSupportContext => {
  const runtimePlatform = resolveRuntimePlatform()
  if (runtimePlatform === 'app-plus') {
    return {
      runtime: 'app-plus',
      ctor: null,
      apiSupported: true,
      secureContext: true,
      localOrigin: true,
      usable: true,
      unavailableReason: ''
    }
  }

  const browserSupport = resolveBrowserSupport(win)
  let unavailableReason = ''
  if (!browserSupport.apiSupported) {
    unavailableReason = '当前环境不支持语音输入。H5 需使用较新的 Chrome/Edge，App 需重新打包并集成 Speech 模块。'
  } else if (!browserSupport.usable) {
    unavailableReason = '语音输入需要在 localhost 或 HTTPS 环境下使用。'
  }

  return {
    runtime: browserSupport.apiSupported ? 'browser' : 'unsupported',
    ctor: browserSupport.usable ? browserSupport.ctor : null,
    apiSupported: browserSupport.apiSupported,
    secureContext: browserSupport.secureContext,
    localOrigin: browserSupport.localOrigin,
    usable: browserSupport.usable,
    unavailableReason
  }
}

export const createVoiceRecognitionController = (
  options: CreateVoiceRecognitionControllerOptions,
  win: (Window & typeof globalThis) | undefined = typeof window !== 'undefined' ? window : undefined
): VoiceRecognitionController => {
  const support = resolveVoiceRecognitionSupport(win)

  if (support.runtime === 'app-plus') {
    let stopping = false

    return {
      support,
      start() {
        const appPlusSpeech = resolveAppPlusSpeechModule()
        if (!appPlusSpeech) {
          throw new Error(
            '当前 App 未集成语音识别能力。请确认使用的是 manifest.json 配置的自定义基座（勾选 Speech 模块并配置百度语音 appid/key），标准基座不包含该模块。'
          )
        }
        stopping = false
        options.onStateChange(true)
        try {
          appPlusSpeech.startRecognize(
            {
              // 引擎必须和 manifest.json app-plus.sdkConfigs.speech 的配置保持一致。
              // 这里对齐 manifest 里的 baidu 配置；改回 iFly 需要同时在 manifest
              // 里补充 sdkConfigs.speech.iFly 的 appid/apikey，否则 startRecognize 会直接回错误。
              engine: 'baidu',
              lang: 'zh-cn',
              userInterface: false,
              continue: true,
              timeout: 10000
            },
            (result) => {
              if (result) {
                options.onResult(result)
              }
            },
            (error) => {
              const interruptedByStop = stopping
              stopping = false
              options.onStateChange(false)
              if (!interruptedByStop) {
                console.error('[ballshow-mobile][voice-recognition][app-plus]', error)
                options.onError(error)
              }
            }
          )
        } catch (error) {
          options.onStateChange(false)
          throw error
        }
      },
      stop() {
        const appPlusSpeech = resolveAppPlusSpeechModule()
        stopping = true
        options.onStateChange(false)
        appPlusSpeech?.stopRecognize()
      },
      destroy() {
        const appPlusSpeech = resolveAppPlusSpeechModule()
        if (!stopping) {
          stopping = true
          try {
            appPlusSpeech?.stopRecognize()
          } catch {
            // 忽略销毁阶段的停止异常，避免页面卸载时报错。
          }
        }
      }
    }
  }

  if (support.ctor) {
    const recognition = new support.ctor()
    recognition.lang = 'zh-CN'
    recognition.continuous = true
    recognition.interimResults = false

    recognition.onresult = (event: BrowserSpeechRecognitionResultEventLike) => {
      const lastIndex = event.results.length - 1
      const transcript = event.results[lastIndex]?.[0]?.transcript || ''
      if (transcript) {
        options.onResult(transcript)
      }
    }

    recognition.onerror = (event: BrowserSpeechRecognitionErrorEventLike) => {
      options.onStateChange(false)
      options.onError(event)
    }

    recognition.onend = () => {
      options.onStateChange(false)
    }

    return {
      support,
      start() {
        recognition.start()
        options.onStateChange(true)
      },
      stop() {
        recognition.stop()
        options.onStateChange(false)
      },
      destroy() {
        recognition.stop()
      }
    }
  }

  return {
    support,
    start() {
      throw new Error(support.unavailableReason || '当前环境不支持语音输入')
    },
    stop() {
      options.onStateChange(false)
    },
    destroy() {
      options.onStateChange(false)
    }
  }
}

export const buildVoiceRecognitionErrorMessage = (
  error: unknown,
  context: Pick<VoiceRecognitionSupportContext, 'runtime' | 'secureContext' | 'localOrigin'>
) => {
  if (context.runtime === 'app-plus') {
    const appPlusError = resolveAppPlusSpeechError(error)
    const message = appPlusError.message
    const normalizedMessage = message.toLowerCase()

    if (
      appPlusError.code === APP_PLUS_AUTH_ERROR_CODE ||
      normalizedMessage.includes('authentication failed') ||
      normalizedMessage.includes('app name unknown') ||
      normalizedMessage.includes(`${APP_PLUS_AUTH_ERROR_CODE}`)
    ) {
      return '语音识别鉴权失败（-3004）。请确认百度语音配置与当前安装包一致（应用信息、包名、签名）并重装最新云打包安装包。'
    }

    if (normalizedMessage.includes('permission') || normalizedMessage.includes('麦克风')) {
      return '麦克风权限未开启，请在系统设置里允许录音权限后重试。'
    }

    if (normalizedMessage.includes('network') || normalizedMessage.includes('timeout')) {
      return '语音识别网络不可用，请检查网络连接后重试。'
    }

    if (normalizedMessage.includes('module') || normalizedMessage.includes('speech')) {
      return '当前安装包未集成语音识别模块，请使用启用 Speech 模块的最新安装包。'
    }

    if (message) {
      return message
    }

    return '语音输入暂时不可用，请检查麦克风权限、Speech 模块和打包配置。'
  }

  const errorCode =
    typeof error === 'string'
      ? error
      : (error as { error?: string; name?: string } | null)?.error ||
        (error as { error?: string; name?: string } | null)?.name ||
        ''

  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return '麦克风权限未开启，请允许当前页面访问麦克风。'
    case 'audio-capture':
      return '没有检测到可用麦克风，请检查系统录音设备。'
    case 'network':
      return !context.secureContext && !context.localOrigin
        ? '语音输入需要在 localhost 或 HTTPS 环境下使用。'
        : '浏览器语音识别服务暂时不可用，请稍后重试。'
    case 'no-speech':
      return '没有识别到语音，请靠近麦克风后重试。'
    case 'language-not-supported':
      return '当前浏览器不支持中文语音识别。'
    case 'aborted':
      return ''
    default:
      return '语音输入暂时不可用，请检查浏览器兼容性和麦克风权限。'
  }
}
