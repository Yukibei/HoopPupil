import type { AppRtcSessionSnapshot } from '../appRtcTypes'
import {
  addAppRtcSessionListener,
  getAppRtcSessionSnapshot,
  refreshAppRtcVideoViews
} from '../appRtcCall'
import { openAppCallPage } from '../../../hooks/message/call/navigation'
import {
  addCallMinimizedStateListener,
  setCallMinimizedState,
  syncCallMinimizedState
} from '../../../hooks/message/call/state'
import {
  bindFloatingVideoSubNVueEvents,
  hideFloatingVideoSubNVue,
  showFloatingVideoSubNVue
} from './videoSubNVue'

type TouchEventPayload = {
  screenX?: number
  screenY?: number
}

type NativeViewStyles = Record<string, string>
type NativeViewRect = { top: string; left: string; width: string; height: string }
type NativeViewTag = Record<string, unknown>

type NativeViewInstance = {
  addEventListener: (event: string, listener: (event: TouchEventPayload) => void, capture?: boolean) => void
  draw: (tags: NativeViewTag[]) => void
  hide: () => void
  interceptTouchEvent: (enabled: boolean) => void
  isVisible?: () => boolean
  reset: () => void
  setStyle: (styles: NativeViewStyles) => void
  setTouchEventRect: (rect: NativeViewRect | NativeViewRect[]) => void
  show: () => void
}

type NativeViewCtor = {
  new (id: string, styles?: NativeViewStyles, tags?: NativeViewTag[]): NativeViewInstance
  getViewById?: (id: string) => NativeViewInstance | null
}

type AppPlusRuntime = typeof globalThis & {
  plus?: {
    nativeObj?: { View?: NativeViewCtor }
  }
}

type FloatLayout = {
  height: number
  left: number
  top: number
  width: number
}

type VideoFrameMetrics = {
  contentHeight: number
  contentLeft: number
  contentTop: number
  contentWidth: number
  frameHeight: number
  frameLeft: number
  frameTop: number
  frameWidth: number
}

const FLOAT_ID = 'ballshow-call-floating-window'
const FLOAT_MARGIN = 12
const FLOAT_TOP_MARGIN = 18
const FLOAT_BOTTOM_MARGIN = 20
const VIDEO_FLOAT_HEIGHT_RPX = 384
const VIDEO_FLOAT_TOP_RPX = 112
const VIDEO_FLOAT_WIDTH_RPX = 216
const ACTIVE_STATUSES = new Set<AppRtcSessionSnapshot['callStatus']>(['calling', 'incoming', 'connecting', 'connected'])

let view: NativeViewInstance | null = null
let currentSnapshot: AppRtcSessionSnapshot = getAppRtcSessionSnapshot()
let currentMinimized = syncCallMinimizedState()
let currentLayout: FloatLayout | null = null
let currentLayoutKey = ''
let initialized = false
let dragging = false
let moved = false
let dragOffsetX = 0
let dragOffsetY = 0
let videoSubNVueActive = false
let videoSubNVueRebindKey = ''
let videoSubNVueRebindTimer: ReturnType<typeof setTimeout> | null = null
let videoSubNVueShowRetryTimer: ReturnType<typeof setTimeout> | null = null
let videoSubNVueVisibleKey = ''
let callPageExitSyncTimer: ReturnType<typeof setTimeout> | null = null
let callPageExitSyncAttempts = 0

const getRuntime = () => globalThis as AppPlusRuntime

const resolveViewCtor = () => getRuntime().plus?.nativeObj?.View || null

export const hasGlobalCallFloatingSupport = () => Boolean(resolveViewCtor())

const isActiveSession = (snapshot: AppRtcSessionSnapshot) =>
  Boolean(snapshot.roomId) && ACTIVE_STATUSES.has(snapshot.callStatus)

const formatDuration = (seconds: number) => {
  const total = Math.max(Number(seconds) || 0, 0)
  const minutes = Math.floor(total / 60)
  const remainder = total % 60
  return `${minutes}:${remainder < 10 ? '0' : ''}${remainder}`
}

const resolveStatusText = (snapshot: AppRtcSessionSnapshot) => {
  if (snapshot.callStatus === 'connected') return formatDuration(snapshot.callTimer)
  if (snapshot.callStatus === 'incoming') return snapshot.callType === 'video' ? '视频来电' : '语音来电'
  if (snapshot.callStatus === 'connecting') return '连接中'
  return snapshot.callType === 'video' ? '视频通话' : '语音通话'
}

