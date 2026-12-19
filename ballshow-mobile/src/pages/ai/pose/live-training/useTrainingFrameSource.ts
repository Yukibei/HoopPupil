import { resolveRuntimePlatform } from '../../../../utils/platform'
import { createAppComponentTrainingFrameSource } from './createAppComponentTrainingFrameSource'
import { createAppNativeTrainingFrameSource } from './createAppNativeTrainingFrameSource'
import { createAppNvueTrainingFrameSource } from './createAppNvueTrainingFrameSource'
import { createBrowserTrainingFrameSource, isBrowserTrainingFrameSourceSupported } from './createBrowserTrainingFrameSource'
import { APP_PLUS_LIVE_PUSHER_DISABLED_REASON } from './trainingFrameSource.shared'
import type { TrainingFrameSource, TrainingFrameSourceOptions } from './trainingFrameSource.shared'
export type AppLivePusherBackend = 'nvue-shell' | 'component-context' | 'plus-native'

// App-Vue 无法稳定透出原生 LivePusher，plus-native 连续 snapshot 又会在真机闪退。
// 主链路改走训练专用 nvue shell，让摄像头预览在原生页面内直接渲染。
const APP_LIVE_PUSHER_BACKEND: AppLivePusherBackend = 'nvue-shell'
const resolveAppLivePusherBackend = (): AppLivePusherBackend => APP_LIVE_PUSHER_BACKEND
export type {
  TrainingCameraFacing,
  TrainingFrameElement,
  TrainingFrameSnapshot,
  TrainingFrameSource,
  TrainingFrameSourceKind,
  TrainingFrameSourceStartResult,
  TrainingFrameSourceOptions
} from './trainingFrameSource.shared'

/**
 * 按运行平台选择帧源实现。必须在 Vue 组件 setup 阶段调用。
 */
export const resolveTrainingFrameSource = (options: TrainingFrameSourceOptions): TrainingFrameSource => {
  if (resolveRuntimePlatform() === 'app-plus') {
    const backend = resolveAppLivePusherBackend()
    if (backend === 'nvue-shell') {
      return createAppNvueTrainingFrameSource(options)
    }
    return backend === 'component-context'
      ? createAppComponentTrainingFrameSource(options)
      : createAppNativeTrainingFrameSource(options)
  }
  return createBrowserTrainingFrameSource(options)
}

export const isBrowserFrameSourceSupported = () => isBrowserTrainingFrameSourceSupported()

export const getAppLivePusherBackend = () => APP_LIVE_PUSHER_BACKEND
export const isAppLivePusherComponentContextBackend = (): boolean =>
  String(APP_LIVE_PUSHER_BACKEND) === 'component-context'

export const getAppLivePusherDisabledReason = () => APP_PLUS_LIVE_PUSHER_DISABLED_REASON

export const isAppLivePusherFrameSourceSupported = () => {
  return true
}
