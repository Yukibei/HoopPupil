import type { AppRtcSessionSnapshot } from '../appRtcTypes'

export type FloatingVideoLayout = {
  height: number
  left: number
  top: number
  width: number
}

type SubNVueStyle = Record<string, string>
type SubNVueMessage = {
  eventName?: string
  payload?: Record<string, unknown>
  data?: SubNVueMessage
}

type SubNVueLike = {
  hide?: (animationType?: string, duration?: number) => void
  onMessage?: (listener: (message: SubNVueMessage) => void) => void
  postMessage?: (message: SubNVueMessage) => void
  setStyle?: (style: SubNVueStyle) => void
  show?: (animationType?: string, duration?: number) => void
}

type UniWithSubNVue = {
  getSubNVueById?: (id: string) => unknown
}

type PlusWebviewLike = {
  append?: (child: unknown) => void
  evalJS?: (script: string) => void
  hide?: (animationType?: string, duration?: number) => void
  show?: (animationType?: string, duration?: number) => void
}

type FloatingVideoTouchHandler = (payload: Record<string, unknown>) => void

export type FloatingVideoSubNVueHandlers = {
  onStatus?: FloatingVideoTouchHandler
  onTouchEnd: FloatingVideoTouchHandler
  onTouchMove: FloatingVideoTouchHandler
  onTouchStart: FloatingVideoTouchHandler
}

const SUB_NVUE_ID = 'call-floating-video-sub'
const UPDATE_EVENT = 'call-floating-video:update'
const HIDE_EVENT = 'call-floating-video:hide'
const COMMAND_BUS_EVENT = 'call-floating-video:command'
const STATUS_EVENT = 'call-floating-video:status'
const TOUCH_EVENT = 'call-floating-video:touch'
const GLOBAL_COMMAND_HANDLER = '__CALL_FLOATING_VIDEO_SUB_HANDLE_COMMAND__'

let currentSubNVue: SubNVueLike | null = null
let activeHandlers: FloatingVideoSubNVueHandlers | null = null
let hideCommandSent = false
let lastViewKey = ''
let lastUpdateContentKey = ''
let lastUpdatePayloadKey = ''
let lastDispatchKey = ''
let commandSeq = 0
let messageBound = false
let statusBusBound = false
let repeatUpdateTimer: ReturnType<typeof setTimeout> | null = null
let lastAttachedWebviewId = ''

const toPx = (value: number) => `${Math.round(value)}px`

const stringifyForEval = (value: unknown) =>
  JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')

const normalizeMessage = (message: SubNVueMessage) => {
  const data = message?.data && typeof message.data === 'object' ? message.data : message
  return {
    eventName: data?.eventName || '',
    payload: data?.payload && typeof data.payload === 'object' ? data.payload : {}
  }
}

const clearRepeatUpdateTimer = () => {
  if (!repeatUpdateTimer) {
    return
  }
  clearTimeout(repeatUpdateTimer)
  repeatUpdateTimer = null
}

let lastResolveErrorAt = 0
let resolveErrorSilencedCount = 0
let lastNotReadyWarnAt = 0

// 验证承载 subNVue 的 native webview 真实存在
// __uniapp_mask_id of null 通常发生在 webview 未就绪就调用 setStyle/show/hide
const isSubNVueWebviewReady = () => {
  try {
    const plusRuntime = globalThis as typeof globalThis & {
      plus?: { webview?: { getWebviewById?: (id: string) => unknown } }
    }
    const webview = plusRuntime.plus?.webview?.getWebviewById?.(SUB_NVUE_ID)
    return Boolean(webview)
  } catch {
    return false
  }
}

const warnSubNVueNotReady = (label: string) => {
  const now = Date.now()
  if (now - lastNotReadyWarnAt < 2000) {
    return
  }
  lastNotReadyWarnAt = now
  console.info('[ballshow-mobile][call-floating]', 'video-subnvue:not-ready', { label })
}

const resolveSubNVue = () => {
  // 守卫 1：先验证 native webview 已经就绪，否则任何 subNVue API 都会炸 __uniapp_mask_id
  if (!isSubNVueWebviewReady()) {
    warnSubNVueNotReady('resolveSubNVue')
    if (currentSubNVue !== null) {
      currentSubNVue = null
      messageBound = false
      lastViewKey = ''
      lastUpdateContentKey = ''
      lastUpdatePayloadKey = ''
    }
    return null
  }
  const api = uni as unknown as UniWithSubNVue
  let nextSubNVue: SubNVueLike | null = null
  try {
    if (typeof api.getSubNVueById === 'function') {
      nextSubNVue = (api.getSubNVueById(SUB_NVUE_ID) as SubNVueLike | null) || null
    }
  } catch (error) {
    const now = Date.now()
    if (now - lastResolveErrorAt > 2000) {
      console.warn('[ballshow-mobile][call-floating] resolveSubNVue failed', error,
        resolveErrorSilencedCount > 0 ? `(silenced ${resolveErrorSilencedCount} similar errors)` : '')
      lastResolveErrorAt = now
      resolveErrorSilencedCount = 0
    } else {
      resolveErrorSilencedCount += 1
    }
    nextSubNVue = null
  }
  if (nextSubNVue !== currentSubNVue) {
    currentSubNVue = nextSubNVue
    messageBound = false
    lastViewKey = ''
    lastUpdateContentKey = ''
    lastUpdatePayloadKey = ''
  }
  return currentSubNVue
}

