<script lang="ts">
import { useAuthStore } from './store/auth'
import { markServiceBootStage } from './utils/app/bootProbe'
import { writeDiagnosticLog } from './utils/app/diagnosticLog'
import { useChatCallController } from './hooks/message/useChatCallController'
import { initGlobalCallFloatingWindow } from './utils/app/call-floating/service'
import { lockAppPortrait } from './utils/app/orientation'
import { runtimeEnv } from './utils/env'
import { connectSocket } from './utils/realtime/stomp'
import { getToken } from './utils/storage'

const APP_LOG_PREFIX = '[ballshow-mobile]'
const APP_DIAGNOSE_LOG_PREFIX = '[ballshow-diagnose]'

const logAppLifecycle = (tag: string, payload?: unknown, level: 'log' | 'warn' | 'error' = 'log') => {
  writeDiagnosticLog(APP_LOG_PREFIX, tag, payload, level)
}

const logAppDiagnose = (tag: string, payload?: unknown, level: 'log' | 'warn' | 'error' = 'log') => {
  writeDiagnosticLog(APP_DIAGNOSE_LOG_PREFIX, tag, payload, level)
}

const bootstrapAuthStore = () => {
  try {
    markServiceBootStage('App bootstrapAuthStore 开始')
    useAuthStore().bootstrap()
    markServiceBootStage('App bootstrapAuthStore 完成')
  } catch (error) {
    markServiceBootStage('App bootstrapAuthStore 失败')
    logAppLifecycle('auth bootstrap failed', {
      message: error instanceof Error ? error.message : String(error)
    }, 'error')
  }
}

const connectRealtimeIfAuthenticated = (reason: string) => {
  const token = getToken()
  if (!token) {
    return
  }

  try {
    connectSocket(token)
    logAppLifecycle('realtime connect requested', { reason })
  } catch (error) {
    logAppLifecycle('realtime connect failed', {
      reason,
      message: error instanceof Error ? error.message : String(error)
    }, 'warn')
  }
}

const ensureCallControllerReady = (reason: string) => {
  try {
    useChatCallController().ensureReady()
    logAppLifecycle('call controller ready requested', { reason })
  } catch (error) {
    logAppLifecycle('call controller ready failed', {
      reason,
      message: error instanceof Error ? error.message : String(error)
    }, 'warn')
  }
}

// 真机调试时 HBuilderX 控制台不支持输入命令，
// 把基座能力自检直接挂在启动流程里，让关键诊断信息打印到控制台。
const logAppPlusCapabilities = () => {
  // #ifdef APP-PLUS
  try {
    const runtime = globalThis as typeof globalThis & {
      plus?: {
        speech?: unknown
        camera?: unknown
        audio?: { getRecorder?: unknown }
        os?: { name?: string; version?: string }
      }
    }
    const plus = runtime.plus
    logAppDiagnose('runtime', {
      apiBaseUrl: runtimeEnv.apiBaseUrl,
      plusSpeechType: typeof plus?.speech,
      plusCameraType: typeof plus?.camera,
      plusAudioRecorderType: typeof plus?.audio?.getRecorder,
      osName: plus?.os?.name || '',
      osVersion: plus?.os?.version || ''
    })
  } catch (error) {
    logAppDiagnose('诊断失败', {
      message: error instanceof Error ? error.message : String(error)
    }, 'error')
  }
  // #endif
}

export default {
  onLaunch() {
    markServiceBootStage('App onLaunch 开始')
    lockAppPortrait('app:onLaunch')
    logAppPlusCapabilities()
    initGlobalCallFloatingWindow()
    bootstrapAuthStore()
    connectRealtimeIfAuthenticated('onLaunch')
    ensureCallControllerReady('onLaunch')
    logAppLifecycle('App launched')
  },
  onShow() {
    markServiceBootStage('App onShow 开始')
    lockAppPortrait('app:onShow')
    initGlobalCallFloatingWindow()
    bootstrapAuthStore()
    connectRealtimeIfAuthenticated('onShow')
    ensureCallControllerReady('onShow')
    logAppLifecycle('App shown')
  },
  onHide() {
    markServiceBootStage('App onHide')
    logAppLifecycle('App hidden')
  }
}
</script>

<style lang="scss">
/* #ifndef APP-NVUE */
@use './styles/mobile-theme.scss';
/* #endif */
</style>