const resolveFloatingVideoMode = (snapshot: AppRtcSessionSnapshot) => {
  const showRemote = Boolean(snapshot.remoteStreamId && snapshot.remoteVideoAvailable)
  const showLocal = !showRemote && snapshot.callType === 'video' && !snapshot.localVideoMuted
  return {
    mode: showRemote ? 'remote' : showLocal ? 'local' : 'waiting',
    streamId: showRemote ? snapshot.remoteStreamId : ''
  } as const
}

const resolveSystemMetrics = () => {
  const info = uni.getSystemInfoSync()
  const safeArea = info.safeArea || null
  const bottomInset = safeArea ? Math.max(info.screenHeight - safeArea.bottom, 0) : 0
  return {
    screenHeight: info.screenHeight,
    screenWidth: info.screenWidth,
    statusBarHeight: info.statusBarHeight || 0,
    bottomInset
  }
}

const rpxToPx = (value: number) => {
  const { screenWidth } = resolveSystemMetrics()
  return Math.round((value / 750) * screenWidth)
}

const resolveLayoutKey = (snapshot: AppRtcSessionSnapshot) =>
  `${snapshot.callType || 'voice'}:${snapshot.roomId || 'idle'}`

const resolveCardSize = (callType: AppRtcSessionSnapshot['callType']) =>
  callType === 'video'
    ? { width: rpxToPx(VIDEO_FLOAT_WIDTH_RPX), height: rpxToPx(VIDEO_FLOAT_HEIGHT_RPX) }
    : { width: 236, height: 78 }

const resolveVideoFrameMetrics = (layout: FloatLayout): VideoFrameMetrics => {
  const borderWidth = Math.max(rpxToPx(7), 3)
  const shellInset = Math.max(rpxToPx(8), borderWidth + 2)
  const frameWidth = layout.width
  const frameHeight = layout.height
  const contentWidth = Math.max(frameWidth - shellInset * 2, 1)
  const contentHeight = Math.max(frameHeight - shellInset * 2, 1)
  return {
    frameLeft: layout.left,
    frameTop: layout.top,
    frameWidth,
    frameHeight,
    contentLeft: layout.left + shellInset,
    contentTop: layout.top + shellInset,
    contentWidth,
    contentHeight
  }
}

const isCallPageActive = () => {
  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1] as { route?: string } | undefined
  return currentPage?.route === 'pages/message/call-app/index'
}

const clampLayout = (layout: FloatLayout) => {
  const { screenHeight, screenWidth, statusBarHeight, bottomInset } = resolveSystemMetrics()
  const minTop = statusBarHeight + FLOAT_TOP_MARGIN
  const maxTop = Math.max(minTop, screenHeight - bottomInset - layout.height - FLOAT_BOTTOM_MARGIN)
  const maxLeft = Math.max(FLOAT_MARGIN, screenWidth - layout.width - FLOAT_MARGIN)
  return {
    width: layout.width,
    height: layout.height,
    left: Math.min(Math.max(layout.left, FLOAT_MARGIN), maxLeft),
    top: Math.min(Math.max(layout.top, minTop), maxTop)
  }
}

const resolveDefaultLayout = (callType: AppRtcSessionSnapshot['callType']) => {
  const { screenHeight, screenWidth, statusBarHeight, bottomInset } = resolveSystemMetrics()
  const size = resolveCardSize(callType)
  const defaultTop = callType === 'video'
    ? Math.max(statusBarHeight + FLOAT_TOP_MARGIN, rpxToPx(VIDEO_FLOAT_TOP_RPX))
    : screenHeight - bottomInset - size.height - rpxToPx(180)
  return clampLayout({
    width: size.width,
    height: size.height,
    left: screenWidth - size.width - FLOAT_MARGIN,
    top: defaultTop
  })
}

const toPx = (value: number) => `${Math.round(value)}px`

const clearVideoSubNVueRebindTimer = () => {
  if (!videoSubNVueRebindTimer) {
    return
  }
  clearTimeout(videoSubNVueRebindTimer)
  videoSubNVueRebindTimer = null
}

const clearVideoSubNVueShowRetryTimer = () => {
  if (!videoSubNVueShowRetryTimer) {
    return
  }
  clearTimeout(videoSubNVueShowRetryTimer)
  videoSubNVueShowRetryTimer = null
}

const clearCallPageExitSyncTimer = () => {
  if (!callPageExitSyncTimer) {
    return
  }
  clearTimeout(callPageExitSyncTimer)
  callPageExitSyncTimer = null
  callPageExitSyncAttempts = 0
}

