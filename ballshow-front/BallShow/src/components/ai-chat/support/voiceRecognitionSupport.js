const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1'])

export function isLocalVoiceOrigin(hostname = '') {
  return LOCAL_HOSTNAMES.has(String(hostname || '').toLowerCase())
}

export function resolveVoiceRecognitionSupport(win = globalThis.window) {
  const ctor = win?.SpeechRecognition || win?.webkitSpeechRecognition || null
  const hostname = win?.location?.hostname || ''
  const secureContext = Boolean(win?.isSecureContext)
  const localOrigin = isLocalVoiceOrigin(hostname)
  const apiSupported = Boolean(ctor)
  const usable = apiSupported && (secureContext || localOrigin)

  let unavailableReason = ''
  if (!apiSupported) {
    unavailableReason = '当前浏览器不支持语音输入，请使用较新的 Chrome 或 Edge。'
  } else if (!usable) {
    unavailableReason = '当前页面不是安全上下文，语音输入需要通过 localhost 或 HTTPS 打开。'
  }

  return {
    ctor: usable ? ctor : null,
    apiSupported,
    secureContext,
    localOrigin,
    usable,
    unavailableReason
  }
}

export function buildVoiceRecognitionErrorMessage(error, context = {}) {
  const errorCode = typeof error === 'string'
    ? error
    : error?.error || error?.name || ''

  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return '麦克风权限未开启，请允许当前页面访问麦克风。'
    case 'audio-capture':
      return '没有检测到可用麦克风，请检查系统录音设备。'
    case 'network':
      if (!context.secureContext && !context.localOrigin) {
        return '当前页面不是安全上下文，语音输入需要通过 localhost 或 HTTPS 打开。'
      }
      return '浏览器语音识别服务暂时不可用，请稍后重试。'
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

export function buildVoiceRecognitionTitle(support, isRecording = false) {
  if (isRecording) {
    return '点击停止录音'
  }
  if (support?.usable) {
    return '语音输入'
  }
  return support?.unavailableReason || '浏览器不支持语音输入'
}
