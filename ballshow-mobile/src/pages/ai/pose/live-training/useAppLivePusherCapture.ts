import { onUnmounted, ref, shallowRef } from 'vue'
import { writeDiagnosticLog } from '../../../../utils/app/diagnosticLog'

export type LivePusherPhase =
  | 'idle'
  | 'permission'
  | 'preview-starting'
  | 'preview-running'
  | 'snapshot-running'
  | 'error'
  | 'stopped'

interface LivePusherStateChangeDetail {
  code?: number | string
  message?: string
}

interface LivePusherHostRect {
  top: number
  left: number
  width: number
  height: number
}

interface PlusLivePusherSnapshotResult {
  tempImagePath?: string
  errMsg?: string
  message?: string
}

interface PlusLivePusherError {
  code?: number | string
  errMsg?: string
  message?: string
}

interface PlusLivePusherLike {
  preview: () => void
  snapshot: (
    successCallback?: (result: PlusLivePusherSnapshotResult | string) => void,
    errorCallback?: (error: PlusLivePusherError) => void
  ) => void
  switchCamera?: () => void
  close: () => void
  stop?: () => void
  addEventListener?: (
    event: string,
    listener: (payload: { detail?: LivePusherStateChangeDetail } | LivePusherStateChangeDetail) => void,
    capture?: boolean
  ) => void
  setStyles?: (styles: Record<string, unknown>) => void
}

interface SnapshotOptions {
  intervalMs?: number
  beforeRequest?: () => boolean | void | Promise<boolean | void>
  onFrame?: (tempImagePath: string, timestampMs: number, latency?: SnapshotLatencyMeta) => void | Promise<void>
  onError?: (message: string) => void
  onDebug?: (message: string) => void
}

interface SnapshotLatencyMeta {
  frameId: number
  t0: number
  t1: number
  source: string
}

type PlusRuntime = typeof globalThis & {
  plus?: {
    video?: {
      LivePusher?: new (id: string, styles?: Record<string, unknown>) => PlusLivePusherLike
      createLivePusher?: (id: string, styles?: Record<string, unknown>) => PlusLivePusherLike
      getLivePusherById?: (id: string) => PlusLivePusherLike | null
    }
    webview?: {
      currentWebview?: () => {
        append?: (nativeObj: PlusLivePusherLike) => void
      } | null
    }
  }
}

const PREVIEW_BOOTSTRAP_WAIT_MS = 520
const PREVIEW_SNAPSHOT_PROBE_TIMEOUT_MS = 1400
const PREVIEW_SNAPSHOT_PROBE_RETRY_TIMES = 3
const PREVIEW_SNAPSHOT_PROBE_RETRY_DELAY_MS = 360
const PREVIEW_RESTART_COOLDOWN_MS = 420
const SNAPSHOT_LOOP_INITIAL_DELAY_MS = 1800
const SNAPSHOT_LOOP_COLD_START_DELAY_MS = 1800
const SNAPSHOT_LOOP_RESPONSE_TIMEOUT_MS = 4800
const SNAPSHOT_LOOP_TIMEOUT_BACKOFF_MS = 2200
const HOST_RECT_WAIT_TIMEOUT_MS = 1600
const HOST_RECT_WAIT_INTERVAL_MS = 60
const LAYOUT_SYNC_RETRY_DELAYS_MS = [120, 360, 760, 1400]
const LIVE_TRAIN_LOG_PREFIX = '[LIVE-TRAIN]'
const PREVIEW_READY_CODES = new Set([1003, 1007])
const LIVE_PUSHER_BASE_STYLES = {
  url: '',
  mode: 'SD',
  muted: true,
  autopush: false,
  'enable-camera': true,
  'auto-focus': true,
  beauty: 0,
  whiteness: 0,
  aspect: '9:16',
  'device-position': 'front',
  zIndex: 3000,
  zindex: 3000,
  // 主舞台现在改回“原生 live-pusher 负责真实预览，bridge canvas 只画骨架/HUD”。
  // 继续把原生层压到 0.01 会导致用户只能看到 bootstrap 首帧静态图。
  opacity: 1,
  position: 'absolute'
} as const

