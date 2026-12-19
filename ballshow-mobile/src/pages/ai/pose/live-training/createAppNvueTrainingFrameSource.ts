import { onUnmounted, ref } from 'vue'
import { buildMediaPermissionDeniedMessage, requestAppMediaPermissions } from '../../../../utils/app/mediaAccess'
import {
  beginAppNvueTrainingShellSession,
  endAppNvueTrainingShellSession,
  updateAppNvueTrainingShellSession
} from './appNvueTrainingShellSession'
import {
  logFrameSource,
  logFrameSourceThrottled,
  type TrainingCameraFacing,
  type TrainingFrameSnapshot,
  type TrainingFrameSource,
  type TrainingFrameSourceOptions,
  type TrainingFrameSourceStartResult,
  type TrainingSnapshotLatencyMeta
} from './trainingFrameSource.shared'

interface SubNVueLike {
  show?: (animation?: string, duration?: number) => void
  hide?: (animation?: string, duration?: number) => void
  setStyle?: (style: Record<string, unknown>) => void
  postMessage?: (message: Record<string, unknown>) => void
  onMessage?: (callback: (message?: Record<string, unknown>) => void) => void
  webview?: {
    evalJS?: (script: string) => void
  }
}

interface SnapshotPayload {
  tempImagePath?: unknown
  path?: unknown
  timestampMs?: unknown
  ts?: unknown
  snapshotMirrored?: unknown
  frameId?: unknown
  t0?: unknown
  t1?: unknown
}

interface SubNVueRect { left: number; top: number; width: number; height: number }
interface PlusWebviewLike { evalJS?: (script: string) => void }

const NVUE_SUB_VIEW_ID = 'live-training-preview-sub'
const NVUE_PREVIEW_SELECTOR = '.training-stage-card__viewport'
const NVUE_SUB_START_TIMEOUT_MS = 15000
const NVUE_COMMAND_EVENT = 'live-training-sub:command'
const NVUE_STATUS_EVENT = 'live-training-sub:status'
const NVUE_GLOBAL_COMMAND_HANDLER = '__LIVE_TRAINING_PREVIEW_SUB_HANDLE_COMMAND__'
const EMBEDDED_PREVIEW_ASPECT_RATIO = 9 / 16
const LATENCY_LOG_INTERVAL = 30

const shouldLogLatencyFrame = (frameId: number, interval = LATENCY_LOG_INTERVAL) => {
  const id = Number(frameId || 0)
  return Number.isFinite(id) && id > 0 && (id <= 3 || id % interval === 0)
}

const normalizeMessage = (error: unknown, fallback: string) => {
  if (!error) return fallback
  if (typeof error === 'string') return error
  const candidate = error as { errMsg?: string; message?: string; code?: number | string }
  return candidate.errMsg || candidate.message || (candidate.code ? `${fallback}（${candidate.code}）` : fallback)
}

const readNumber = (value: unknown, fallback: number) => (
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
)

const normalizeSubMessage = (message?: Record<string, unknown>) => {
  const data = message && typeof message.data === 'object'
    ? message.data as Record<string, unknown>
    : message || {}
  return {
    eventName: typeof data.eventName === 'string' ? data.eventName : '',
    payload: data.payload && typeof data.payload === 'object'
      ? data.payload as Record<string, unknown>
      : data
  }
}

const getSubNVueById = () => {
  const api = uni as unknown as { getSubNVueById?: (id: string) => SubNVueLike | null }
  return typeof api.getSubNVueById === 'function' ? api.getSubNVueById(NVUE_SUB_VIEW_ID) : null
}

const stringifyForEval = (payload: Record<string, unknown>) =>
  JSON.stringify(payload)
    .replace(/</g, '\\u003C')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

const resolveWindowRect = (): SubNVueRect => {
  try {
    const info = typeof uni.getWindowInfo === 'function' ? uni.getWindowInfo() : uni.getSystemInfoSync()
    return {
      left: 0,
      top: 0,
      width: readNumber((info as { windowWidth?: number; screenWidth?: number }).windowWidth, readNumber((info as { screenWidth?: number }).screenWidth, 375)),
      height: readNumber((info as { windowHeight?: number; screenHeight?: number }).windowHeight, readNumber((info as { screenHeight?: number }).screenHeight, 667))
    }
  } catch {
    return { left: 0, top: 0, width: 375, height: 667 }
  }
}

const resolveExpandedRect = (): SubNVueRect => {
  return resolveWindowRect()
}