const scheduleCallPageExitSync = () => {
  if (callPageExitSyncTimer) {
    return
  }
  const run = () => {
    callPageExitSyncTimer = null
    currentSnapshot = getAppRtcSessionSnapshot()
    currentMinimized = syncCallMinimizedState()
    if (!currentMinimized || !isActiveSession(currentSnapshot)) {
      callPageExitSyncAttempts = 0
      return
    }
    if (isCallPageActive()) {
      callPageExitSyncAttempts += 1
      if (callPageExitSyncAttempts <= 12) {
        callPageExitSyncTimer = setTimeout(run, 160)
      }
      return
    }
    callPageExitSyncAttempts = 0
    console.info('[ballshow-mobile][call-floating]', 'call-page-exit-sync')
    syncFloatingView()
  }
  callPageExitSyncTimer = setTimeout(run, 120)
}

const stopVideoSubNVue = () => {
  if (videoSubNVueActive) {
    console.info('[ballshow-mobile][call-floating]', 'video-subnvue:hide')
  }
  videoSubNVueActive = false
  videoSubNVueRebindKey = ''
  clearVideoSubNVueRebindTimer()
  clearVideoSubNVueShowRetryTimer()
  videoSubNVueVisibleKey = ''
  hideFloatingVideoSubNVue()
}

const scheduleVideoSubNVueShowRetry = (delay = 180) => {
  clearVideoSubNVueShowRetryTimer()
  videoSubNVueShowRetryTimer = setTimeout(() => {
    videoSubNVueShowRetryTimer = null
    if (!currentMinimized || currentSnapshot.callType !== 'video' || !isActiveSession(currentSnapshot) || isCallPageActive()) {
      return
    }
    syncFloatingView()
  }, delay)
}

const scheduleVideoSubNVueRebind = (mode: 'local' | 'remote' | 'waiting', streamId: string) => {
  if (mode === 'waiting') {
    return
  }
  if (mode === 'remote' && !streamId) {
    return
  }
  const rebindKey = [
    currentSnapshot.roomId,
    mode,
    streamId,
    currentSnapshot.localVideoMuted ? 'muted' : 'camera-on'
  ].join('|')
  if (rebindKey === videoSubNVueRebindKey) {
    return
  }
  videoSubNVueRebindKey = rebindKey
  clearVideoSubNVueRebindTimer()
  videoSubNVueRebindTimer = setTimeout(() => {
    videoSubNVueRebindTimer = null
    console.info('[ballshow-mobile][call-floating]', 'video-subnvue-rebind:start', {
      mode,
      streamId
    })
    refreshAppRtcVideoViews({
      rebindLocalPreview: mode === 'local',
      rebindRemotePlayback: mode === 'remote'
    }).catch((error) => {
      console.warn('[ballshow-mobile][call-floating] video subnvue rebind failed', error)
    })
  }, 260)
}

const ensureView = () => {
  const View = resolveViewCtor()
  if (!View) {
    return null
  }
  if (view) {
    return view
  }
  view = View.getViewById?.(FLOAT_ID) || new View(FLOAT_ID, {
    top: '0px',
    left: '0px',
    width: '0px',
    height: '0px'
  })
  view.interceptTouchEvent(true)
  bindTouchEvents(view)
  return view
}

const setViewStyle = (layout: FloatLayout) => {
  const instance = ensureView()
  if (!instance) {
    return
  }
  instance.setStyle({
    top: toPx(layout.top),
    left: toPx(layout.left),
    width: toPx(layout.width),
    height: toPx(layout.height),
    zindex: '4999',
    zIndex: '4999'
  })
  instance.setTouchEventRect({
    top: '0px',
    left: '0px',
    width: toPx(layout.width),
    height: toPx(layout.height)
  })
  currentLayout = layout
}

const buildVoiceTags = (snapshot: AppRtcSessionSnapshot, layout: FloatLayout): NativeViewTag[] => {
  const title = (snapshot.peerName || '通话中').slice(0, 8)
  const subtitle = snapshot.callStatus === 'connected'
    ? `语音通话 ${resolveStatusText(snapshot)}`
    : `${resolveStatusText(snapshot)} · 点按返回`
  return [
    { tag: 'rect', id: 'shadow', position: { top: '6px', left: '8px', width: `${layout.width - 16}px`, height: `${layout.height - 10}px` }, rectStyles: {
      color: 'rgba(62,102,196,0.14)',
      radius: '38px'
    } },
    { tag: 'rect', id: 'card', position: { top: '0px', left: '0px', width: '100%', height: '100%' }, rectStyles: {
      color: 'rgba(247,250,255,0.99)',
      radius: '39px',
      borderColor: 'rgba(255,255,255,0.86)',
      borderWidth: '1px'
    } },
    { tag: 'rect', id: 'dot-shell', position: { top: '20px', left: '16px', width: '16px', height: '16px' }, rectStyles: {
      color: 'rgba(34,197,94,0.14)',
      radius: '999px'
    } },
    { tag: 'rect', id: 'dot', position: { top: '24px', left: '20px', width: '8px', height: '8px' }, rectStyles: {
      color: '#22c55e',
      radius: '999px'
    } },
    { tag: 'font', id: 'title', text: title, position: { top: '12px', left: '42px', width: `${layout.width - 58}px`, height: '18px' }, textStyles: {
      size: '14px', color: '#16305f', weight: 'bold'
    } },
    { tag: 'font', id: 'status', text: subtitle, position: { top: '40px', left: '16px', width: `${layout.width - 32}px`, height: '15px' }, textStyles: {
      size: '12px', color: 'rgba(22,48,95,0.72)'
    } }
  ]
}

