import { onUnmounted, ref, type ShallowRef } from 'vue'
import { buildMediaPermissionDeniedMessage, requestAppMediaPermissions } from '../../../../utils/app/mediaAccess'
import {
  DEFAULT_APP_LIVE_PUSHER_COMPONENT_ID,
  logFrameSource,
  logFrameSourceThrottled,
  type TrainingCameraFacing,
  type TrainingFrameSnapshot,
  type TrainingFrameSource,
  type TrainingFrameSourceOptions,
  type TrainingFrameSourceStartResult,
  type TrainingSnapshotLatencyMeta
} from './trainingFrameSource.shared'

interface AppNativeLivePusherPreviewResult {
  ok: boolean
  errorMessage?: string
  stateCode?: number | string | null
  stateMessage?: string
  snapshotPath?: string
}

interface AppNativeLivePusherSnapshotLoopOptions {
  intervalMs?: number
  beforeRequest?: () => boolean | void | Promise<boolean | void>
  onFrame?: (tempImagePath: string, timestampMs: number, latency?: TrainingSnapshotLatencyMeta) => void | Promise<void>
  onError?: (message: string) => void
  onDebug?: (message: string) => void
}

interface AppNativeLivePusherVm {
  startPreview: () => Promise<AppNativeLivePusherPreviewResult>
  startSnapshotLoop: (options?: AppNativeLivePusherSnapshotLoopOptions) => void
  switchCamera?: () => Promise<boolean>
  stop: () => void
}

const APP_LIVE_PUSHER_VM_WAIT_MS = 1600
const APP_LIVE_PUSHER_VM_WAIT_INTERVAL_MS = 32

const isAppNativeLivePusherVm = (value: unknown): value is AppNativeLivePusherVm => {
  if (!value || typeof value !== 'object') {
    return false
  }
  const candidate = value as Partial<AppNativeLivePusherVm>
  return typeof candidate.startPreview === 'function'
    && typeof candidate.startSnapshotLoop === 'function'
    && typeof candidate.stop === 'function'
}

const resolveAppNativeLivePusherVm = (value: unknown): AppNativeLivePusherVm | null => {
  if (isAppNativeLivePusherVm(value)) {
    return value
  }
  const exposed = value && typeof value === 'object'
    ? (value as { $?: { exposed?: unknown } }).$?.exposed
    : null
  return isAppNativeLivePusherVm(exposed) ? exposed : null
}

const waitForAppNativeLivePusherVm = async (refValue: ShallowRef<unknown> | undefined) => {
  const startedAt = Date.now()
  let attempt = 0
  while (Date.now() - startedAt < APP_LIVE_PUSHER_VM_WAIT_MS) {
    attempt += 1
    const vm = resolveAppNativeLivePusherVm(refValue?.value)
    if (vm) {
      if (attempt > 1) {
        logFrameSource('appLive:component:refResolved', {
          attempt,
          elapsedMs: Date.now() - startedAt
        })
      }
      return vm
    }
    await new Promise((resolve) => setTimeout(resolve, APP_LIVE_PUSHER_VM_WAIT_INTERVAL_MS))
  }
  return null
}

export const createAppComponentTrainingFrameSource = (options: TrainingFrameSourceOptions): TrainingFrameSource => {
  const componentId = options.appLivePusherComponentId || DEFAULT_APP_LIVE_PUSHER_COMPONENT_ID
  const isReady = ref(false)
  const cameraFacing = ref<TrainingCameraFacing>('front')
  const previewMirrored = ref(false)
  const snapshotMirrored = ref(false)
  const overlayMirrorX = ref(false)
  const isMirrored = overlayMirrorX
  let snapshotCount = 0

  const syncMirrorState = () => {
    overlayMirrorX.value = previewMirrored.value !== snapshotMirrored.value
  }

  const start = async (): Promise<TrainingFrameSourceStartResult> => {
    logFrameSource('appLive:start:enter', { componentId, backend: 'component-context' })
    snapshotCount = 0

    const permissionResult = await requestAppMediaPermissions(['camera'])
    logFrameSource('appLive:start:permission', {
      granted: permissionResult.granted,
      denied: permissionResult.denied,
      permanentlyDenied: permissionResult.permanentlyDenied
    })
    if (!permissionResult.granted) {
      return {
        ok: false,
        errorMessage: buildMediaPermissionDeniedMessage(['camera'], permissionResult)
      }
    }

    const livePusherVm = await waitForAppNativeLivePusherVm(options.appLivePusherRef)
    if (!livePusherVm) {
      logFrameSource('appLive:component:refMissing', { componentId })
      return {
        ok: false,
        errorMessage: 'live-pusher 组件未挂载，请退出页面后重试。'
      }
    }

    const previewResult = await livePusherVm.startPreview()
    logFrameSource('appLive:start:preview', {
      previewOk: previewResult.ok,
      backend: 'component-context',
      stateCode: previewResult.stateCode ?? null,
      stateMessage: previewResult.stateMessage || '',
      errorMessage: previewResult.errorMessage || ''
    })
    if (!previewResult.ok) {
      return {
        ok: false,
        errorMessage: previewResult.errorMessage || '摄像头预览启动失败'
      }
    }

    isReady.value = true
    const bootstrapSnapshotPath = String(previewResult.snapshotPath || '').trim()
    if (bootstrapSnapshotPath) {
      snapshotCount = 1
      options.onSnapshotPath?.(bootstrapSnapshotPath, Date.now())
      logFrameSource('appLive:start:bootstrapSnapshot', {
        componentId,
        path: bootstrapSnapshotPath,
        backend: 'component-context'
      })
    }

    logFrameSource('appLive:start:snapshotLoopSkipped', {
      backend: 'component-context',
      reason: 'native-preview-visibility-probe'
    })

    return { ok: true }
  }

  const stop = () => {
    // App-Vue 的 live-pusher 停止预览时偶发触发 uni 内部 getBoundingClientRect 空引用。
    // 训练停止只切业务态和隐藏预览层，组件生命周期卸载时再交给组件自身清理。
    logFrameSource('appLive:component:stopPreviewSkipped', {
      backend: 'component-context',
      reason: 'avoid-native-layout-crash'
    })
    isReady.value = false
  }

  const getCurrentFrame = (): TrainingFrameSnapshot | null => {
    logFrameSourceThrottled('appLive:getFrame:deferredToView', 240, { backend: 'component-context' })
    return null
  }

  const switchCamera = async () => {
    const livePusherVm = resolveAppNativeLivePusherVm(options.appLivePusherRef?.value)
    if (!livePusherVm?.switchCamera) {
      return false
    }
    const result = await livePusherVm.switchCamera()
    if (result) {
      cameraFacing.value = cameraFacing.value === 'front' ? 'back' : 'front'
      previewMirrored.value = false
      snapshotMirrored.value = false
      syncMirrorState()
    }
    return Boolean(result)
  }

  onUnmounted(() => {
    stop()
  })

  return {
    kind: 'app-live-pusher',
    nativePreviewComponentId: componentId,
    isReady,
    cameraFacing,
    previewMirrored,
    snapshotMirrored,
    overlayMirrorX,
    isMirrored,
    start,
    stop,
    getCurrentFrame,
    switchCamera
  }
}