const normalizeEmbeddedRect = (rect: SubNVueRect): SubNVueRect => {
  const windowRect = resolveWindowRect()
  const width = Math.max(1, Math.min(rect.width, windowRect.width - rect.left))
  const naturalHeight = Math.round(width / EMBEDDED_PREVIEW_ASPECT_RATIO)
  const availableHeight = Math.max(1, windowRect.height - rect.top)
  return {
    left: rect.left,
    top: rect.top,
    width,
    height: Math.max(rect.height, Math.min(naturalHeight, availableHeight))
  }
}

const resolvePreviewRect = () => new Promise<SubNVueRect>((resolve) => {
  try {
    uni.createSelectorQuery()
      .select(NVUE_PREVIEW_SELECTOR)
      .boundingClientRect((rect) => {
        const candidate = rect as Partial<SubNVueRect> | null
        if (candidate?.width && candidate?.height) {
          resolve({
            left: Number(candidate.left || 0),
            top: Number(candidate.top || 0),
            width: Number(candidate.width),
            height: Number(candidate.height)
          })
          return
        }
        resolve(resolveWindowRect())
      })
      .exec()
  } catch {
    resolve(resolveWindowRect())
  }
})

const rectToStyle = (rect: SubNVueRect) => ({
  position: 'absolute',
  left: `${Math.round(rect.left)}px`,
  top: `${Math.round(rect.top)}px`,
  width: `${Math.round(rect.width)}px`,
  height: `${Math.round(rect.height)}px`,
  background: 'transparent'
})