const buildVideoFrameTags = (metrics: VideoFrameMetrics): NativeViewTag[] => {
  const borderWidth = Math.max(rpxToPx(7), 3)
  const radius = Math.max(rpxToPx(14), 8)
  const shadowInset = Math.max(Math.round(borderWidth / 2), 1)
  return [
    {
      tag: 'rect',
      id: 'video-shadow',
      position: {
        top: `${shadowInset}px`,
        left: `${shadowInset}px`,
        width: `${Math.max(metrics.frameWidth - shadowInset * 2, 1)}px`,
        height: `${Math.max(metrics.frameHeight - shadowInset * 2, 1)}px`
      },
      rectStyles: {
        color: 'rgba(12,18,32,0.06)',
        radius: `${radius + 1}px`
      }
    },
    {
      tag: 'rect',
      id: 'video-frame',
      position: {
        top: '0px',
        left: '0px',
        width: `${Math.max(metrics.frameWidth - borderWidth * 2, 1)}px`,
        height: `${Math.max(metrics.frameHeight - borderWidth * 2, 1)}px`
      },
      rectStyles: {
        color: 'rgba(0,0,0,0)',
        radius: `${radius}px`,
        borderColor: 'rgba(255,255,255,0.98)',
        borderWidth: `${borderWidth}px`
      }
    },
    {
      tag: 'rect',
      id: 'video-frame-return-bg',
      position: {
        top: `${Math.max(metrics.frameHeight - rpxToPx(54), rpxToPx(18))}px`,
        left: `${Math.max(borderWidth + rpxToPx(8), 8)}px`,
        width: `${Math.max(metrics.frameWidth - (borderWidth + rpxToPx(8)) * 2, 1)}px`,
        height: `${Math.max(rpxToPx(34), 18)}px`
      },
      rectStyles: {
        color: 'rgba(10,16,30,0.58)',
        radius: '999px'
      }
    },
    {
      tag: 'font',
      id: 'video-frame-return-text',
      text: '点按返回',
      position: {
        top: `${Math.max(metrics.frameHeight - rpxToPx(47), rpxToPx(24))}px`,
        left: `${Math.max(borderWidth + rpxToPx(12), 10)}px`,
        width: `${Math.max(metrics.frameWidth - (borderWidth + rpxToPx(12)) * 2, 1)}px`,
        height: `${Math.max(rpxToPx(24), 14)}px`
      },
      textStyles: {
        size: '11px',
        color: '#ffffff',
        align: 'center'
      }
    }
  ]
}

const buildVideoFallbackTags = (
  snapshot: AppRtcSessionSnapshot,
  metrics: VideoFrameMetrics,
  statusText: string
): NativeViewTag[] => {
  const radius = Math.max(rpxToPx(16), 9)
  const title = (snapshot.peerName || '视频通话').slice(0, 8)
  return [
    {
      tag: 'rect',
      id: 'video-fallback-shadow',
      position: { top: '4px', left: '5px', width: `${Math.max(metrics.frameWidth - 10, 1)}px`, height: `${Math.max(metrics.frameHeight - 8, 1)}px` },
      rectStyles: {
        color: 'rgba(24,39,78,0.18)',
        radius: `${radius + 2}px`
      }
    },
    {
      tag: 'rect',
      id: 'video-fallback-card',
      position: { top: '0px', left: '0px', width: '100%', height: '100%' },
      rectStyles: {
        color: 'rgba(20,31,58,0.96)',
        radius: `${radius}px`,
        borderColor: 'rgba(255,255,255,0.92)',
        borderWidth: `${Math.max(rpxToPx(5), 2)}px`
      }
    },
    {
      tag: 'rect',
      id: 'video-fallback-dot',
      position: { top: '14px', left: '14px', width: '8px', height: '8px' },
      rectStyles: {
        color: '#22c55e',
        radius: '999px'
      }
    },
    {
      tag: 'font',
      id: 'video-fallback-title',
      text: title,
      position: { top: '28px', left: '12px', width: `${Math.max(metrics.frameWidth - 24, 1)}px`, height: '18px' },
      textStyles: {
        size: '13px',
        color: '#ffffff',
        weight: 'bold'
      }
    },
    {
      tag: 'font',
      id: 'video-fallback-status',
      text: statusText || '视频通话',
      position: { top: '52px', left: '12px', width: `${Math.max(metrics.frameWidth - 24, 1)}px`, height: '15px' },
      textStyles: {
        size: '11px',
        color: 'rgba(255,255,255,0.72)'
      }
    },
    {
      tag: 'font',
      id: 'video-fallback-action',
      text: '点按返回',
      position: { top: `${Math.max(metrics.frameHeight - 32, 76)}px`, left: '12px', width: `${Math.max(metrics.frameWidth - 24, 1)}px`, height: '15px' },
      textStyles: {
        size: '11px',
        color: 'rgba(255,255,255,0.66)'
      }
    }
  ]
}