const logAppLive = (tag: string, payload?: unknown, level: 'log' | 'warn' | 'error' = 'log') => {
  writeDiagnosticLog(LIVE_TRAIN_LOG_PREFIX, tag, payload, level)
}

/**
 * App-Plus 下本地摄像头预览专用 composable。
 *
 * 2026-04-19 关键修正：官方文档明确写了 app-vue 平台应使用 HTML5+ 的
 * plus.video.LivePusher，而不是 uni.createLivePusherContext。
 * 之前主链路里 createLivePusherContext/startPreview 可以“乐观成功”，但
 * snapshot 永远不返回，日志稳定表现为 previewOk=true + snapshot 超时。
 * 这里统一改成 plus.video.LivePusher 封装，让 app-vue 走官方建议路径。
 */
export const useAppLivePusherCapture = () => {
  const phase = ref<LivePusherPhase>('idle')
  const lastError = ref('')
  const snapshotCount = ref(0)
  const lastFramePath = ref('')
  const lastStateCode = ref<number | string | null>(null)
  const lastStateMessage = ref('')
  const pusherContext = shallowRef<PlusLivePusherLike | null>(null)
  let snapshotTimer: ReturnType<typeof setTimeout> | null = null
  let emptySnapshotCount = 0
  let pusherMountedToWebview = false
  let contextCreationMode: 'factory-append' | 'ctor-host' | null = null
  let snapshotLoopToken = 0
  let latencyFrameSeq = 0
  let lastStopAt = 0
  let layoutSyncTimers: ReturnType<typeof setTimeout>[] = []
  let layoutSyncPending = false
  let lastAppliedRectKey = ''

  const stopSnapshotTimer = () => {
    if (snapshotTimer) {
      clearTimeout(snapshotTimer)
      snapshotTimer = null
    }
  }

  const stopLayoutSyncTimers = () => {
    layoutSyncTimers.forEach((timer) => clearTimeout(timer))
    layoutSyncTimers = []
    layoutSyncPending = false
    lastAppliedRectKey = ''
  }

  const sleepMs = (timeoutMs: number) =>
    new Promise<void>((resolve) => {
      setTimeout(resolve, Math.max(timeoutMs, 0))
    })

  const resolvePlusVideo = () => {
    const runtime = globalThis as PlusRuntime
    return runtime.plus?.video || null
  }

  const extractErrorMessage = (error: unknown, fallback: string) => {
    if (!error) {
      return fallback
    }
    if (typeof error === 'string') {
      return error
    }
    const candidate = error as { errMsg?: string; message?: string; code?: number | string }
    return candidate.errMsg || candidate.message || (candidate.code ? `${fallback}（${candidate.code}）` : fallback)
  }

  const readFiniteNumber = (value: unknown, fallback = 0) =>
    typeof value === 'number' && Number.isFinite(value) ? value : fallback

  const toPx = (value: number, min = 0) => `${Math.max(Math.round(value), min)}px`

  const resolveFallbackRect = (): LivePusherHostRect => {
    try {
      const info = typeof uni.getWindowInfo === 'function'
        ? uni.getWindowInfo()
        : uni.getSystemInfoSync()
      const width = readFiniteNumber((info as { windowWidth?: number }).windowWidth, readFiniteNumber((info as { screenWidth?: number }).screenWidth, 360))
      const height = readFiniteNumber((info as { windowHeight?: number }).windowHeight, readFiniteNumber((info as { screenHeight?: number }).screenHeight, 640))
      return {
        top: 0,
        left: 0,
        width: Math.max(width, 1),
        height: Math.max(height, 1)
      }
    } catch {
      return {
        top: 0,
        left: 0,
        width: 360,
        height: 640
      }
    }
  }

  const normalizeHostRect = (
    rect: Record<string, unknown> | null | undefined,
    fallback: LivePusherHostRect
  ): LivePusherHostRect | null => {
    if (!rect || typeof rect !== 'object') {
      return null
    }
    const width = readFiniteNumber(rect.width)
    const height = readFiniteNumber(rect.height)
    if (width < 1 || height < 1) {
      return null
    }
    return {
      top: readFiniteNumber(rect.top, fallback.top),
      left: readFiniteNumber(rect.left, fallback.left),
      width,
      height
    }
  }

  const queryHostRect = (componentId: string, fallback: LivePusherHostRect) =>
    new Promise<LivePusherHostRect | null>((resolve) => {
      try {
        uni
          .createSelectorQuery()
          .select(`#${componentId}`)
          .boundingClientRect((rect) => {
            resolve(normalizeHostRect(rect as Record<string, unknown> | null | undefined, fallback))
          })
          .exec()
      } catch {
        resolve(null)
      }
    })

  const waitForHostRect = async (componentId: string) => {
    const fallback = resolveFallbackRect()
    const startedAt = Date.now()
    let attempt = 0
    let missingLogged = false
    while (true) {
      attempt += 1
      const rect = await queryHostRect(componentId, fallback)
      if (rect) {
        if (attempt > 1) {
          logAppLive('appLive:hostRect:resolved', {
            componentId,
            attempt,
            elapsedMs: Date.now() - startedAt,
            rect
          })
        }
        return rect
      }
      if (!missingLogged) {
        missingLogged = true
        logAppLive('appLive:hostRect:pending', {
          componentId,
          timeoutMs: HOST_RECT_WAIT_TIMEOUT_MS
        }, 'warn')
      }
      if (Date.now() - startedAt >= HOST_RECT_WAIT_TIMEOUT_MS) {
        logAppLive('appLive:hostRect:fallback', {
          componentId,
          attempt,
          elapsedMs: Date.now() - startedAt,
          rect: fallback
        }, 'warn')
        return fallback
      }
      await new Promise((resolve) => setTimeout(resolve, HOST_RECT_WAIT_INTERVAL_MS))
    }
  }

  const buildPusherStyles = (rect: LivePusherHostRect) => {
    const isLandscape = rect.width >= rect.height
    return {
      ...LIVE_PUSHER_BASE_STYLES,
      aspect: isLandscape ? '16:9' : '9:16',
      orientation: isLandscape ? 'horizontal' : 'vertical',
      top: toPx(rect.top),
      left: toPx(rect.left),
      width: toPx(rect.width, 1),
      height: toPx(rect.height, 1)
    }
  }

  const buildRectKey = (rect: LivePusherHostRect) => [
    Math.round(rect.top),
    Math.round(rect.left),
    Math.round(rect.width),
    Math.round(rect.height)
  ].join(':')

  const waitForPreviewReady = (timeoutMs = 2400) =>
    new Promise<boolean>((resolve) => {
      const startedAt = Date.now()
      const timer = setInterval(() => {
        if (phase.value === 'error') {
          clearInterval(timer)
          resolve(false)
          return
        }
        if (PREVIEW_READY_CODES.has(Number(lastStateCode.value))) {
          clearInterval(timer)
          resolve(true)
          return
        }
        if (Date.now() - startedAt >= timeoutMs) {
          clearInterval(timer)
          resolve(false)
        }
      }, 80)
    })

  const handleStateChange = (payload: { detail?: LivePusherStateChangeDetail } | LivePusherStateChangeDetail) => {
    const detail: LivePusherStateChangeDetail | undefined = (
      payload
      && typeof payload === 'object'
      && 'detail' in payload
      ? payload.detail
      : payload as LivePusherStateChangeDetail
    ) || undefined
    const code = detail?.code
    lastStateCode.value = code ?? null
    lastStateMessage.value = detail?.message || ''
    logAppLive('appLive:statechange', {
      code: code ?? null,
      message: detail?.message || ''
    })
    if (typeof code === 'number' && code < 0) {
      phase.value = 'error'
      lastError.value = `live-pusher 错误 ${code}: ${detail?.message || ''}`
      return
    }
    if (PREVIEW_READY_CODES.has(Number(code))) {
      phase.value = 'preview-running'
    }
  }

  const ensureContext = (componentId: string, initialRect?: LivePusherHostRect | null) => {
    if (pusherContext.value) {
      return pusherContext.value
    }

    const video = resolvePlusVideo()
    const existing = video?.getLivePusherById?.(componentId)
    if (existing) {
      try {
        existing.stop?.()
      } catch {
        // ignore stale native object stop failure
      }
      try {
        existing.close()
      } catch {
        // ignore stale native object close failure
      }
      logAppLive('appLive:staleContext:closed', { componentId }, 'warn')
    }

    const fallbackRect = initialRect || resolveFallbackRect()
    const createLivePusher = video?.createLivePusher
    const LivePusherCtor = video?.LivePusher
    if (typeof createLivePusher !== 'function' && typeof LivePusherCtor !== 'function') {
      lastError.value = '当前 App 壳包不可用 plus.video.LivePusher / createLivePusher'
      phase.value = 'error'
      return null
    }

    try {
      const initialStyles = buildPusherStyles(fallbackRect)
      let ctorError: unknown = null
      let mode: 'factory-append' | 'ctor-host' | null = null
      let pusher: PlusLivePusherLike | null = null
      logAppLive('appLive:create:api', {
        componentId,
        hasCreateLivePusher: typeof createLivePusher === 'function',
        hasLivePusherCtor: typeof LivePusherCtor === 'function',
        initialRect: fallbackRect
      })

      // 真机日志已经证明 createLivePusher + append 能稳定拿到 bootstrap snapshot；
      // 黑底的主因是我们之前把原生预览层压成了 0.01 透明度，不是 append 链路本身。
      // 因此主训练页优先回到更稳定的 factory-append，ctor-host 只做兼容回退。
      if (typeof createLivePusher === 'function') {
        const created = createLivePusher(componentId, initialStyles)
        if (created) {
          pusher = created
          mode = 'factory-append'
        } else {
          logAppLive('appLive:create:factoryEmpty', {
            componentId
          }, 'warn')
        }
      }

      if (!pusher && typeof LivePusherCtor === 'function') {
        try {
          pusher = new LivePusherCtor(componentId, initialStyles)
          mode = 'ctor-host'
        } catch (error) {
          ctorError = error
          logAppLive('appLive:create:ctorFailed', {
            componentId,
            message: extractErrorMessage(error, 'plus.video.LivePusher constructor 失败')
          }, 'warn')
        }
      }

      if (pusher && mode === 'factory-append' && ctorError) {
        logAppLive('appLive:create:factoryFallback', {
          componentId,
          message: extractErrorMessage(ctorError, 'ctor fallback')
        }, 'warn')
      }

      if (!pusher || !mode) {
        throw (ctorError || new Error('创建 plus.video.LivePusher 失败'))
      }
      contextCreationMode = mode
      logAppLive('appLive:create', {
        componentId,
        mode,
        rect: fallbackRect
      })
      pusher.addEventListener?.('statechange', handleStateChange, false)
      pusher.addEventListener?.('error', (event) => {
        const detail: LivePusherStateChangeDetail | undefined = (
          event
          && typeof event === 'object'
          && 'detail' in event
          ? event.detail
          : event as LivePusherStateChangeDetail
        ) || undefined
        lastError.value = detail?.message || 'live-pusher error'
        logAppLive('appLive:errorEvent', {
          message: detail?.message || '',
          code: detail?.code ?? null
        }, 'error')
      }, false)
      pusherContext.value = pusher
      return pusher
    } catch (error) {
      lastError.value = extractErrorMessage(error, '创建 plus.video.LivePusher 失败')
      phase.value = 'error'
      return null
    }
  }

  const applyContextStyles = async (
    componentId: string,
    ctx: PlusLivePusherLike,
    options: {
      rect?: LivePusherHostRect | null
      force?: boolean
      reason?: string
    } = {}
  ) => {
    const rect = options.rect || await queryHostRect(componentId, resolveFallbackRect()) || resolveFallbackRect()
    const rectKey = buildRectKey(rect)
    if (!options.force && rectKey === lastAppliedRectKey) {
      return true
    }
    try {
      ctx.setStyles?.(buildPusherStyles(rect))
      lastAppliedRectKey = rectKey
      logAppLive(options.reason || 'appLive:styles', {
        componentId,
        rect
      })
      return true
    } catch (error) {
      const message = extractErrorMessage(error, '同步 plus.video.LivePusher 样式失败')
      logAppLive('appLive:styles:error', {
        componentId,
        reason: options.reason || 'appLive:styles',
        message
      }, 'warn')
      if ((options.reason || '') !== 'appLive:layoutSync') {
        lastError.value = message
        phase.value = 'error'
      }
      return false
    }
  }

  const startLayoutSync = (componentId: string, ctx: PlusLivePusherLike) => {
    stopLayoutSyncTimers()
    logAppLive('appLive:layoutSync:ready', {
      componentId,
      hasContext: pusherContext.value === ctx,
      retryDelaysMs: LAYOUT_SYNC_RETRY_DELAYS_MS
    })
    layoutSyncTimers = LAYOUT_SYNC_RETRY_DELAYS_MS.map((delayMs, index) => setTimeout(() => {
      if (layoutSyncPending || pusherContext.value !== ctx) {
        return
      }
      layoutSyncPending = true
      applyContextStyles(componentId, ctx, {
        reason: index === 0 ? 'appLive:layoutSync' : 'appLive:layoutSync:retry'
      }).finally(() => {
        layoutSyncPending = false
      })
    }, delayMs))
  }

  const syncLayout = async (componentId: string, reason = 'appLive:layoutSync:manual') => {
    const ctx = pusherContext.value
    if (!ctx) {
      logAppLive('appLive:layoutSync:skip', {
        componentId,
        reason,
        hasContext: false
      })
      return false
    }
    if (layoutSyncPending) {
      return true
    }
    layoutSyncPending = true
    try {
      return await applyContextStyles(componentId, ctx, {
        force: true,
        reason
      })
    } finally {
      layoutSyncPending = false
    }
  }

  const mountContext = async (componentId: string, ctx: PlusLivePusherLike, rect: LivePusherHostRect) => {
    try {
      if (contextCreationMode === 'factory-append') {
        const runtime = globalThis as PlusRuntime
        const currentWebview = runtime.plus?.webview?.currentWebview?.()
        if (!currentWebview?.append) {
          lastError.value = '当前 Webview 不支持 append live-pusher'
          phase.value = 'error'
          return false
        }
        if (!pusherMountedToWebview) {
          currentWebview.append(ctx)
          pusherMountedToWebview = true
          logAppLive('appLive:append', {
            componentId,
            rect
          })
        }
      }
      const styleApplied = await applyContextStyles(componentId, ctx, {
        rect,
        force: true,
        reason: 'appLive:styles'
      })
      if (!styleApplied) {
        return false
      }
      startLayoutSync(componentId, ctx)
      return true
    } catch (error) {
      lastError.value = extractErrorMessage(error, '挂载 plus.video.LivePusher 失败')
      phase.value = 'error'
      return false
    }
  }

  const probeSnapshotReady = (ctx: PlusLivePusherLike, timeoutMs = PREVIEW_SNAPSHOT_PROBE_TIMEOUT_MS) =>
    new Promise<{ ok: boolean; path?: string; errorMessage?: string }>((resolve) => {
      let settled = false
      const finish = (payload: { ok: boolean; path?: string; errorMessage?: string }) => {
        if (settled) {
          return
        }
        settled = true
        resolve(payload)
      }
      const timer = setTimeout(() => {
        finish({ ok: false, errorMessage: `snapshot 就绪探针超时（${timeoutMs}ms）` })
      }, timeoutMs)

      try {
        ctx.snapshot(
          (result) => {
            clearTimeout(timer)
            const path = typeof result === 'string'
              ? result.trim()
              : String(result?.tempImagePath || result?.message || '').trim()
            if (!path) {
              finish({ ok: false, errorMessage: 'snapshot 就绪探针返回空路径' })
              return
            }
            finish({ ok: true, path })
          },
          (error) => {
            clearTimeout(timer)
            finish({ ok: false, errorMessage: extractErrorMessage(error, 'snapshot 就绪探针失败') })
          }
        )
      } catch (error) {
        clearTimeout(timer)
        finish({ ok: false, errorMessage: extractErrorMessage(error, 'snapshot 就绪探针调用异常') })
      }
    })

  const waitForSnapshotReady = async (ctx: PlusLivePusherLike, componentId: string) => {
    let lastProbeError = ''
    for (let attempt = 1; attempt <= PREVIEW_SNAPSHOT_PROBE_RETRY_TIMES; attempt += 1) {
      const probe = await probeSnapshotReady(ctx)
      if (probe.ok) {
        return probe
      }
      lastProbeError = probe.errorMessage || 'snapshot 就绪探针超时'
      if (attempt < PREVIEW_SNAPSHOT_PROBE_RETRY_TIMES) {
        logAppLive('appLive:preview:probeRetry', {
          attempt,
          componentId,
          reason: lastProbeError
        }, 'warn')
        await sleepMs(PREVIEW_SNAPSHOT_PROBE_RETRY_DELAY_MS)
      }
    }
    return {
      ok: false,
      errorMessage: lastProbeError || 'snapshot 就绪探针超时'
    }
  }

  const startPreview = async (componentId: string) => {
    if (phase.value === 'preview-running' || phase.value === 'preview-starting') {
      return true
    }

    if (pusherContext.value || phase.value === 'error') {
      stop()
    }

    const restartCooldownLeft = PREVIEW_RESTART_COOLDOWN_MS - (Date.now() - lastStopAt)
    if (restartCooldownLeft > 0) {
      logAppLive('appLive:start:cooldown', {
        componentId,
        waitMs: restartCooldownLeft
      })
      await sleepMs(restartCooldownLeft)
    }

    phase.value = 'permission'
    lastError.value = ''
    lastFramePath.value = ''
    lastStateCode.value = null
    lastStateMessage.value = ''
    const hostRect = await waitForHostRect(componentId)

    const ctx = ensureContext(componentId, hostRect)
    if (!ctx) {
      return false
    }
    const mounted = await mountContext(componentId, ctx, hostRect)
    if (!mounted) {
      return false
    }

    phase.value = 'preview-starting'
    try {
      // HTML5+ 文档要求在创建 LivePusher 后稍等再 preview，否则 native 层可能尚未完成绑定。
      await new Promise((resolve) => setTimeout(resolve, PREVIEW_BOOTSTRAP_WAIT_MS))
      ctx.preview()
    } catch (error) {
      lastError.value = extractErrorMessage(error, 'preview 失败')
      phase.value = 'error'
      return false
    }

    const ready = await waitForPreviewReady()
    if (!ready) {
      logAppLive('appLive:preview:no-event', {
        componentId,
        lastStateCode: lastStateCode.value ?? null,
        lastStateMessage: lastStateMessage.value || ''
      }, 'warn')
      const probe = await waitForSnapshotReady(ctx, componentId)
      if (probe.ok) {
        lastFramePath.value = probe.path || ''
        phase.value = 'preview-running'
        logAppLive('appLive:preview:snapshot-ready', {
          componentId,
          path: probe.path || ''
        })
        return true
      }
      if (contextCreationMode === 'ctor-host' && !lastError.value) {
        phase.value = 'preview-running'
        logAppLive('appLive:preview:assume-ready', {
          componentId,
          mode: contextCreationMode,
          reason: probe.errorMessage || 'ctor-host bootstrap snapshot unavailable'
        }, 'warn')
        return true
      }
      logAppLive('appLive:preview:not-ready', {
        componentId,
        reason: probe.errorMessage || 'unknown'
      }, 'warn')
      lastError.value = lastStateCode.value
        ? `摄像头预览未就绪：${lastStateCode.value} ${lastStateMessage.value}`.trim()
        : `摄像头预览未就绪：${probe.errorMessage || '未收到打开摄像头成功事件'}`
      phase.value = 'error'
      return false
    }
    return true
  }

  const switchCamera = async () => {
    const ctx = pusherContext.value
    if (!ctx || typeof ctx.switchCamera !== 'function') {
      lastError.value = '当前基座不支持 switchCamera'
      return false
    }
    try {
      ctx.switchCamera()
      await new Promise((resolve) => setTimeout(resolve, 180))
      return true
    } catch (error) {
      lastError.value = extractErrorMessage(error, 'switchCamera 失败')
      return false
    }
  }

  const startSnapshotLoop = (componentId: string, options: SnapshotOptions = {}) => {
    stopSnapshotTimer()
    emptySnapshotCount = 0

    const ctx = ensureContext(componentId)
    if (!ctx || typeof ctx.snapshot !== 'function') {
      lastError.value = '当前基座不支持 plus.video.LivePusher.snapshot'
      phase.value = 'error'
      return
    }

    phase.value = 'snapshot-running'
    const interval = Math.max(options.intervalMs ?? 250, 150)
    const loopToken = ++snapshotLoopToken
    let snapshotInFlight = false
    let snapshotRequestCount = 0
    let timeoutHandle: ReturnType<typeof setTimeout> | null = null
    let recoveringFromTimeout = false

    const clearSnapshotTimeout = () => {
      if (timeoutHandle) {
        clearTimeout(timeoutHandle)
        timeoutHandle = null
      }
    }

    const scheduleNextSnapshot = (delayMs = interval) => {
      if (loopToken !== snapshotLoopToken) {
        return
      }
      stopSnapshotTimer()
      snapshotTimer = setTimeout(() => {
        snapshotTimer = null
        requestSnapshot()
      }, Math.max(delayMs, 0))
    }

    const recoverAfterTimeout = async () => {
      if (recoveringFromTimeout || loopToken !== snapshotLoopToken) {
        return
      }
      recoveringFromTimeout = true
      try {
        stop()
        await sleepMs(PREVIEW_RESTART_COOLDOWN_MS)
        const previewOk = await startPreview(componentId)
        if (!previewOk) {
          options.onError?.(lastError.value || 'snapshot 超时后预览恢复失败')
          return
        }
        const recoveredFramePath = String(lastFramePath.value || '').trim()
        if (recoveredFramePath) {
          try {
            await options.onFrame?.(recoveredFramePath, Date.now())
          } catch (error) {
            options.onError?.(extractErrorMessage(error, 'snapshot 恢复帧处理失败'))
          }
        }
        startSnapshotLoop(componentId, options)
      } finally {
        recoveringFromTimeout = false
      }
    }

    const requestSnapshot = async () => {
      if (loopToken !== snapshotLoopToken || snapshotInFlight) {
        return
      }
      try {
        const beforeRequest = await options.beforeRequest?.()
        if (loopToken !== snapshotLoopToken || snapshotInFlight) {
          return
        }
        if (beforeRequest === false) {
          scheduleNextSnapshot(interval)
          return
        }
      } catch (error) {
        options.onError?.(extractErrorMessage(error, 'snapshot 发起前校验失败'))
        scheduleNextSnapshot(Math.max(interval, SNAPSHOT_LOOP_TIMEOUT_BACKOFF_MS))
        return
      }
      snapshotInFlight = true
      snapshotRequestCount += 1
      const frameId = latencyFrameSeq + 1
      latencyFrameSeq = frameId
      const t0 = Date.now()
      console.log('[LATENCY] t0:snapshot-request', {
        frameId,
        source: 'plus-native-live-pusher',
        snapshotRequestCount
      })
      if (snapshotRequestCount === 1 || snapshotRequestCount % 20 === 0) {
        options.onDebug?.(`plus.video.LivePusher.snapshot 发起请求 #${snapshotRequestCount}`)
      }
      clearSnapshotTimeout()
      timeoutHandle = setTimeout(() => {
        if (loopToken !== snapshotLoopToken || !snapshotInFlight) {
          return
        }
        options.onError?.(`plus.video.LivePusher.snapshot 超时（第 ${snapshotRequestCount} 次），正在重置预览`)
        void recoverAfterTimeout()
      }, Math.max(interval * 8, SNAPSHOT_LOOP_RESPONSE_TIMEOUT_MS))

      try {
        ctx.snapshot(
          async (result) => {
            clearSnapshotTimeout()
            if (loopToken !== snapshotLoopToken) {
              return
            }
            snapshotInFlight = false
            const path = typeof result === 'string'
              ? result
              : String(result?.tempImagePath || result?.message || '').trim()
            if (!path) {
              emptySnapshotCount += 1
              if (emptySnapshotCount === 1 || emptySnapshotCount === 5 || emptySnapshotCount % 20 === 0) {
                options.onError?.(`plus.video.LivePusher.snapshot 返回空路径（第 ${emptySnapshotCount} 次）`)
              }
              return
            }
            emptySnapshotCount = 0
            snapshotCount.value += 1
            lastFramePath.value = path
            phase.value = 'preview-running'
            const t1 = Date.now()
            console.log('[LATENCY] t1:snapshot-path', {
              frameId,
              source: 'plus-native-live-pusher',
              dt: Math.max(0, t1 - t0)
            })
            if (snapshotRequestCount === 1 || snapshotRequestCount % 20 === 0) {
              options.onDebug?.(`plus.video.LivePusher.snapshot success #${snapshotRequestCount}`)
            }
            try {
              await options.onFrame?.(path, t1, {
                frameId,
                t0,
                t1,
                source: 'plus-native-live-pusher'
              })
            } catch (error) {
              options.onError?.(extractErrorMessage(error, 'snapshot onFrame 失败'))
            }
            if (loopToken !== snapshotLoopToken) {
              return
            }
            scheduleNextSnapshot(interval)
          },
          (error) => {
            clearSnapshotTimeout()
            if (loopToken !== snapshotLoopToken) {
              return
            }
            snapshotInFlight = false
            options.onError?.(extractErrorMessage(error, 'plus.video.LivePusher.snapshot 失败'))
            scheduleNextSnapshot(Math.max(interval, SNAPSHOT_LOOP_TIMEOUT_BACKOFF_MS))
          }
        )
      } catch (error) {
        clearSnapshotTimeout()
        if (loopToken !== snapshotLoopToken) {
          return
        }
        snapshotInFlight = false
        options.onError?.(`plus.video.LivePusher.snapshot 调用异常：${extractErrorMessage(error, 'unknown error')}`)
        scheduleNextSnapshot(Math.max(interval, SNAPSHOT_LOOP_TIMEOUT_BACKOFF_MS))
      }
    }

    scheduleNextSnapshot(lastFramePath.value ? SNAPSHOT_LOOP_INITIAL_DELAY_MS : SNAPSHOT_LOOP_COLD_START_DELAY_MS)
  }

  const stop = () => {
    snapshotLoopToken += 1
    stopSnapshotTimer()
    stopLayoutSyncTimers()
    lastFramePath.value = ''
    emptySnapshotCount = 0
    lastStopAt = Date.now()
    const ctx = pusherContext.value
    if (ctx) {
      try {
        ctx.stop?.()
      } catch {
        // ignore
      }
      try {
        ctx.close()
      } catch {
        // ignore
      }
      pusherContext.value = null
    }
    pusherMountedToWebview = false
    contextCreationMode = null
    phase.value = 'stopped'
  }

  onUnmounted(() => {
    stop()
  })

  return {
    phase,
    lastError,
    snapshotCount,
    lastFramePath,
    lastStateCode,
    lastStateMessage,
    handleStateChange,
    startPreview,
    startSnapshotLoop,
    syncLayout,
    switchCamera,
    stop
  }
}