export const createAppNvueTrainingFrameSource = (options: TrainingFrameSourceOptions): TrainingFrameSource => {
  const isReady = ref(false)
  const cameraFacing = ref<TrainingCameraFacing>('front')
  const previewMirrored = ref(true)
  const snapshotMirrored = ref(true)
  const overlayMirrorX = ref(false)
  const isMirrored = overlayMirrorX
  let startToken = 0
  let activeSessionId = ''
  let subNVue: SubNVueLike | null = null
  let shellOpened = false
  let messageBound = false
  let uniBusBound = false
  let suppressNextClosedNotify = false
  let onStatus: ((payload: Record<string, unknown>) => void) | null = null
  let onError: ((payload: Record<string, unknown>) => void) | null = null
  let onClosed: ((payload: Record<string, unknown>) => void) | null = null
  let lastMirrorLogKey = ''

  const syncMirrorState = (reason: string) => {
    overlayMirrorX.value = previewMirrored.value !== snapshotMirrored.value
    const key = [
      previewMirrored.value ? '1' : '0',
      snapshotMirrored.value ? '1' : '0',
      overlayMirrorX.value ? '1' : '0'
    ].join('|')
    if (key !== lastMirrorLogKey) {
      lastMirrorLogKey = key
      logFrameSource('appLive:nvue:mirrorState', {
        reason,
        previewMirrored: previewMirrored.value,
        snapshotMirrored: snapshotMirrored.value,
        overlayMirrorX: overlayMirrorX.value
      })
    }
  }

  const resolveSubViewEvalJS = () => {
    const subWebview = subNVue?.webview
    const evalJS = subWebview?.evalJS
    if (typeof evalJS === 'function') return evalJS.bind(subWebview)
    try {
      const plusRuntime = globalThis as typeof globalThis & {
        plus?: { webview?: { getWebviewById?: (id: string) => PlusWebviewLike | null } }
      }
      const webview = plusRuntime.plus?.webview?.getWebviewById?.(NVUE_SUB_VIEW_ID)
      return typeof webview?.evalJS === 'function' ? webview.evalJS.bind(webview) : null
    } catch {
      return null
    }
  }

  const emitShellCommand = (type: string, extra: Record<string, unknown> = {}) => {
    const payload = { type, ...extra }
    let byUniBus = false
    let byPostMessage = false
    let byEvalJs = false
    try {
      uni.$emit(NVUE_COMMAND_EVENT, payload)
      byUniBus = true
    } catch {}
    try {
      const evalJS = resolveSubViewEvalJS()
      if (typeof evalJS === 'function') {
        const commandJson = stringifyForEval(payload)
        evalJS(`;(function(payload){var g=typeof globalThis!=='undefined'?globalThis:this;var h=g&&g.${NVUE_GLOBAL_COMMAND_HANDLER};if(typeof h==='function'){h(payload)}else{console.log('[LIVE-TRAIN-SUB] globalCommand:missing',payload&&payload.type)}})(${commandJson});`)
        byEvalJs = true
      }
    } catch (error) {
      logFrameSource('appLive:nvue:command:evalJS:error', { type, message: normalizeMessage(error, 'evalJS failed') })
    }
    if (!byEvalJs) {
      try {
        subNVue?.postMessage?.({ eventName: 'probe:command', payload })
        byPostMessage = typeof subNVue?.postMessage === 'function'
      } catch (error) {
        logFrameSource('appLive:nvue:command:postMessage:error', { type, message: normalizeMessage(error, 'postMessage failed') })
      }
    }
    logFrameSource('appLive:nvue:command', {
      type,
      reason: typeof extra.reason === 'string' ? extra.reason : '',
      byUniBus,
      byPostMessage,
      byEvalJs
    })
  }

  const forwardSnapshot = (payload: SnapshotPayload) => {
    const tempImagePath = String(payload.tempImagePath || payload.path || '').trim()
    if (!tempImagePath) return
    if (typeof payload.snapshotMirrored === 'boolean') {
      snapshotMirrored.value = payload.snapshotMirrored
      syncMirrorState('snapshot-payload')
    }
    const rawTimestamp = Number(payload.timestampMs ?? payload.ts ?? Date.now())
    const timestampMs = Number.isFinite(rawTimestamp) ? rawTimestamp : Date.now()
    const frameId = Number(payload.frameId || 0)
    const t0 = Number(payload.t0 || 0)
    const t1 = Number(payload.t1 || timestampMs)
    const latency = frameId > 0 && t0 > 0
      ? { frameId, t0, t1, source: 'app-nvue-sub' } as TrainingSnapshotLatencyMeta
      : undefined
    logFrameSourceThrottled('appLive:nvue:snapshot', LATENCY_LOG_INTERVAL, {
      frameId,
      tempImagePath,
      timestampMs,
      previewMirrored: previewMirrored.value,
      snapshotMirrored: snapshotMirrored.value,
      overlayMirrorX: overlayMirrorX.value
    })
    if (shouldLogLatencyFrame(frameId)) {
      console.log('[LATENCY] t1:snapshot-path-forward', {
        frameId,
        dt: t0 > 0 ? Math.max(0, t1 - t0) : 0,
        path: tempImagePath
      })
    }
    options.onSnapshotPath?.(tempImagePath, timestampMs, latency)
  }

  const handleSubEvent = (message?: Record<string, unknown>) => {
    const { eventName, payload } = normalizeSubMessage(message)
    if (eventName) {
      const eventLogPayload = {
        eventName,
        reason: typeof payload.reason === 'string' ? payload.reason : '',
        phase: typeof payload.phase === 'string' ? payload.phase : '',
        previewFrameReady: payload.previewFrameReady === true
      }
      if (eventName === 'probe:snapshot' || eventName === 'probe:snapshot-ready') {
        logFrameSourceThrottled('appLive:nvue:event:snapshot', LATENCY_LOG_INTERVAL, eventLogPayload)
      } else {
        logFrameSource('appLive:nvue:event', eventLogPayload)
      }
    }
    if (eventName === 'probe:status') onStatus?.(payload)
    if (eventName === 'probe:error') onError?.(payload)
    if (eventName === 'probe:closed') onClosed?.(payload)
    if (eventName === 'probe:snapshot' || eventName === 'probe:snapshot-ready') {
      forwardSnapshot(payload as SnapshotPayload)
    }
    if (eventName === 'probe:toggle-expanded') options.onSetExpanded?.(!options.getIsExpanded?.())
    if (eventName === 'probe:set-expanded') options.onSetExpanded?.(payload.expanded === true)
  }

  const bindUniBusMessages = () => {
    if (uniBusBound) return
    uniBusBound = true
    try { uni.$on(NVUE_STATUS_EVENT, handleSubEvent) } catch {}
  }

  const unbindUniBusMessages = () => {
    if (!uniBusBound) return
    uniBusBound = false
    try { uni.$off(NVUE_STATUS_EVENT, handleSubEvent) } catch {}
  }

  const bindSubNVueMessages = () => {
    if (!subNVue?.onMessage || messageBound) return
    messageBound = true
    subNVue.onMessage(handleSubEvent)
  }

  const applySubNVueLayout = async (reason = 'layout', extra: Record<string, unknown> = {}) => {
    if (!subNVue?.setStyle) return false
    const expanded = options.getIsExpanded?.() === true
    const rect = expanded ? resolveExpandedRect() : await resolvePreviewRect()
    subNVue.setStyle({
      ...rectToStyle(rect),
      borderRadius: expanded ? '0px' : '20px',
      opacity: 1,
      zindex: expanded ? 4000 : 60,
      zIndex: expanded ? 4000 : 60
    })
    emitShellCommand('layout', {
      reason,
      expanded,
      viewportWidth: rect.width,
      viewportHeight: rect.height,
      ...extra
    })
    logFrameSource('appLive:nvue:layoutSync', { reason, expanded, rect })
    return true
  }

  const showShell = async (reason = 'show', layoutExtra: Record<string, unknown> = {}) => {
    if (!subNVue?.show) return false
    await applySubNVueLayout(reason, layoutExtra)
    try {
      subNVue.show('none', 0)
    } catch (error) {
      logFrameSource('appLive:nvue:show:error', { message: normalizeMessage(error, 'show subNVue failed') })
      return false
    }
    shellOpened = true
    return true
  }

  const hideShell = () => {
    if (shellOpened) {
      emitShellCommand('layout', { reason: 'hide', expanded: false, viewportWidth: 1, viewportHeight: 1 })
      subNVue?.setStyle?.({
        position: 'absolute',
        left: '-9999px',
        top: '0px',
        width: '1px',
        height: '1px',
        background: 'transparent',
        opacity: 0,
        zindex: 0,
        zIndex: 0
      })
      subNVue?.hide?.('none', 0)
    }
    shellOpened = false
  }

  const resetSession = (detail = '', errorMessage = '') => {
    activeSessionId = ''
    isReady.value = false
    endAppNvueTrainingShellSession(detail, errorMessage)
  }

  const start = async (): Promise<TrainingFrameSourceStartResult> => {
    const permissionResult = await requestAppMediaPermissions(['camera'])
    logFrameSource('appLive:nvue:start:permission', {
      granted: permissionResult.granted,
      denied: permissionResult.denied,
      permanentlyDenied: permissionResult.permanentlyDenied
    })
    if (!permissionResult.granted) {
      return { ok: false, errorMessage: buildMediaPermissionDeniedMessage(['camera'], permissionResult) }
    }

    startToken += 1
    suppressNextClosedNotify = false
    const currentStartToken = startToken
    const sessionId = `live-train-${Date.now()}`
    const shellPayload = options.getAppNvueShellPayload?.()
    activeSessionId = sessionId
    beginAppNvueTrainingShellSession(sessionId, '正在打开 nvue 预览窗')
    logFrameSource('appLive:nvue:start:enter', { sessionId, mode: 'subnvue' })

    return await new Promise<TrainingFrameSourceStartResult>((resolve) => {
      let settled = false
      const finalize = (result: TrainingFrameSourceStartResult) => {
        if (settled) return
        settled = true
        if (!result.ok) {
          hideShell()
          resetSession('nvue 预览窗启动失败', result.errorMessage || '')
        }
        resolve(result)
      }
      const timeoutHandle = setTimeout(() => {
        hideShell()
        finalize({ ok: false, errorMessage: 'nvue 预览窗启动超时，未收到首帧' })
      }, NVUE_SUB_START_TIMEOUT_MS)

      subNVue = getSubNVueById()
      logFrameSource('appLive:nvue:subObj', {
        found: !!subNVue,
        hasShow: typeof subNVue?.show === 'function',
        hasSetStyle: typeof subNVue?.setStyle === 'function',
        hasPostMessage: typeof subNVue?.postMessage === 'function',
        hasOnMessage: typeof subNVue?.onMessage === 'function',
        hasEvalJS: typeof resolveSubViewEvalJS() === 'function',
        keys: subNVue ? Object.keys(subNVue) : []
      })
      try {
        const g = globalThis as Record<string, unknown>
        const pw = g.plus as { webview?: { all?: () => Array<Record<string, unknown>>; getWebviewById?: (id: string) => Record<string, unknown> | null } } | undefined
        if (pw?.webview) {
          const all = pw.webview.all?.() || []
          const byId = pw.webview.getWebviewById?.(NVUE_SUB_VIEW_ID)
          logFrameSource('appLive:nvue:webviewProbe', {
            total: all.length,
            ids: all.map(v => v.id).filter(Boolean),
            byIdFound: !!byId,
            byIdUrl: (byId as Record<string, unknown>)?.url ?? (byId as Record<string, unknown>)?.__path__ ?? null
          })
        }
      } catch (e) { logFrameSource('appLive:nvue:webviewProbe:error', { msg: String(e) }) }
      if (!subNVue) {
        clearTimeout(timeoutHandle)
        finalize({ ok: false, errorMessage: '未找到 nvue 预览子窗体' })
        return
      }
      bindSubNVueMessages()

      const startPreviewFromHost = (reason: string) => {
        if (currentStartToken !== startToken) return
        if (shellPayload) emitShellCommand('configure', { reason, config: shellPayload })
        emitShellCommand('start-preview', { reason })
      }

      onStatus = (payload) => {
        if (currentStartToken !== startToken) return
        if (payload.reason === 'shell:ready' || payload.reason === 'shell:config-request') {
          startPreviewFromHost(String(payload.reason))
        }
        if (typeof payload.devicePosition === 'string') {
          cameraFacing.value = payload.devicePosition === 'front' ? 'front' : 'back'
          previewMirrored.value = cameraFacing.value === 'front'
          snapshotMirrored.value = typeof payload.snapshotMirrored === 'boolean'
            ? payload.snapshotMirrored
            : previewMirrored.value
          syncMirrorState('status:devicePosition')
        }
        updateAppNvueTrainingShellSession({
          phase: typeof payload.phase === 'string' ? payload.phase : '',
          detail: typeof payload.detail === 'string' ? payload.detail : typeof payload.reason === 'string' ? payload.reason : '',
          errorMessage: typeof payload.errorMessage === 'string' ? payload.errorMessage : '',
          devicePosition: typeof payload.devicePosition === 'string' ? payload.devicePosition : '',
          ts: typeof payload.ts === 'number' ? payload.ts : undefined
        })
        if (payload.previewFrameReady === true && !settled) {
          clearTimeout(timeoutHandle)
          isReady.value = true
          logFrameSource('appLive:nvue:start:firstPreviewFrame', { sessionId, mode: 'subnvue' })
          finalize({ ok: true })
        }
      }

      onError = (payload) => {
        const message = normalizeMessage(payload.message, 'nvue 预览窗异常')
        logFrameSource('appLive:nvue:error', { sessionId, message, payload })
        if (!isReady.value) {
          clearTimeout(timeoutHandle)
          finalize({ ok: false, errorMessage: message })
        }
      }

      onClosed = (payload) => {
        const detail = typeof payload.detail === 'string' ? payload.detail : 'nvue 预览窗已关闭'
        logFrameSource('appLive:nvue:closed', { sessionId, detail })
        const shouldNotifyHost = !suppressNextClosedNotify
        suppressNextClosedNotify = false
        hideShell()
        resetSession(detail)
        if (shouldNotifyHost) options.onClosed?.(detail)
      }

      if (shellPayload) emitShellCommand('configure', { reason: 'start:before-show', config: shellPayload })
      void showShell('start', {
        autoStartPreview: true,
        config: shellPayload || null
      }).then((shown) => {
        if (!shown) {
          logFrameSource('appLive:nvue:show:continue-with-command', { reason: 'show-failed' })
        }
        startPreviewFromHost(shown ? 'start:after-show' : 'start:after-show-failed')
        ;[80, 360, 900].forEach((delay) => {
          setTimeout(() => {
            startPreviewFromHost(`start-${delay}`)
          }, delay)
        })
      }).catch((error) => {
        logFrameSource('appLive:nvue:show:exception', { message: normalizeMessage(error, 'show subNVue exception') })
        startPreviewFromHost('start:show-exception')
      })
    })
  }

  const stop = () => {
    if (activeSessionId) logFrameSource('appLive:nvue:stop', { sessionId: activeSessionId, mode: 'subnvue' })
    suppressNextClosedNotify = true
    emitShellCommand('stop', { reason: 'host-stop' })
    hideShell()
    resetSession('宿主页已结束训练')
  }

  const getCurrentFrame = (): TrainingFrameSnapshot | null => null

  const switchCamera = async () => {
    emitShellCommand('switch-camera')
    return Boolean(subNVue?.postMessage)
  }

  const markLatencyFrameComplete = (frameId: number) => {
    if (!Number.isFinite(frameId) || frameId <= 0) return
    logFrameSourceThrottled('appLive:nvue:latencyFrameComplete', LATENCY_LOG_INTERVAL, { frameId })
  }

  onUnmounted(() => {
    stop()
    unbindUniBusMessages()
  })

  bindUniBusMessages()

  return {
    kind: 'app-live-pusher-nvue',
    isReady,
    cameraFacing,
    previewMirrored,
    snapshotMirrored,
    overlayMirrorX,
    isMirrored,
    start,
    stop,
    getCurrentFrame,
    syncLayout: applySubNVueLayout,
    markLatencyFrameComplete,
    switchCamera
  }
}