const buildVideoFallbackStatusTag = (
  metrics: VideoFrameMetrics,
  statusText: string
): NativeViewTag => ({
  tag: 'font',
  id: 'video-fallback-status',
  text: statusText || '视频通话',
  position: { top: '52px', left: '12px', width: `${Math.max(metrics.frameWidth - 24, 1)}px`, height: '15px' },
  textStyles: {
    size: '11px',
    color: 'rgba(255,255,255,0.72)'
  }
})

const redrawView = (snapshot: AppRtcSessionSnapshot) => {
  if (snapshot.callType === 'video') {
    return
  }
  const instance = ensureView()
  if (!instance) {
    return
  }
  const layout = currentLayout || resolveDefaultLayout(snapshot.callType)
  setViewStyle(clampLayout(layout))
  instance.reset()
  instance.draw(buildVoiceTags(snapshot, layout))
}

const showFloatingView = () => {
  const instance = ensureView()
  if (!instance) {
    return
  }
  redrawView(currentSnapshot)
  instance.show()
}

const showVideoFrameView = (metrics: VideoFrameMetrics) => {
  const instance = ensureView()
  if (!instance) {
    return
  }
  instance.setStyle({
    top: toPx(metrics.frameTop),
    left: toPx(metrics.frameLeft),
    width: toPx(metrics.frameWidth),
    height: toPx(metrics.frameHeight),
    background: 'rgba(0,0,0,0)',
    zindex: '5001',
    zIndex: '5001'
  })
  instance.setTouchEventRect({
    top: '0px',
    left: '0px',
    width: toPx(metrics.frameWidth),
    height: toPx(metrics.frameHeight)
  })
  instance.reset()
  instance.draw(buildVideoFrameTags(metrics))
  instance.show()
}

let videoSubNVueFailureCount = 0
let videoSubNVueDisabled = false
let lastFallbackLayoutKey = ''
let lastFallbackDrawKey = ''
const VIDEO_SUBNVUE_FAILURE_THRESHOLD = 3

const recordVideoSubNVueFailure = () => {
  videoSubNVueFailureCount += 1
  if (!videoSubNVueDisabled && videoSubNVueFailureCount >= VIDEO_SUBNVUE_FAILURE_THRESHOLD) {
    videoSubNVueDisabled = true
    console.warn('[ballshow-mobile][call-floating]', 'video-subnvue:circuit-broken', {
      failures: videoSubNVueFailureCount
    })
  }
}

const resetVideoSubNVueFailure = () => {
  videoSubNVueFailureCount = 0
  videoSubNVueDisabled = false
}