const resolveSubViewEvalJS = () => {
  try {
    const plusRuntime = globalThis as typeof globalThis & {
      plus?: { webview?: { getWebviewById?: (id: string) => PlusWebviewLike | null } }
    }
    const webview = plusRuntime.plus?.webview?.getWebviewById?.(SUB_NVUE_ID)
    return typeof webview?.evalJS === 'function' ? webview.evalJS.bind(webview) : null
  } catch {
    return null
  }
}

const resolveCurrentWebview = () => {
  try {
    const plusRuntime = globalThis as typeof globalThis & {
      plus?: {
        webview?: {
          currentWebview?: () => (PlusWebviewLike & { id?: string }) | null
          getWebviewById?: (id: string) => (PlusWebviewLike & { id?: string }) | null
        }
      }
    }
    return plusRuntime.plus?.webview?.currentWebview?.() || null
  } catch {
    return null
  }
}

const ensureSubNVueAttachedToCurrentWebview = (subNVue: SubNVueLike) => {
  const currentWebview = resolveCurrentWebview()
  if (!currentWebview?.append) {
    return
  }
  const webviewId = String((currentWebview as { id?: string }).id || '')
  if (webviewId && webviewId === lastAttachedWebviewId) {
    return
  }
  try {
    currentWebview.append(subNVue)
    lastAttachedWebviewId = webviewId
    console.info('[ballshow-mobile][call-floating]', 'video-subnvue:attached', {
      webviewId
    })
  } catch (error) {
    console.warn('[ballshow-mobile][call-floating] subnvue append failed', error)
  }
}

const dispatchToHandlers = (message: SubNVueMessage) => {
  const { eventName, payload } = normalizeMessage(message)
  const handlers = activeHandlers
  if (!handlers) {
    return
  }
  const dispatchKey = [
    eventName,
    payload.phase || '',
    payload.mode || '',
    payload.streamId || '',
    payload.visible || '',
    payload.screenX || '',
    payload.screenY || '',
    payload.ts || ''
  ].join('|')
  if (dispatchKey === lastDispatchKey) {
    return
  }
  lastDispatchKey = dispatchKey
  if (eventName === STATUS_EVENT) {
    handlers.onStatus?.(payload)
    return
  }
  if (eventName !== TOUCH_EVENT) {
    return
  }
  const phase = String(payload.phase || '')
  if (phase === 'start') {
    handlers.onTouchStart(payload)
    return
  }
  if (phase === 'move') {
    handlers.onTouchMove(payload)
    return
  }
  if (phase === 'end') {
    handlers.onTouchEnd(payload)
  }
}

const emitCommand = (message: SubNVueMessage) => {
  const subNVue = resolveSubNVue()
  let byEvalJs = false
  let byPostMessage = false
  let byUniBus = false

  try {
    const evalJS = resolveSubViewEvalJS()
    if (typeof evalJS === 'function') {
      evalJS(`;(function(message){var g=typeof globalThis!=='undefined'?globalThis:this;var h=g&&g.${GLOBAL_COMMAND_HANDLER};if(typeof h==='function'){h(message)}else{console.log('[CALL-FLOATING-SUB] globalCommand:missing',message&&message.eventName)}})(${stringifyForEval(message)});`)
      byEvalJs = true
    }
  } catch (error) {
    console.warn('[ballshow-mobile][call-floating] subnvue evalJS command failed', error)
  }

  if (subNVue) {
    try {
      subNVue?.postMessage?.(message)
      byPostMessage = typeof subNVue?.postMessage === 'function'
    } catch (error) {
      console.warn('[ballshow-mobile][call-floating] subnvue postMessage command failed', error)
    }
  }

  try {
    uni.$emit(COMMAND_BUS_EVENT, message)
    byUniBus = true
  } catch {}

  console.info('[ballshow-mobile][call-floating]', 'video-subnvue:command', {
    eventName: message.eventName,
    byEvalJs,
    byPostMessage,
    byUniBus
  })
}

