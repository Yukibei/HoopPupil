import TrtcCloud, { type TrtcCloudInstance } from '../../TrtcCloud/lib/index'
import { TRTCAppScene, TRTCVideoStreamType } from '../../TrtcCloud/lib/TrtcDefines'

export interface AppTrtcTokenPayload {
  roomId?: string
  callType?: 'voice' | 'video'
  targetUserId?: number | string
}

export interface AppTrtcTokenResult {
  sdkAppId: number
  userId: string
  userSig: string
  roomId: string
  callType?: string
  targetUserId?: number | string
  expireAt: number
}

export type AppTrtcCallType = 'voice' | 'video'

export interface AppTrtcBindTargets {
  localPreviewViewId?: string | null
  remoteViewId?: string | null
}

export type AppTrtcEventType =
  | 'room-entered'
  | 'room-exited'
  | 'remote-user-entered'
  | 'remote-user-left'
  | 'remote-audio-available'
  | 'remote-video-available'
  | 'error'

export interface AppTrtcEvent {
  type: AppTrtcEventType
  userId?: string
  available?: boolean
  code?: number
  message?: string
  raw?: unknown
}

declare const uni: {
  requireNativePlugin?: (pluginName: string) => unknown
}

const APP_TRTC_PLUGIN_NAME = 'TRTCCloudUniPlugin-TRTCCloudImpl'
const TRTC_EVENT_NAMES = [
  'onEnterRoom',
  'onExitRoom',
  'onRemoteUserEnterRoom',
  'onRemoteUserLeaveRoom',
  'onUserAudioAvailable',
  'onUserVideoAvailable',
  'onError'
] as const

const appTrtcListeners = new Set<(event: AppTrtcEvent) => void>()
let trtcCloud: TrtcCloudInstance | null = null
let currentCallType: AppTrtcCallType = 'voice'
let localPreviewViewId = ''
let remoteViewId = ''
let activeRemoteUserId = ''

const emitAppTrtcEvent = (event: AppTrtcEvent) => {
  appTrtcListeners.forEach((listener) => {
    try {
      listener(event)
    } catch (error) {
      console.error('[ballshow-mobile][trtc] listener error', error)
    }
  })
}

const resolveString = (value: unknown) => {
  if (typeof value === 'string') {
    return value.trim()
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }
  return ''
}

const resolveRemoteUserId = (payload: unknown) => {
  if (typeof payload === 'string') {
    return payload
  }
  if (!payload || typeof payload !== 'object') {
    return ''
  }
  const record = payload as Record<string, unknown>
  return resolveString(record.userId ?? record.uid ?? record.userID)
}

const resolveRemoteAvailable = (payload: unknown) => {
  if (!payload || typeof payload !== 'object') {
    return undefined
  }
  const record = payload as Record<string, unknown>
  const value = record.available
  return typeof value === 'boolean' ? value : undefined
}

const resolveErrorCode = (payload: unknown) => {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>
    const value = record.code ?? record.errCode ?? record.errorCode
    return typeof value === 'number' ? value : undefined
  }
  return undefined
}

const resolveErrorMessage = (payload: unknown) => {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>
    return resolveString(record.message ?? record.errMsg ?? record.reason)
  }
  return ''
}

const stopRemoteViewIfNeeded = async (userId = activeRemoteUserId) => {
  if (!trtcCloud || !userId) {
    return
  }
  try {
    trtcCloud.stopRemoteView(userId, TRTCVideoStreamType.TRTCVideoStreamTypeBig)
  } catch (error) {
    console.warn('[ballshow-mobile][trtc] stopRemoteView failed', error)
  }
}

const startRemoteViewIfNeeded = async (userId = activeRemoteUserId) => {
  if (!trtcCloud || currentCallType !== 'video' || !userId || !remoteViewId) {
    return
  }
  try {
    trtcCloud.startRemoteView(userId, TRTCVideoStreamType.TRTCVideoStreamTypeBig, remoteViewId)
  } catch (error) {
    console.warn('[ballshow-mobile][trtc] startRemoteView failed', error)
  }
}

const applyTargets = async (callType: AppTrtcCallType, targets: AppTrtcBindTargets = {}) => {
  currentCallType = callType
  localPreviewViewId = resolveString(targets.localPreviewViewId)
  remoteViewId = resolveString(targets.remoteViewId)

  if (!trtcCloud) {
    return
  }

  if (currentCallType === 'video' && localPreviewViewId) {
    trtcCloud.startLocalPreview(true, localPreviewViewId)
  }

  await startRemoteViewIfNeeded()
}

const teardownTrtcCloud = async () => {
  if (!trtcCloud) {
    return
  }
  try {
    await stopRemoteViewIfNeeded()
    trtcCloud.stopLocalPreview()
    trtcCloud.stopLocalAudio()
    trtcCloud.exitRoom()
    TRTC_EVENT_NAMES.forEach((eventName) => {
      trtcCloud?.off(eventName)
    })
    TrtcCloud.destroyInstance()
  } catch (error) {
    console.warn('[ballshow-mobile][trtc] destroy instance failed', error)
  } finally {
    trtcCloud = null
    activeRemoteUserId = ''
    localPreviewViewId = ''
    remoteViewId = ''
    currentCallType = 'voice'
  }
}