const showVideoFallbackView = (metrics: VideoFrameMetrics, statusText: string) => {
  const instance = ensureView()
  if (!instance) {
    return
  }
  // 静态状态文字（不含 callTimer）：通话稳定后永不重绘，彻底消除闪烁
  const stableStatusText = currentSnapshot.callStatus === 'connected'
    ? '通话中'
    : currentSnapshot.callStatus === 'incoming'
      ? (currentSnapshot.callType === 'video' ? '视频来电' : '语音来电')
      : currentSnapshot.callStatus === 'connecting'
        ? '连接中'
        : (currentSnapshot.callType === 'video' ? '视频通话' : '语音通话')
  const layoutKey = [
    metrics.frameTop,
    metrics.frameLeft,
    metrics.frameWidth,
    metrics.frameHeight,
    currentSnapshot.callStatus,
    currentSnapshot.callType || 'voice',
    currentSnapshot.peerName || '',
    currentSnapshot.localVideoMuted ? 'muted' : 'camera',
    currentSnapshot.remoteVideoAvailable ? 'remote' : 'wait'
  ].join('|')
  // 状态稳定后 layoutKey 永不变 → 直接 return，零 draw 调用，零闪烁
  if (layoutKey === lastFallbackLayoutKey) {
    return
  }
  lastFallbackLayoutKey = layoutKey
  lastFallbackDrawKey = layoutKey
  instance.setStyle({
    top: toPx(metrics.frameTop),
    left: toPx(metrics.frameLeft),
    width: toPx(metrics.frameWidth),
    height: toPx(metrics.frameHeight),
    background: 'rgba(0,0,0,0)',
    zindex: '5001',
    zIndex: '5001'
  })
  instance.setTouchEventRect({
    top: '0px',
    left: '0px',
    width: toPx(metrics.frameWidth),
    height: toPx(metrics.frameHeight)
  })
  instance.reset()
  instance.draw(buildVideoFallbackTags(currentSnapshot, metrics, stableStatusText))
  instance.show()
}

const hideFloatingView = () => {
  if (!view) {
    return
  }
  view.hide()
  view.setStyle({
    top: '0px',
    left: '0px',
    width: '0px',
    height: '0px',
    zindex: '0',
    zIndex: '0'
  })
  view.setTouchEventRect({
    top: '0px',
    left: '0px',
    width: '0px',
    height: '0px'
  })
  lastFallbackLayoutKey = ''
  lastFallbackDrawKey = ''
}

const snapToEdge = () => {
  if (!currentLayout) {
    return
  }
  const { screenWidth } = resolveSystemMetrics()
  const snappedLeft = currentLayout.left + currentLayout.width / 2 < screenWidth / 2
    ? FLOAT_MARGIN
    : screenWidth - currentLayout.width - FLOAT_MARGIN
  const nextLayout = clampLayout({ ...currentLayout, left: snappedLeft })
  currentLayout = nextLayout
  if (videoSubNVueActive && currentSnapshot.callType === 'video') {
    const metrics = resolveVideoFrameMetrics(nextLayout)
    showFloatingVideoSubNVue(currentSnapshot, {
      left: metrics.contentLeft,
      top: metrics.contentTop,
      width: metrics.contentWidth,
      height: metrics.contentHeight
    }, resolveStatusText(currentSnapshot))
    showVideoFrameView(metrics)
    return
  }
  setViewStyle(nextLayout)
  redrawView(currentSnapshot)
}

const restoreCallPage = () => {
  setCallMinimizedState(false)
  openAppCallPage({
    callId: currentSnapshot.roomId,
    roomId: currentSnapshot.roomId,
    type: currentSnapshot.callType || 'voice',
    peerId: String(currentSnapshot.targetUserId || ''),
    peerName: currentSnapshot.peerName || '',
    peerAvatar: currentSnapshot.peerAvatar || '',
    direction: currentSnapshot.callStatus === 'incoming' ? 'incoming' : 'outgoing'
  })
}

const handleFloatingTouchStart = (event: TouchEventPayload) => {
  if (!currentLayout) {
    return
  }
  dragging = true
  moved = false
  dragOffsetX = Number(event.screenX || 0) - currentLayout.left
  dragOffsetY = Number(event.screenY || 0) - currentLayout.top
}

const handleFloatingTouchMove = (event: TouchEventPayload) => {
  if (!dragging || !currentLayout) {
    return
  }
  const nextLayout = clampLayout({
    ...currentLayout,
    left: Number(event.screenX || 0) - dragOffsetX,
    top: Number(event.screenY || 0) - dragOffsetY
  })
  moved = moved || Math.abs(nextLayout.left - currentLayout.left) > 2 || Math.abs(nextLayout.top - currentLayout.top) > 2
  currentLayout = nextLayout
  if (videoSubNVueActive && currentSnapshot.callType === 'video') {
    const metrics = resolveVideoFrameMetrics(nextLayout)
    showFloatingVideoSubNVue(currentSnapshot, {
      left: metrics.contentLeft,
      top: metrics.contentTop,
      width: metrics.contentWidth,
      height: metrics.contentHeight
    }, resolveStatusText(currentSnapshot))
    showVideoFrameView(metrics)
    return
  }
  setViewStyle(nextLayout)
}

const handleFloatingTouchEnd = () => {
  if (!dragging) {
    return
  }
  dragging = false
  if (moved) {
    snapToEdge()
    return
  }
  restoreCallPage()
}

