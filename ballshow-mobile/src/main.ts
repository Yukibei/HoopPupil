import { createPinia } from 'pinia'
import { createSSRApp } from 'vue'
import App from './App.vue'
import { markServiceBootStage } from './utils/app/bootProbe'
import { resolveRuntimePlatform, shouldUseSafeH5Effects } from './utils/platform'

const getDomDocument = () => {
  if (resolveRuntimePlatform() !== 'h5') {
    return null
  }

  if (typeof document === 'undefined' || !document) {
    return null
  }

  return document
}

const formatBootError = (error: unknown): string => {
  if (error instanceof Error) {
    return [error.name, error.message, error.stack].filter(Boolean).join('\n')
  }

  return String(error)
}

const reportBootError = (title: string, error: unknown) => {
  console.error(`[ballshow-mobile] ${title}`, error)

  const domDocument = getDomDocument()
  if (!domDocument) {
    return
  }

  const containerId = 'ballshow-mobile-boot-error'
  const existingNode = domDocument.getElementById(containerId)
  const container = existingNode ?? domDocument.createElement('pre')
  container.id = containerId
  container.textContent = `${title}\n\n${formatBootError(error)}`
  container.setAttribute(
    'style',
    [
      'white-space: pre-wrap',
      'padding: 16px',
      'margin: 16px',
      'border-radius: 12px',
      'background: #fff1f2',
      'color: #9f1239',
      'font-size: 12px',
      'line-height: 1.6',
      'font-family: Consolas, Monaco, monospace'
    ].join(';')
  )

  if (!existingNode) {
    if (domDocument.body) {
      domDocument.body.insertBefore(container, domDocument.body.firstChild)
    } else if (domDocument.documentElement) {
      domDocument.documentElement.appendChild(container)
    }
  }
}

export function createApp() {
  markServiceBootStage('createApp 开始执行')
  try {
    const domDocument = getDomDocument()
    if (domDocument && shouldUseSafeH5Effects()) {
      domDocument.documentElement.classList.add('ballshow-safe-effects')
      if (domDocument.body) {
        domDocument.body.classList.add('ballshow-safe-effects')
      }
    }

    const app = createSSRApp(App)
    const pinia = createPinia()

    app.use(pinia)
    markServiceBootStage('Pinia 已挂载')

    app.config.errorHandler = (error, _instance, info) => {
      markServiceBootStage(`Vue errorHandler 捕获错误: ${info}`)
      reportBootError(`页面运行错误: ${info}`, error)
    }

    markServiceBootStage('createApp 返回 app 实例')
    return {
      app,
      pinia
    }
  } catch (e) {
    markServiceBootStage('createApp 抛出异常')
    reportBootError('createApp threw', e)
    throw e
  }
}
