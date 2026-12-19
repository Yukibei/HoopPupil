<script lang="ts">
import { defineComponent, type PropType } from 'vue'
import { writeDiagnosticLog } from '../../../../../utils/app/diagnosticLog'
import type {
  AppNativeLivePusherDiagnosticStatus,
  AppNativeLivePusherOwnerKind
} from '../appNativeLivePusher.diagnostic'

type LivePusherStateCode = number | string | null
type AppNativeLivePusherHostMode = 'live-pusher' | 'rect-host'
type AppNativeLivePusherOrientation = 'vertical' | 'horizontal'
type AppNativeLivePusherAspect = '9:16' | '16:9'

interface LivePusherStatePayload {
  code: LivePusherStateCode
  message: string
}

interface SnapshotLoopOptions {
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

interface PreviewStartResult {
  ok: boolean
  errorMessage?: string
  stateCode?: LivePusherStateCode
  stateMessage?: string
  snapshotPath?: string
}

interface UniLivePusherContextLike {
  startPreview?: (options?: { success?: () => void; fail?: (error: unknown) => void }) => void
  stopPreview?: (options?: { success?: () => void; fail?: (error: unknown) => void }) => void
  snapshot?: (options?: { success?: (result: { tempImagePath?: string }) => void; fail?: (error: unknown) => void }) => void
  switchCamera?: (options?: { success?: () => void; fail?: (error: unknown) => void }) => void
}

const LIVE_TRAIN_LOG_PREFIX = '[LIVE-TRAIN]'
const PREVIEW_READY_CODES = new Set([1003, 1007])
const PREVIEW_BOOTSTRAP_WAIT_MS = 160
const PREVIEW_ASSUME_READY_DELAY_MS = 520
const SNAPSHOT_PROBE_TIMEOUT_MS = 1100
const SNAPSHOT_PROBE_RETRY_TIMES = 3
const SNAPSHOT_PROBE_RETRY_DELAY_MS = 700
const SNAPSHOT_LOOP_INITIAL_DELAY_MS = 600
const SNAPSHOT_LOOP_READY_TIMEOUT_MS = 2600
const SNAPSHOT_LOOP_MIN_INTERVAL_MS = 900

const logLiveTrain = (tag: string, payload?: unknown, level: 'log' | 'warn' | 'error' = 'log') => {
  writeDiagnosticLog(LIVE_TRAIN_LOG_PREFIX, tag, payload, level)
}

const normalizeMessage = (error: unknown, fallback: string) => {
  if (!error) return fallback
  if (typeof error === 'string') return error
  const candidate = error as { errMsg?: string; message?: string; code?: number | string }
  return candidate.errMsg || candidate.message || (candidate.code ? `${fallback}（${candidate.code}）` : fallback)
}

const normalizeStatePayload = (event: unknown): LivePusherStatePayload => {
  const detail = (
    event
    && typeof event === 'object'
    && 'detail' in (event as Record<string, unknown>)
    ? (event as { detail?: { code?: number | string; message?: string } }).detail
    : event as { code?: number | string; message?: string } | undefined
  ) || undefined
  return {
    code: detail?.code ?? null,
    message: detail?.message || ''
  }
}

export default defineComponent({
  name: 'AppNativeLivePusher',
  props: {
    componentId: { type: String, required: true },
    hostMode: {
      type: String as PropType<AppNativeLivePusherHostMode>,
      default: 'live-pusher'
    },
    devicePosition: { type: String, default: 'front' },
    pusherOrientation: {
      type: String as PropType<AppNativeLivePusherOrientation>,
      default: 'vertical'
    },
    pusherAspect: {
      type: String as PropType<AppNativeLivePusherAspect>,
      default: '9:16'
    },
    pusherStyle: {
      type: String,
      default: ''
    },
    ownerVm: {
      type: Object as PropType<object | null>,
      default: null
    }
  },
  emits: ['ready', 'statechange', 'error', 'status'],
  watch: {
    pusherOrientation() {
      this.logLayoutProps('orientation')
    },
    pusherAspect() {
      this.logLayoutProps('aspect')
    },
    pusherStyle() {
      this.logLayoutProps('style')
    }
  },
  data() {
    return {
      context: null as UniLivePusherContextLike | null,
      currentStateCode: null as LivePusherStateCode,
      currentStateMessage: '',
      currentErrorMessage: '',
      previewPending: false,
      previewApiCalled: false,
      previewFrameReady: false,
      snapshotTimer: null as ReturnType<typeof setInterval> | null,
      snapshotReadyTimer: null as ReturnType<typeof setInterval> | null,
      snapshotHung: false,
      latencyFrameSeq: 0
    }
  },
  mounted() {
    this.$nextTick(() => {
      setTimeout(() => {
        logLiveTrain('appLive:component:mounted', {
          componentId: this.componentId,
          hostMode: this.hostMode,
          devicePosition: this.devicePosition,
          pusherOrientation: this.pusherOrientation,
          pusherAspect: this.pusherAspect
        })
        if (!this.isLivePusherMode()) {
          this.emitStatus('mounted:host-only', `${this.hostMode}:${this.devicePosition}`)
          this.$emit('ready', { ts: Date.now() })
          return
        }
        try {
          this.ensureContext()
          this.emitStatus('mounted:context-ready')
        } catch (error) {
          const message = normalizeMessage(error, 'createLivePusherContext 失败')
          this.currentErrorMessage = message
          logLiveTrain('appLive:component:context:error', { message }, 'error')
          this.emitStatus('mounted:context-error', message)
          this.$emit('error', { code: null, message })
        }
        this.$emit('ready', { ts: Date.now() })
      }, 32)
    })
  },
  beforeUnmount() {
    this.stop()
  },
  methods: {
    isLivePusherMode() {
      return this.hostMode === 'live-pusher'
    },
    logLayoutProps(reason: string) {
      logLiveTrain('appLive:component:layoutProps', {
        componentId: this.componentId,
        reason,
        pusherOrientation: this.pusherOrientation,
        pusherAspect: this.pusherAspect,
        hasPusherStyle: !!this.pusherStyle
      })
    },
    getOwnerKind(): AppNativeLivePusherOwnerKind {
      return this.ownerVm ? 'component-vm+page-meta' : 'component-vm'
    },
    buildStatusPayload(reason: string, detail = ''): AppNativeLivePusherDiagnosticStatus {
      const owner = this.resolveContextOwner()
      return {
        reason,
        componentId: this.componentId,
        ownerKind: this.getOwnerKind(),
        hasOwnerPage: !!(owner as { $page?: unknown })?.$page,
        hasOwnerMeta: !!((owner as { $page?: { meta?: unknown } })?.$page?.meta),
        hasContext: !!this.context,
        previewPending: this.previewPending,
        previewApiCalled: this.previewApiCalled,
        previewFrameReady: this.previewFrameReady,
        snapshotHung: this.snapshotHung,
        stateCode: this.currentStateCode,
        stateMessage: this.currentStateMessage,
        errorMessage: this.currentErrorMessage,
        detail,
        ts: Date.now()
      }
    },
    emitStatus(reason: string, detail = '') {
      this.$emit('status', this.buildStatusPayload(reason, detail))
    },
    resolveContextOwner() {
      const componentOwner = this as unknown as {
        $page?: { meta?: unknown }
      }
      const pageOwner = this.ownerVm as null | {
        $page?: { meta?: unknown }
      }

      if (!componentOwner.$page && pageOwner?.$page) {
        componentOwner.$page = pageOwner.$page
      }

      return componentOwner
    },
    ensureContext() {
      if (!this.isLivePusherMode()) {
        throw new Error('当前后端未启用 createLivePusherContext')
      }
      if (this.context) {
        return this.context
      }
      const owner = this.resolveContextOwner()
      logLiveTrain('appLive:component:createContext', {
        componentId: this.componentId,
        ownerKind: this.getOwnerKind(),
        hasOwnerPage: !!(owner as { $page?: unknown })?.$page,
        hasOwnerMeta: !!((owner as { $page?: { meta?: unknown } })?.$page?.meta)
      })
      this.context = uni.createLivePusherContext(this.componentId, owner) as unknown as UniLivePusherContextLike
      logLiveTrain('appLive:componentContextReady', {
        componentId: this.componentId
      })
      this.emitStatus('context:ready')
      return this.context
    },
    handleStateChange(event: unknown) {
      const payload = normalizeStatePayload(event)
      this.currentStateCode = payload.code
      this.currentStateMessage = payload.message
      if (payload.code !== null && PREVIEW_READY_CODES.has(Number(payload.code))) {
        this.previewPending = false
        this.previewApiCalled = true
        this.previewFrameReady = true
      }
      logLiveTrain('appLive:component:statechange', payload)
      this.emitStatus('statechange', payload.message || String(payload.code ?? ''))
      this.$emit('statechange', payload)
    },
    handleError(event: unknown) {
      const payload = normalizeStatePayload(event)
      this.currentErrorMessage = payload.message || 'live-pusher error'
      logLiveTrain('appLive:component:error', payload, 'error')
      this.emitStatus('error', this.currentErrorMessage)
      this.$emit('error', payload)
    },
    waitForPreviewReady(timeoutMs = 2400) {
      return new Promise<boolean>((resolve) => {
        const startedAt = Date.now()
        const timer = setInterval(() => {
          if (PREVIEW_READY_CODES.has(Number(this.currentStateCode))) {
            clearInterval(timer)
            resolve(true)
            return
          }
          if (this.currentErrorMessage) {
            clearInterval(timer)
            resolve(false)
            return
          }
          if (Date.now() - startedAt >= timeoutMs) {
            clearInterval(timer)
            resolve(false)
          }
        }, 80)
      })
    },
    async probeSnapshotReady(context: UniLivePusherContextLike, timeoutMs = SNAPSHOT_PROBE_TIMEOUT_MS) {
      if (!context?.snapshot) {
        return { ok: false, errorMessage: 'live-pusher context 缺少 snapshot' }
      }
      return new Promise<{ ok: boolean; path?: string; errorMessage?: string }>((resolve) => {
        let settled = false
        const finalize = (payload: { ok: boolean; path?: string; errorMessage?: string }) => {
          if (settled) return
          settled = true
          resolve(payload)
        }
        const timer = setTimeout(() => {
          finalize({ ok: false, errorMessage: 'snapshot 就绪探针超时' })
        }, timeoutMs)

        try {
          context.snapshot?.({
            success: (result) => {
              clearTimeout(timer)
              const path = String(result?.tempImagePath || '').trim()
              if (!path) {
                finalize({ ok: false, errorMessage: 'snapshot 就绪探针返回空路径' })
                return
              }
              finalize({ ok: true, path })
            },
            fail: (error) => {
              clearTimeout(timer)
              finalize({ ok: false, errorMessage: normalizeMessage(error, 'snapshot 就绪探针失败') })
            }
          })
        } catch (error) {
          clearTimeout(timer)
          finalize({ ok: false, errorMessage: normalizeMessage(error, 'snapshot 就绪探针调用异常') })
        }
      })
    },
    async waitForSnapshotReady(context: UniLivePusherContextLike) {
      let lastErrorMessage = ''
      for (let attempt = 1; attempt <= SNAPSHOT_PROBE_RETRY_TIMES; attempt += 1) {
        const probe = await this.probeSnapshotReady(context)
        if (probe.ok) {
          return probe
        }
        lastErrorMessage = probe.errorMessage || 'snapshot 就绪探针超时'
        this.emitStatus('preview:probe-retry', `attempt=${attempt} · ${lastErrorMessage}`)
        if (attempt < SNAPSHOT_PROBE_RETRY_TIMES) {
          await new Promise((resolve) => setTimeout(resolve, SNAPSHOT_PROBE_RETRY_DELAY_MS))
        }
      }
      return {
        ok: false,
        errorMessage: lastErrorMessage || 'snapshot 就绪探针超时'
      }
    },
    async startPreview(): Promise<PreviewStartResult> {
      if (!this.isLivePusherMode()) {
        return {
          ok: false,
          errorMessage: '当前后端未启用 createLivePusherContext 预览'
        }
      }
      this.currentErrorMessage = ''
      this.currentStateCode = null
      this.currentStateMessage = ''
      this.previewPending = false
      this.previewApiCalled = false
      this.previewFrameReady = false
      let context: UniLivePusherContextLike
      try {
        context = this.ensureContext()
      } catch (error) {
        return {
          ok: false,
          errorMessage: normalizeMessage(error, 'createLivePusherContext 失败')
        }
      }
      if (!context?.startPreview) {
        return { ok: false, errorMessage: 'live-pusher context 缺少 startPreview' }
      }
      await new Promise((resolve) => setTimeout(resolve, PREVIEW_BOOTSTRAP_WAIT_MS))
      try {
        this.previewPending = true
        logLiveTrain('appLive:component:startPreview:call', {
          componentId: this.componentId
        })
        this.emitStatus('startPreview:call')
        context.startPreview({
          success: () => {
            this.previewPending = false
            this.previewApiCalled = true
            logLiveTrain('appLive:component:startPreview:invoked', {
              componentId: this.componentId
            })
            this.emitStatus('startPreview:invoked')
          },
          fail: (error) => {
            this.previewPending = false
            this.previewApiCalled = false
            this.previewFrameReady = false
            this.currentErrorMessage = normalizeMessage(error, 'startPreview 调用失败')
            this.emitStatus('startPreview:fail', this.currentErrorMessage)
          }
        })
        this.previewApiCalled = true
      } catch (error) {
        this.previewPending = false
        this.emitStatus('startPreview:exception', normalizeMessage(error, 'startPreview 调用异常'))
        return {
          ok: false,
          errorMessage: normalizeMessage(error, 'startPreview 调用异常')
        }
      }

      await new Promise((resolve) => setTimeout(resolve, PREVIEW_ASSUME_READY_DELAY_MS))
      const ready = PREVIEW_READY_CODES.has(Number(this.currentStateCode))
      if (!ready) {
        if (this.currentErrorMessage) {
          this.emitStatus('preview:not-ready', this.currentErrorMessage)
          return {
            ok: false,
            errorMessage: this.currentErrorMessage,
            stateCode: this.currentStateCode,
            stateMessage: this.currentStateMessage
          }
        }

        logLiveTrain('appLive:component:preview:assume-ready', {
          componentId: this.componentId,
          reason: 'startPreview-no-error'
        })
        this.previewPending = false
        this.previewApiCalled = true
        this.previewFrameReady = true
        this.emitStatus('preview:assume-ready', 'startPreview 未触发错误，按可见预览继续')
        return {
          ok: true,
          stateCode: this.currentStateCode,
          stateMessage: this.currentStateMessage || 'assume-ready'
        }
      }
      this.previewFrameReady = true
      this.emitStatus('preview:ready', this.currentStateMessage || 'statechange-ready')
      return {
        ok: true,
        stateCode: this.currentStateCode,
        stateMessage: this.currentStateMessage
      }
    },
    startSnapshotLoop(options: SnapshotLoopOptions = {}) {
      if (!this.isLivePusherMode()) {
        this.emitStatus('snapshotLoop:host-only', '当前后端未启用 createLivePusherContext')
        options.onError?.('当前后端未启用 createLivePusherContext')
        return
      }
      this.stopSnapshotLoop()
      this.snapshotHung = false
      this.emitStatus('snapshotLoop:init')
      let context: UniLivePusherContextLike
      try {
        context = this.ensureContext()
      } catch (error) {
        this.emitStatus('snapshotLoop:context-error', normalizeMessage(error, 'createLivePusherContext 失败'))
        options.onError?.(normalizeMessage(error, 'createLivePusherContext 失败'))
        return
      }
      if (!context?.snapshot) {
        this.emitStatus('snapshotLoop:no-snapshot-api', 'live-pusher context 缺少 snapshot')
        options.onError?.('live-pusher context 缺少 snapshot')
        return
      }

      if (!this.previewApiCalled) {
        this.emitStatus('snapshotLoop:blocked', 'live-pusher 预览尚未启动，已阻止 snapshot loop')
        options.onError?.('live-pusher 预览尚未启动，已阻止 snapshot loop')
        return
      }

      const interval = Math.max(options.intervalMs ?? SNAPSHOT_LOOP_MIN_INTERVAL_MS, SNAPSHOT_LOOP_MIN_INTERVAL_MS)
      let inFlight = false
      let requestPending = false
      let requestCount = 0
      let timeoutHandle: ReturnType<typeof setTimeout> | null = null
      let emptyCount = 0
      let readyStartedAt = 0

      const clearTimeoutHandle = () => {
        if (timeoutHandle) {
          clearTimeout(timeoutHandle)
          timeoutHandle = null
        }
      }

      const clearReadyTimer = () => {
        if (this.snapshotReadyTimer) {
          clearInterval(this.snapshotReadyTimer)
          this.snapshotReadyTimer = null
        }
      }

      const requestSnapshot = async () => {
        if (requestPending || inFlight || this.snapshotHung || !this.previewFrameReady) return
        requestPending = true
        try {
          const beforeRequest = await options.beforeRequest?.()
          if (beforeRequest === false) {
            requestPending = false
            return
          }
        } catch (error) {
          requestPending = false
          options.onError?.(normalizeMessage(error, 'live-pusher snapshot 发起前校验失败'))
          return
        }
        inFlight = true
        requestPending = false
        requestCount += 1
        const frameId = this.latencyFrameSeq + 1
        this.latencyFrameSeq = frameId
        const t0 = Date.now()
        console.log('[LATENCY] t0:snapshot-request', {
          frameId,
          source: 'app-native-live-pusher',
          requestCount
        })
        if (requestCount === 1 || requestCount % 20 === 0) {
          options.onDebug?.(`live-pusher snapshot 发起请求 #${requestCount}`)
        }
        clearTimeoutHandle()
        timeoutHandle = setTimeout(() => {
          this.snapshotHung = true
          this.stopSnapshotLoop()
          this.emitStatus('snapshotLoop:hung', `第 ${requestCount} 次请求超时`)
          options.onError?.(`live-pusher snapshot 超时（第 ${requestCount} 次），已熔断避免连续快照触发闪退`)
        }, Math.max(interval * 4, 900))

        try {
          context.snapshot?.({
            success: async (result) => {
              clearTimeoutHandle()
              inFlight = false
              this.snapshotHung = false
              const path = String(result?.tempImagePath || '').trim()
              if (!path) {
                emptyCount += 1
                if (emptyCount === 1 || emptyCount === 5 || emptyCount % 20 === 0) {
                  this.emitStatus('snapshotLoop:empty-path', `第 ${emptyCount} 次空路径`)
                  options.onError?.(`live-pusher snapshot 返回空路径（第 ${emptyCount} 次）`)
                }
                return
              }
              emptyCount = 0
              const t1 = Date.now()
              console.log('[LATENCY] t1:snapshot-path', {
                frameId,
                source: 'app-native-live-pusher',
                dt: Math.max(0, t1 - t0)
              })
              try {
                await options.onFrame?.(path, t1, {
                  frameId,
                  t0,
                  t1,
                  source: 'app-native-live-pusher'
                })
              } catch (error) {
                options.onError?.(normalizeMessage(error, 'snapshot onFrame 失败'))
              }
            },
            fail: (error) => {
              clearTimeoutHandle()
              inFlight = false
              this.snapshotHung = false
              this.emitStatus('snapshotLoop:snapshot-fail', normalizeMessage(error, 'live-pusher snapshot 失败'))
              options.onError?.(normalizeMessage(error, 'live-pusher snapshot 失败'))
            }
          })
        } catch (error) {
          clearTimeoutHandle()
          inFlight = false
          this.snapshotHung = false
          this.emitStatus('snapshotLoop:snapshot-exception', normalizeMessage(error, 'live-pusher snapshot 调用异常'))
          options.onError?.(normalizeMessage(error, 'live-pusher snapshot 调用异常'))
        }
      }

      readyStartedAt = Date.now()
      this.snapshotReadyTimer = setInterval(() => {
        if (this.previewFrameReady) {
          clearReadyTimer()
          this.emitStatus('snapshotLoop:started', `interval=${interval}`)
          setTimeout(() => {
            requestSnapshot()
            this.snapshotTimer = setInterval(requestSnapshot, interval)
          }, SNAPSHOT_LOOP_INITIAL_DELAY_MS)
          return
        }
        if (Date.now() - readyStartedAt >= SNAPSHOT_LOOP_READY_TIMEOUT_MS) {
          clearReadyTimer()
          this.emitStatus('snapshotLoop:wait-timeout', 'live-pusher 首帧未就绪，已取消 snapshot loop')
          options.onError?.('live-pusher 首帧未就绪，已取消 snapshot loop')
        }
      }, 100)
    },
    stopSnapshotLoop() {
      if (this.snapshotTimer) {
        clearInterval(this.snapshotTimer)
        this.snapshotTimer = null
      }
      if (this.snapshotReadyTimer) {
        clearInterval(this.snapshotReadyTimer)
        this.snapshotReadyTimer = null
      }
      this.snapshotHung = false
      this.emitStatus('snapshotLoop:stopped')
    },
    async switchCamera() {
      if (!this.isLivePusherMode()) {
        return false
      }
      let context: UniLivePusherContextLike
      try {
        context = this.ensureContext()
      } catch {
        return false
      }
      if (!context?.switchCamera) {
        return false
      }
      try {
        await new Promise<void>((resolve, reject) => {
          context.switchCamera?.({
            success: () => resolve(),
            fail: (error) => reject(error)
          })
        })
        return true
      } catch {
        return false
      }
    },
    stop() {
      this.stopSnapshotLoop()
      this.previewPending = false
      this.previewApiCalled = false
      this.previewFrameReady = false
      const context = this.context
      if (!context) {
        this.emitStatus(this.isLivePusherMode() ? 'stop:no-context' : 'stop:host-only')
        return
      }
      // App-Vue 的 live-pusher stopPreview 在横竖屏切换/页面销毁时会偶发触发
      // uni-app-view 内部 null.childNodes/null.getBoundingClientRect，交给组件销毁回收更稳。
      this.emitStatus('stop:preview-skipped', 'avoid-native-layout-crash')
    }
  }
})
</script>

<template>
  <live-pusher
    v-if="hostMode === 'live-pusher'"
    :id="componentId"
    class="training-stage-card__hidden-pusher"
    :style="pusherStyle"
    mode="SD"
    :url="''"
    :muted="true"
    :enable-camera="true"
    :auto-focus="true"
    :beauty="0"
    :whiteness="0"
    :aspect="pusherAspect"
    :orientation="pusherOrientation"
    :device-position="devicePosition"
    @statechange="handleStateChange"
    @error="handleError"
  />
  <view
    v-else
    :id="componentId"
    class="training-stage-card__hidden-pusher"
    :style="pusherStyle"
  ></view>
</template>