const bindTouchEvents = (instance: NativeViewInstance) => {
  instance.addEventListener('touchstart', (event) => {
    handleFloatingTouchStart(event)
  }, false)
  instance.addEventListener('touchmove', (event) => {
    handleFloatingTouchMove(event)
  }, false)
  instance.addEventListener('touchend', () => {
    handleFloatingTouchEnd()
  }, false)
}

let lastSyncStep = ''

const trackStep = (label: string) => {
  lastSyncStep = label
}

const describeError = (error: unknown) => {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack ? String(error.stack).slice(0, 600) : ''
    }
  }
  if (error && typeof error === 'object') {
    const errObj = error as Record<string, unknown>
    let propsDump = ''
    try {
      const keys = Object.getOwnPropertyNames(errObj)
      const snapshot: Record<string, unknown> = {}
      keys.forEach((key) => {
        try {
          const value = errObj[key]
          if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) {
            snapshot[key] = value
          }
        } catch {
          // ignore
        }
      })
      propsDump = JSON.stringify(snapshot).slice(0, 400)
    } catch {
      propsDump = '<unserializable>'
    }
    return {
      type: typeof error,
      message: String((errObj && (errObj.message || errObj.errMsg)) || ''),
      code: String((errObj && (errObj.code || errObj.errCode)) || ''),
      str: String(error).slice(0, 200),
      props: propsDump
    }
  }
  return { type: typeof error, value: String(error) }
}

const safeRun = <T>(label: string, fn: () => T, fallback: T): T => {
  try {
    return fn()
  } catch (error) {
    console.warn('[ballshow-mobile][call-floating]', `safe-run-failed:${label}`, describeError(error))
    if (label === 'bind-video-subnvue-events' || label === 'show-video-subnvue' || label === 'stop-video-subnvue') {
      recordVideoSubNVueFailure()
    }
    return fallback
  }
}

