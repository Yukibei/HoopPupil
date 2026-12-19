import { defineAsyncComponent, defineComponent, h } from 'vue'

import { shouldRecoverFromDynamicImportError } from '../../router/dynamicImportRecovery.js'

const DEFAULT_ERROR_MESSAGE = '图表模块加载失败，请刷新页面后重试。'

function createErrorFallback(message) {
  return defineComponent({
    name: 'RecoverableAsyncComponentFallback',
    setup() {
      return () => h('div', {
        role: 'status',
        style: {
          minHeight: '160px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          borderRadius: '16px',
          border: '1px dashed rgba(148, 163, 184, 0.45)',
          background: 'rgba(248, 250, 252, 0.9)',
          color: '#64748b',
          textAlign: 'center',
          lineHeight: '1.6'
        }
      }, message)
    }
  })
}

export function shouldRetryRecoverableAsyncComponentLoad(error, attempts, maxRetries = 1) {
  return shouldRecoverFromDynamicImportError(error) && attempts <= maxRetries
}

export function createRecoverableAsyncComponent(loader, options = {}) {
  const {
    delay = 0,
    timeout = 10000,
    maxRetries = 1,
    loadingComponent,
    errorComponent,
    errorMessage = DEFAULT_ERROR_MESSAGE
  } = options

  return defineAsyncComponent({
    loader,
    delay,
    timeout,
    loadingComponent,
    errorComponent: errorComponent || createErrorFallback(errorMessage),
    suspensible: false,
    onError(error, retry, fail, attempts) {
      if (shouldRetryRecoverableAsyncComponentLoad(error, attempts, maxRetries)) {
        retry()
        return
      }
      fail()
    }
  })
}
