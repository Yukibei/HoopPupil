import type { AppRtcCallType } from '../appRtcTypes'
import {
  DEFAULT_APP_RTC_UNAVAILABLE_REASON,
  setAppRtcUnavailableReason
} from './state'
import { createZegoNativeEngineModule } from './nativeEngineModule'
import type { ZegoEngineModuleLike, ZegoNativePluginLike } from './types'
import {
  ZEGO_SCENARIO_STANDARD_VIDEO_CALL,
  ZEGO_SCENARIO_STANDARD_VOICE_CALL
} from './types'

const ZEGO_NATIVE_PLUGIN_ID = 'zego-ZegoExpressUniAppSDK_ZegoExpressUniAppEngine'
const ZEGO_GLOBAL_EVENT_PLUGIN_ID = 'globalEvent'

let engineModulePromise: Promise<ZegoEngineModuleLike | null> | null = null

type ZegoGlobalEventPluginLike = {
  addEventListener: (event: string, callback: (payload: { data?: unknown[] }) => void) => void
  removeEventListener: (event: string, callback?: (payload: { data?: unknown[] }) => void) => void
}

export const resolveZegoNativeRuntime = (): ZegoNativePluginLike | null => {
  if (typeof uni === 'undefined' || typeof uni.requireNativePlugin !== 'function') {
    setAppRtcUnavailableReason(DEFAULT_APP_RTC_UNAVAILABLE_REASON)
    return null
  }

  try {
    const runtime = uni.requireNativePlugin(ZEGO_NATIVE_PLUGIN_ID) as Partial<ZegoNativePluginLike> | undefined
    if (runtime && typeof runtime.callMethod === 'function' && typeof runtime.prefix === 'function') {
      return runtime as ZegoNativePluginLike
    }
  } catch (error) {
    console.warn('[ballshow-mobile][zegoRtc] native runtime resolve failed', error)
  }

  setAppRtcUnavailableReason(DEFAULT_APP_RTC_UNAVAILABLE_REASON)
  return null
}

export const hasZegoNativeRuntime = () => Boolean(resolveZegoNativeRuntime())

const resolveZegoGlobalEventRuntime = (): ZegoGlobalEventPluginLike | null => {
  if (typeof uni === 'undefined' || typeof uni.requireNativePlugin !== 'function') {
    return null
  }

  try {
    const runtime = uni.requireNativePlugin(ZEGO_GLOBAL_EVENT_PLUGIN_ID) as
      | Partial<ZegoGlobalEventPluginLike>
      | undefined
    if (
      runtime &&
      typeof runtime.addEventListener === 'function' &&
      typeof runtime.removeEventListener === 'function'
    ) {
      return runtime as ZegoGlobalEventPluginLike
    }
  } catch (error) {
    console.warn('[ballshow-mobile][zegoRtc] global event runtime resolve failed', error)
  }

  return null
}

export const loadZegoEngineModule = async (): Promise<ZegoEngineModuleLike | null> => {
  const nativeRuntime = resolveZegoNativeRuntime()
  if (!nativeRuntime) {
    return null
  }

  const globalEventRuntime = resolveZegoGlobalEventRuntime()
  if (!globalEventRuntime) {
    setAppRtcUnavailableReason('ZEGO RTC 事件桥初始化失败，请确认自定义基座已使用最新 ZEGO 原生插件重新云打包')
    return null
  }

  if (!engineModulePromise) {
    engineModulePromise = Promise.resolve(
      createZegoNativeEngineModule(nativeRuntime, globalEventRuntime)
    )
      .catch((error) => {
        console.error('[ballshow-mobile][zegoRtc] engine module load failed', error)
        const detail = error instanceof Error ? error.message : String(error || '').trim()
        setAppRtcUnavailableReason(
          detail
            ? `ZEGO RTC 原生桥接初始化失败：${detail}`
            : 'ZEGO RTC 原生桥接未初始化成功，请检查自定义基座与 ZEGO 插件接入状态'
        )
        engineModulePromise = null
        return null
      })
  }

  return engineModulePromise
}

export const getZegoScenario = (callType: AppRtcCallType) =>
  callType === 'video' ? ZEGO_SCENARIO_STANDARD_VIDEO_CALL : ZEGO_SCENARIO_STANDARD_VOICE_CALL