export const bindFloatingVideoSubNVueEvents = (handlers: FloatingVideoSubNVueHandlers) => {
  activeHandlers = handlers
  const subNVue = resolveSubNVue()
  if (subNVue && !messageBound && typeof subNVue.onMessage === 'function') {
    try {
      subNVue.onMessage(dispatchToHandlers)
      messageBound = true
    } catch (error) {
      console.warn('[ballshow-mobile][call-floating] subnvue bind message failed', error)
    }
  }
  if (!statusBusBound) {
    statusBusBound = true
    try {
      uni.$on(STATUS_EVENT, dispatchToHandlers)
    } catch {}
  }
  return true
}

export const hideFloatingVideoSubNVue = () => {
  const subNVue = resolveSubNVue()
  lastViewKey = ''
  lastUpdateContentKey = ''
  lastUpdatePayloadKey = ''
  clearRepeatUpdateTimer()
  if (!subNVue || hideCommandSent) {
    return
  }
  hideCommandSent = true
  const message = { eventName: HIDE_EVENT, payload: { seq: ++commandSeq, ts: Date.now() } }
  emitCommand(message)
  try {
    subNVue.hide?.('none', 0)
  } catch (error) {
    console.warn('[ballshow-mobile][call-floating] subnvue hide failed', error)
  }
}

export const showFloatingVideoSubNVue = (
  snapshot: AppRtcSessionSnapshot,
  layout: FloatingVideoLayout,
  statusText: string,
  snapshotSource = ''
) => {
  const subNVue = resolveSubNVue()
  if (!subNVue || typeof subNVue.show !== 'function' || typeof subNVue.setStyle !== 'function') {
    return false
  }
  try {
    ensureSubNVueAttachedToCurrentWebview(subNVue)
  } catch (error) {
    console.warn('[ballshow-mobile][call-floating] subnvue attach failed', error)
    return false
  }

  const showRemote = Boolean(snapshot.remoteStreamId && snapshot.remoteVideoAvailable)
  const showLocal = !showRemote && snapshot.callType === 'video' && !snapshot.localVideoMuted
  const mode = showRemote ? 'remote' : showLocal ? 'local' : 'waiting'
  const streamId = showRemote ? snapshot.remoteStreamId : ''
  const snapshotKey = snapshotSource
    ? `${snapshotSource.length}:${snapshotSource.slice(-24)}`
    : ''
  const viewKey = [
    layout.top,
    layout.left,
    layout.width,
    layout.height,
    mode,
    streamId,
    snapshot.localVideoMuted ? 'muted' : 'camera'
  ].join('|')
  const updateContentKey = [
    layout.width,
    layout.height,
    mode,
    streamId,
    snapshot.localVideoMuted ? 'muted' : 'camera',
    snapshotKey
  ].join('|')
  const updatePayloadKey = [
    layout.top,
    layout.left,
    updateContentKey
  ].join('|')
  const viewWasHidden = hideCommandSent || !lastViewKey
  const shouldShowView = hideCommandSent || viewKey !== lastViewKey
  if (shouldShowView) {
    try {
      lastViewKey = viewKey
      subNVue.setStyle({
        position: 'absolute',
        top: toPx(layout.top),
        left: toPx(layout.left),
        width: toPx(layout.width),
        height: toPx(layout.height),
        background: 'transparent',
        zindex: '5000',
        zIndex: '5000'
      })
      subNVue.show('none', 0)
    } catch (error) {
      lastViewKey = ''
      console.warn('[ballshow-mobile][call-floating] subnvue show failed', error)
      return false
    }
  }
  hideCommandSent = false
  const layoutOnlyChanged = !viewWasHidden &&
    updateContentKey === lastUpdateContentKey &&
    updatePayloadKey !== lastUpdatePayloadKey
  if (layoutOnlyChanged) {
    lastUpdatePayloadKey = updatePayloadKey
    return true
  }
  const shouldDispatchUpdate = viewWasHidden || updateContentKey !== lastUpdateContentKey
  if (!shouldDispatchUpdate) {
    return true
  }

  const now = Date.now()
  const message = {
    eventName: UPDATE_EVENT,
    payload: {
      seq: ++commandSeq,
      mode,
      streamId,
      title: (snapshot.peerName || '视频通话').slice(0, 8),
      statusText,
      snapshotSource,
      width: layout.width,
      height: layout.height,
      canvasType: 1,
      ts: now
    }
  }
  const shouldRepeatUpdate = viewWasHidden || updateContentKey !== lastUpdateContentKey
  lastUpdateContentKey = updateContentKey
  lastUpdatePayloadKey = updatePayloadKey
  clearRepeatUpdateTimer()
  emitCommand(message)
  if (shouldRepeatUpdate) {
    repeatUpdateTimer = setTimeout(() => {
      repeatUpdateTimer = null
      if (!hideCommandSent && lastUpdatePayloadKey === updatePayloadKey) {
        emitCommand(message)
      }
    }, 180)
  }
  return true
}