const bindNativeEvents = (instance: TrtcCloudInstance) => {
  instance.on('onEnterRoom', (result: unknown) => {
    const code = typeof result === 'number' ? result : undefined
    emitAppTrtcEvent({
      type: code !== undefined && code < 0 ? 'error' : 'room-entered',
      code,
      message: code !== undefined && code < 0 ? `TRTC 进房失败（${code}）` : '',
      raw: result
    })
  })
  instance.on('onExitRoom', (result: unknown) => {
    emitAppTrtcEvent({ type: 'room-exited', code: typeof result === 'number' ? result : undefined, raw: result })
  })
  instance.on('onRemoteUserEnterRoom', async (payload: unknown) => {
    activeRemoteUserId = resolveRemoteUserId(payload)
    await startRemoteViewIfNeeded(activeRemoteUserId)
    emitAppTrtcEvent({ type: 'remote-user-entered', userId: activeRemoteUserId, raw: payload })
  })
  instance.on('onRemoteUserLeaveRoom', async (payload: unknown) => {
    const userId = resolveRemoteUserId(payload)
    await stopRemoteViewIfNeeded(userId)
    if (userId === activeRemoteUserId) {
      activeRemoteUserId = ''
    }
    emitAppTrtcEvent({ type: 'remote-user-left', userId, raw: payload })
  })
  instance.on('onUserAudioAvailable', (payload: unknown) => {
    emitAppTrtcEvent({
      type: 'remote-audio-available',
      userId: resolveRemoteUserId(payload),
      available: resolveRemoteAvailable(payload),
      raw: payload
    })
  })
  instance.on('onUserVideoAvailable', async (payload: unknown) => {
    const userId = resolveRemoteUserId(payload)
    const available = resolveRemoteAvailable(payload)
    if (userId) {
      activeRemoteUserId = userId
    }
    if (available === false) {
      await stopRemoteViewIfNeeded(userId)
    } else {
      await startRemoteViewIfNeeded(userId)
    }
    emitAppTrtcEvent({ type: 'remote-video-available', userId, available, raw: payload })
  })
  instance.on('onError', (payload: unknown) => {
    emitAppTrtcEvent({
      type: 'error',
      code: resolveErrorCode(payload),
      message: resolveErrorMessage(payload) || 'TRTC 调用失败',
      raw: payload
    })
  })
}

const ensureTrtcCloud = () => {
  if (trtcCloud) {
    return trtcCloud
  }
  trtcCloud = TrtcCloud.createInstance()
  bindNativeEvents(trtcCloud)
  return trtcCloud
}

const buildRoomParams = (token: AppTrtcTokenResult) => {
  const trimmedRoomId = token.roomId.trim()
  const numericRoomId = Number(trimmedRoomId)
  if (Number.isSafeInteger(numericRoomId) && numericRoomId > 0) {
    return {
      sdkAppId: token.sdkAppId,
      userId: token.userId,
      userSig: token.userSig,
      roomId: numericRoomId
    }
  }
  return {
    sdkAppId: token.sdkAppId,
    userId: token.userId,
    userSig: token.userSig,
    roomId: 0,
    strRoomId: trimmedRoomId
  }
}

export const resolveAppTrtcRuntime = () => {
  try {
    return uni?.requireNativePlugin?.(APP_TRTC_PLUGIN_NAME) || null
  } catch {
    return null
  }
}

export const hasNativeTrtcRuntime = () => Boolean(resolveAppTrtcRuntime())

export const addAppTrtcEventListener = (listener: (event: AppTrtcEvent) => void) => {
  appTrtcListeners.add(listener)
  return () => {
    appTrtcListeners.delete(listener)
  }
}

export const initAppTrtcEngine = async (_token: AppTrtcTokenResult) => {
  if (!hasNativeTrtcRuntime()) {
    throw new Error('TRTC 原生运行时未就绪')
  }
  ensureTrtcCloud()
}

export const enterAppTrtcRoom = async (
  token: AppTrtcTokenResult,
  callType: AppTrtcCallType,
  targets: AppTrtcBindTargets = {}
) => {
  const instance = ensureTrtcCloud()
  await applyTargets(callType, targets)
  instance.enterRoom(buildRoomParams(token), callType === 'video' ? TRTCAppScene.TRTCAppSceneVideoCall : TRTCAppScene.TRTCAppSceneAudioCall)
  instance.startLocalAudio()
}

export const bindAppTrtcTargets = async (
  callType: AppTrtcCallType,
  targets: AppTrtcBindTargets = {}
) => {
  if (!trtcCloud) {
    return
  }
  await applyTargets(callType, targets)
}

export const exitAppTrtcRoom = async () => {
  await teardownTrtcCloud()
}

export const setAppTrtcLocalAudioMuted = async (muted: boolean) => {
  const instance = ensureTrtcCloud()
  instance.muteLocalAudio(muted)
}

export const setAppTrtcLocalVideoMuted = async (muted: boolean) => {
  const instance = ensureTrtcCloud()
  if (muted) {
    instance.muteLocalVideo(TRTCVideoStreamType.TRTCVideoStreamTypeBig, true)
    instance.stopLocalPreview()
    return
  }
  instance.muteLocalVideo(TRTCVideoStreamType.TRTCVideoStreamTypeBig, false)
  if (currentCallType === 'video' && localPreviewViewId) {
    instance.startLocalPreview(true, localPreviewViewId)
  }
}
