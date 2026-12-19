import { onUnmounted, ref } from 'vue'
import { buildMediaPermissionDeniedMessage, requestAppMediaPermissions } from '../../../../utils/app/mediaAccess'
import { useAppLivePusherCapture } from './useAppLivePusherCapture'
import {
  DEFAULT_APP_LIVE_PUSHER_COMPONENT_ID,
  logFrameSource,
  logFrameSourceThrottled,
  type TrainingCameraFacing,
  type TrainingFrameSnapshot,
  type TrainingFrameSource,
  type TrainingFrameSourceOptions,
  type TrainingFrameSourceStartResult
} from './trainingFrameSource.shared'

export const createAppNativeTrainingFrameSource = (options: TrainingFrameSourceOptions): TrainingFrameSource => {
  const componentId = options.appLivePusherComponentId || DEFAULT_APP_LIVE_PUSHER_COMPONENT_ID
  const isReady = ref(false)
  const nativeCapture = useAppLivePusherCapture()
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
    logFrameSource('appLive:start:enter', { componentId, backend: 'plus-native' })
    logFrameSource('appLive:start:envCheck', {
      hasDocument: typeof document !== 'undefined',
      hasWindow: typeof window !== 'undefined',
      hasHTMLElement: typeof HTMLElement !== 'undefined',
      hasElement: typeof Element !== 'undefined'
    })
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

    const previewOk = await nativeCapture.startPreview(componentId)
    logFrameSource('appLive:start:preview', {
      previewOk,
      backend: 'plus-native',
      phase: previewOk ? 'preview-running' : 'error',
      lastError: nativeCapture.lastError.value || '',
      lastStateCode: nativeCapture.lastStateCode.value ?? null,
      lastStateMessage: nativeCapture.lastStateMessage.value || ''
    })
    if (!previewOk) {
      return {
        ok: false,
        errorMessage: nativeCapture.lastError.value || '摄像头预览启动失败'
      }
    }

    const bootstrapSnapshotPath = nativeCapture.lastFramePath.value || ''
    if (bootstrapSnapshotPath) {
      snapshotCount = 1
      options.onSnapshotPath?.(bootstrapSnapshotPath, Date.now())
      isReady.value = true
      logFrameSource('appLive:start:bootstrapSnapshot', {
        componentId,
        path: bootstrapSnapshotPath,
        backend: 'plus-native'
      })
    }

    // Android App-Vue 基座在部分机型上可以成功完成启动探针 snapshot，
    // 但进入连续 snapshot 后第一轮 plus.video.LivePusher.snapshot 会直接触发
    // WebView/native 崩溃。主预览交给原生 LivePusher，snapshot 只作为启动就绪探针。
    logFrameSource('appLive:start:snapshotLoopSkipped', {
      backend: 'plus-native',
      reason: 'avoid-android-livepusher-snapshot-crash',
      bootstrapSnapshotReady: !!bootstrapSnapshotPath
    })

    return { ok: true }
  }

  const stop = () => {
    nativeCapture.stop()
    isReady.value = false
  }

  const getCurrentFrame = (): TrainingFrameSnapshot | null => {
    logFrameSourceThrottled('appLive:getFrame:deferredToView', 240, { backend: 'plus-native' })
    return null
  }

  const switchCamera = async () => {
    const result = await nativeCapture.switchCamera()
    if (result) {
      cameraFacing.value = cameraFacing.value === 'front' ? 'back' : 'front'
      previewMirrored.value = false
      snapshotMirrored.value = false
      syncMirrorState()
    }
    return Boolean(result)
  }

  const syncLayout = (reason = 'appLive:layoutSync:manual') => nativeCapture.syncLayout(componentId, reason)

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
    syncLayout,
    switchCamera
  }
}