const syncFloatingView = () => {
  trackStep('enter')
  const supports = safeRun('hasSupport', () => hasGlobalCallFloatingSupport(), false)
  if (!supports) {
    trackStep('no-support:stopVideoSubNVue')
    safeRun('clear-exit-timer', () => clearCallPageExitSyncTimer(), undefined)
    safeRun('stop-video-subnvue', () => stopVideoSubNVue(), undefined)
    return
  }
  trackStep('check-active')
  const active = safeRun('isActiveSession', () => isActiveSession(currentSnapshot), false)
  if (!currentMinimized || !active) {
    trackStep('inactive:hide')
    safeRun('clear-exit-timer', () => clearCallPageExitSyncTimer(), undefined)
    safeRun('stop-video-subnvue', () => stopVideoSubNVue(), undefined)
    safeRun('hide-floating-view', () => hideFloatingView(), undefined)
    if (!active) {
      // 通话彻底结束（非"暂时不 minimized"），下次新通话重置熔断
      resetVideoSubNVueFailure()
    }
    return
  }
  trackStep('check-call-page')
  const onCallPage = safeRun('isCallPageActive', () => isCallPageActive(), false)
  if (onCallPage) {
    trackStep('on-call-page:hide')
    safeRun('schedule-exit-sync', () => scheduleCallPageExitSync(), undefined)
    safeRun('stop-video-subnvue', () => stopVideoSubNVue(), undefined)
    safeRun('hide-floating-view', () => hideFloatingView(), undefined)
    return
  }
  trackStep('compute-layout')
  safeRun('clear-exit-timer', () => clearCallPageExitSyncTimer(), undefined)
  const nextLayoutKey = resolveLayoutKey(currentSnapshot)
  const size = resolveCardSize(currentSnapshot.callType)
  const shouldResetLayout = !currentLayout || currentLayoutKey !== nextLayoutKey
  const nextLayout = shouldResetLayout
    ? resolveDefaultLayout(currentSnapshot.callType)
    : clampLayout({ ...currentLayout!, width: size.width, height: size.height })
  if (shouldResetLayout) {
    videoSubNVueRebindKey = ''
    videoSubNVueVisibleKey = ''
  }
  currentLayoutKey = nextLayoutKey
  currentLayout = nextLayout

  if (currentSnapshot.callType === 'video') {
    trackStep('video:metrics')
    const metrics = resolveVideoFrameMetrics(nextLayout)
    const statusText = resolveStatusText(currentSnapshot)

    // 熔断分支：subNVue 累计失败超阈值后，直接走静态 fallback（避免每秒闪烁）
    if (videoSubNVueDisabled) {
      trackStep('video:disabled-fallback')
      videoSubNVueActive = false
      safeRun('show-video-fallback-view', () => showVideoFallbackView(metrics, statusText), undefined)
      return
    }

    trackStep('video:bindEvents')
    safeRun('bind-video-subnvue-events', () => bindFloatingVideoSubNVueEvents({
      onStatus: (payload) => {
        const phase = String(payload.phase || '')
        if (phase !== 'visible') {
          return
        }
        const visibleKey = [
          currentSnapshot.roomId,
          payload.mode,
          payload.streamId,
          metrics.contentLeft,
          metrics.contentTop,
          metrics.contentWidth,
          metrics.contentHeight
        ].join('|')
        if (visibleKey === videoSubNVueVisibleKey) {
          return
        }
        videoSubNVueVisibleKey = visibleKey
        console.info('[ballshow-mobile][call-floating]', 'video-subnvue:visible', {
          mode: payload.mode,
          streamId: payload.streamId
        })
        scheduleVideoSubNVueRebind(
          payload.mode === 'local' || payload.mode === 'remote' ? payload.mode : 'waiting',
          String(payload.streamId || '')
        )
      },
      onTouchEnd: () => handleFloatingTouchEnd(),
      onTouchMove: (payload) => handleFloatingTouchMove(payload),
      onTouchStart: (payload) => handleFloatingTouchStart(payload)
    }), false)
    const videoMode = resolveFloatingVideoMode(currentSnapshot)
    trackStep('video:show')
    const subNVueShown = safeRun('show-video-subnvue', () => showFloatingVideoSubNVue(currentSnapshot, {
      left: metrics.contentLeft,
      top: metrics.contentTop,
      width: metrics.contentWidth,
      height: metrics.contentHeight
    }, statusText), false)
    if (subNVueShown) {
      resetVideoSubNVueFailure()
      if (!videoSubNVueActive) {
        console.info('[ballshow-mobile][call-floating]', 'video-subnvue:show', {
          remoteStreamId: currentSnapshot.remoteStreamId,
          remoteVideoAvailable: currentSnapshot.remoteVideoAvailable,
          localVideoMuted: currentSnapshot.localVideoMuted
        })
      }
      videoSubNVueActive = true
      trackStep('video:frameView')
      safeRun('show-video-frame-view', () => showVideoFrameView(metrics), undefined)
      safeRun('schedule-rebind', () => scheduleVideoSubNVueRebind(videoMode.mode, videoMode.streamId), undefined)
      return
    }
    trackStep('video:fallback')
    // subNVue 软失败也算一次失败，累计触发熔断
    recordVideoSubNVueFailure()
    safeRun('stop-video-subnvue', () => stopVideoSubNVue(), undefined)
    safeRun('show-video-fallback-view', () => showVideoFallbackView(metrics, statusText), undefined)
    // 熔断后不再 retry，避免 260ms 闪烁循环
    if (!videoSubNVueDisabled) {
      safeRun('schedule-show-retry', () => scheduleVideoSubNVueShowRetry(260), undefined)
    }
    return
  }

  trackStep('voice:render')
  safeRun('stop-video-subnvue', () => stopVideoSubNVue(), undefined)
  safeRun('set-view-style', () => setViewStyle(nextLayout), undefined)
  safeRun('show-floating-view', () => showFloatingView(), undefined)
  trackStep('done')
}

const syncFloatingViewSafely = (stage: string) => {
  lastSyncStep = 'pre-snapshot'
  try {
    currentSnapshot = getAppRtcSessionSnapshot()
    lastSyncStep = 'pre-minimized'
    currentMinimized = syncCallMinimizedState()
    lastSyncStep = 'pre-syncFloatingView'
    syncFloatingView()
  } catch (error) {
    console.warn('[ballshow-mobile][call-floating] sync failed', {
      stage,
      lastStep: lastSyncStep,
      ...describeError(error)
    })
  }
}

const startListeners = () => {
  addAppRtcSessionListener((snapshot) => {
    currentSnapshot = snapshot
    syncFloatingViewSafely('session')
  })
  addCallMinimizedStateListener((value) => {
    currentMinimized = Boolean(value)
    syncFloatingViewSafely('minimized')
  })
  currentSnapshot = getAppRtcSessionSnapshot()
  currentMinimized = syncCallMinimizedState()
  syncFloatingViewSafely('start')
}

export const initGlobalCallFloatingWindow = () => {
  if (initialized) {
    syncFloatingViewSafely('initialized')
    return
  }
  const start = () => {
    if (initialized || !hasGlobalCallFloatingSupport()) {
      return
    }
    initialized = true
    startListeners()
  }
  if (hasGlobalCallFloatingSupport()) {
    start()
    return
  }
  if (typeof document !== 'undefined' && document?.addEventListener) {
    document.addEventListener('plusready', start, { once: true })
  }
}
