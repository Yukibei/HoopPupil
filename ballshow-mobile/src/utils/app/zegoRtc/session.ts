import { createRtcRoomToken } from '../../../api/community/rtc'
import type {
  AppRtcAudioRoute,
  AppRtcBindTargets,
  AppRtcCallType,
  AppRtcSelectableAudioOutput,
  AppRtcTokenResult
} from '../appRtcTypes'
import { getSelectableAudioOutputs, setNativeAudioOutputRoute } from '../audioRoute'
import {
  emitAppRtcEvent,
  getAppRtcSessionSnapshot,
  getAppRtcUnavailableReason,
  patchAppRtcSessionSnapshot,
  resetAppRtcSessionSnapshot
} from './state'
import { getZegoScenario, loadZegoEngineModule, resolveZegoNativeRuntime } from './sdk'
import type { ZegoEngineLike, ZegoStreamLike } from './types'
import {
  ZEGO_AUDIO_ROUTE_AIRPLAY,
  ZEGO_AUDIO_ROUTE_BLUETOOTH,
  ZEGO_AUDIO_ROUTE_EXTERNAL_USB,
  ZEGO_AUDIO_ROUTE_HEADPHONE,
  ZEGO_AUDIO_ROUTE_RECEIVER,
  ZEGO_AUDIO_ROUTE_SPEAKER,
  ZEGO_PLAYER_STATE_NO_PLAY,
  ZEGO_PLAYER_STATE_PLAYING,
  ZEGO_PUBLISHER_STATE_NO_PUBLISH,
  ZEGO_PUBLISHER_STATE_PUBLISHING,
  ZEGO_ROOM_REASON_KICK_OUT,
  ZEGO_ROOM_REASON_LOGINED,
  ZEGO_ROOM_REASON_LOGIN_FAILED,
  ZEGO_ROOM_REASON_LOGINING,
  ZEGO_ROOM_REASON_LOGOUT,
  ZEGO_ROOM_REASON_RECONNECTED,
  ZEGO_ROOM_REASON_RECONNECT_FAILED,
  ZEGO_ROOM_REASON_RECONNECTING,
  ZEGO_ROOM_STATE_CONNECTED,
  ZEGO_ROOM_STATE_CONNECTING,
  ZEGO_ROOM_STATE_DISCONNECTED,
  ZEGO_UPDATE_TYPE_ADD,
  ZEGO_UPDATE_TYPE_DELETE
} from './types'

let engine: ZegoEngineLike | null = null
let engineProfileKey = ''
let currentToken: AppRtcTokenResult | null = null
let publishStreamId = ''
let remoteStreamId = ''
let remotePlaybackStarted = false
let previewStarted = false
let publishingStarted = false
let exitPromise: Promise<void> | null = null
let videoViewRefreshTimer: ReturnType<typeof setTimeout> | null = null
let lastFloatingSnapshotLogKey = ''

interface RefreshVideoViewOptions {
  rebindLocalPreview?: boolean
  rebindRemotePlayback?: boolean
}

const DEFAULT_SPEAKER_BY_CALL_TYPE: Record<AppRtcCallType, boolean> = {
  voice: false,
  video: true
}

const logZegoRtc = (message: string, payload?: unknown) => {
  console.info('[ballshow-mobile][zegoRtc]', message, payload ?? '')
}

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })

const scheduleNativeVideoViewRefresh = (reason: string, delayMs = 140) => {
  if (getAppRtcSessionSnapshot().callType !== 'video') {
    return
  }
  if (videoViewRefreshTimer) {
    clearTimeout(videoViewRefreshTimer)
  }
  videoViewRefreshTimer = setTimeout(() => {
    videoViewRefreshTimer = null
    refreshAppRtcVideoViews()
      .then(() => {
        logZegoRtc('eventRefreshVideoViews:done', { reason })
      })
      .catch((error) => {
        console.warn('[ballshow-mobile][zegoRtc] event refresh video views failed', { reason, error })
      })
  }, delayMs)
}

const withNativeTimeout = async <T>(
  label: string,
  task: Promise<T>,
  timeoutMs = 2500
) => {
  let timer: ReturnType<typeof setTimeout> | null = null
  try {
    return await Promise.race<T>([
      task,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`${label} timeout after ${timeoutMs}ms`))
        }, timeoutMs)
      })
    ])
  } finally {
    if (timer) {
      clearTimeout(timer)
    }
  }
}

const sanitizeStreamId = (value: string) =>
  value.replace(/[^0-9A-Za-z_-]/g, '_').slice(0, 240)

const buildPublishStreamId = (token: AppRtcTokenResult) =>
  sanitizeStreamId(`${token.roomId}_${token.userId}`)

const emitRtcError = (message: string, code?: number, raw?: unknown) => {
  patchAppRtcSessionSnapshot({
    lastErrorCode: code,
    lastErrorMessage: message
  })
  emitAppRtcEvent({ type: 'error', code, message, raw })
}

const resolveAudioRoute = (value: number | null | undefined): AppRtcAudioRoute => {
  switch (value) {
    case ZEGO_AUDIO_ROUTE_SPEAKER:
      return 'speaker'
    case ZEGO_AUDIO_ROUTE_RECEIVER:
      return 'receiver'
    case ZEGO_AUDIO_ROUTE_HEADPHONE:
      return 'headphone'
    case ZEGO_AUDIO_ROUTE_BLUETOOTH:
      return 'bluetooth'
    case ZEGO_AUDIO_ROUTE_EXTERNAL_USB:
      return 'external-usb'
    case ZEGO_AUDIO_ROUTE_AIRPLAY:
      return 'airplay'
    default:
      return 'unknown'
  }
}

const resolveNumericAudioRoute = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) {
      return null
    }
    const parsed = Number(trimmed)
    return Number.isFinite(parsed) ? parsed : null
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const parsed = resolveNumericAudioRoute(item)
      if (parsed !== null) {
        return parsed
      }
    }
    return null
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    for (const key of ['audioRoute', 'routeType', 'routeValue', 'value', 'result', 'data']) {
      const parsed = resolveNumericAudioRoute(record[key])
      if (parsed !== null) {
        return parsed
      }
    }
  }

  return null
}

const patchAudioRouteSnapshot = (
  routeValue: unknown,
  fallbackSpeakerEnabled = getAppRtcSessionSnapshot().speakerEnabled
) => {
  const numericRoute = resolveNumericAudioRoute(routeValue)
  const audioRoute = resolveAudioRoute(numericRoute)
  patchAppRtcSessionSnapshot({
    audioRoute,
    speakerEnabled: audioRoute === 'unknown' ? fallbackSpeakerEnabled : audioRoute === 'speaker'
  })
}

const logFloatingSnapshotOnce = (message: string, payload?: unknown) => {
  const key = `${message}:${JSON.stringify(payload || {})}`
  if (key === lastFloatingSnapshotLogKey) {
    return
  }
  lastFloatingSnapshotLogKey = key
  logZegoRtc(message, payload)
}

const readSnapshotErrorCode = (value: unknown): number | undefined => {
  if (!value || typeof value !== 'object') {
    return undefined
  }
  const record = value as Record<string, unknown>
  const rawCode = record.errorCode ?? record.code
  return typeof rawCode === 'number' ? rawCode : undefined
}

const readSnapshotBase64 = (value: unknown): string => {
  if (typeof value === 'string') {
    return value
  }
  if (!value || typeof value !== 'object') {
    return ''
  }

  const record = value as Record<string, unknown>
  for (const key of ['imageBase64', 'base64', 'image', 'imageData', 'data']) {
    const nextValue = record[key]
    if (typeof nextValue === 'string' && nextValue.trim()) {
      return nextValue
    }
  }
  for (const key of ['result', 'data', 'snapshot']) {
    const nested = readSnapshotBase64(record[key])
    if (nested) {
      return nested
    }
  }
  return ''
}

const normalizeSnapshotSource = (label: string, result: unknown) => {
  const errorCode = readSnapshotErrorCode(result)
  const imageBase64 = readSnapshotBase64(result)
  if (errorCode || !imageBase64) {
    logFloatingSnapshotOnce('floatingSnapshot:empty', {
      label,
      errorCode,
      hasResult: Boolean(result),
      keys: result && typeof result === 'object' ? Object.keys(result as Record<string, unknown>) : []
    })
    return ''
  }
  const source = imageBase64.trim()
  if (!source) {
    return ''
  }
  return source.startsWith('data:image/') ? source : `data:image/jpeg;base64,${source}`
}

const safeCallAudioMethod = async (label: string, task: Promise<unknown>, timeoutMs = 2500) => {
  try {
    await withNativeTimeout(label, task, timeoutMs)
  } catch (error) {
    console.warn(`[ballshow-mobile][zegoRtc] ${label} failed`, error)
  }
}

const refreshAudioRouteFromEngine = async (
  rtcEngine: ZegoEngineLike,
  fallbackSpeakerEnabled = getAppRtcSessionSnapshot().speakerEnabled,
  expectedRouteValue?: number
) => {
  let resolved = false

  for (let attempt = 0; attempt < (expectedRouteValue === undefined ? 1 : 4); attempt += 1) {
    try {
      const routeValue = await withNativeTimeout('getAudioRouteType', rtcEngine.getAudioRouteType())
      const numericRoute = resolveNumericAudioRoute(routeValue)
      logZegoRtc('getAudioRouteType', {
        attempt: attempt + 1,
        routeValue,
        numericRoute,
        expectedRouteValue
      })
      if (numericRoute !== null) {
        patchAudioRouteSnapshot(numericRoute, fallbackSpeakerEnabled)
        resolved = true
        if (expectedRouteValue === undefined || numericRoute === expectedRouteValue) {
          return
        }
      }
    } catch (error) {
      console.warn('[ballshow-mobile][zegoRtc] getAudioRouteType failed', error)
    }

    if (expectedRouteValue !== undefined && attempt < 3) {
      await sleep(120 * (attempt + 1))
    }
  }

  if (!resolved) {
    patchAppRtcSessionSnapshot({
      speakerEnabled: fallbackSpeakerEnabled,
      audioRoute: fallbackSpeakerEnabled ? 'speaker' : 'receiver'
    })
  }
}

const resolveExpectedAudioRoute = (speakerEnabled: boolean) =>
  speakerEnabled ? ZEGO_AUDIO_ROUTE_SPEAKER : ZEGO_AUDIO_ROUTE_RECEIVER

const resolveExpectedSelectableAudioRoute = (route: AppRtcSelectableAudioOutput) => {
  if (route === 'speaker') {
    return ZEGO_AUDIO_ROUTE_SPEAKER
  }
  if (route === 'bluetooth') {
    return ZEGO_AUDIO_ROUTE_BLUETOOTH
  }
  return ZEGO_AUDIO_ROUTE_RECEIVER
}

const configureCallAudio = async (rtcEngine: ZegoEngineLike, callType: AppRtcCallType) => {
  const speakerEnabled = DEFAULT_SPEAKER_BY_CALL_TYPE[callType]
  patchAppRtcSessionSnapshot({
    speakerEnabled,
    audioRoute: speakerEnabled ? 'speaker' : 'receiver'
  })
  await safeCallAudioMethod('enableAEC', rtcEngine.enableAEC(true))
  await safeCallAudioMethod('enableHeadphoneAEC', rtcEngine.enableHeadphoneAEC(true))
  await safeCallAudioMethod('enableAGC', rtcEngine.enableAGC(true))
  await safeCallAudioMethod('enableANS', rtcEngine.enableANS(true))
  await safeCallAudioMethod('setAudioRouteToSpeaker', rtcEngine.setAudioRouteToSpeaker(speakerEnabled))
  await refreshAudioRouteFromEngine(
    rtcEngine,
    speakerEnabled,
    resolveExpectedAudioRoute(speakerEnabled)
  )
}

const clearRemoteStreamState = async () => {
  if (engine && remoteStreamId) {
    try {
      await withNativeTimeout(
        'stopPlayingStream',
        engine.stopPlayingStream(remoteStreamId)
      )
    } catch (error) {
      console.warn('[ballshow-mobile][zegoRtc] stop remote stream failed', error)
    }
  }

  remoteStreamId = ''
  remotePlaybackStarted = false
  patchAppRtcSessionSnapshot({
    remoteStreamId: '',
    remoteUserId: '',
    remoteUserName: '',
    remoteAudioAvailable: false,
    remoteVideoAvailable: false
  })
}

const waitForNativeVideoViewRender = (delayMs = 80) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, delayMs)
  })

const syncRemoteStream = async (stream: ZegoStreamLike) => {
  if (!engine || !currentToken || stream.user.userID === currentToken.userId) {
    return
  }

  if (remoteStreamId && remoteStreamId !== stream.streamID) {
    await clearRemoteStreamState()
  }

  remoteStreamId = stream.streamID
  remotePlaybackStarted = false
  patchAppRtcSessionSnapshot({
    remoteStreamId: stream.streamID,
    remoteUserId: stream.user.userID,
    remoteUserName: stream.user.userName || stream.user.userID
  })
  await waitForNativeVideoViewRender()
  await engine.startPlayingStream(stream.streamID)
  remotePlaybackStarted = true
  if (getAppRtcSessionSnapshot().callType === 'voice') {
    await engine.mutePlayStreamVideo(stream.streamID, true)
  }
  emitAppRtcEvent({ type: 'remote-user-entered', userId: stream.user.userID, raw: stream })
}

const refreshRoomToken = async () => {
  if (!engine || !currentToken) {
    return
  }

  try {
    const response = await createRtcRoomToken({
      roomId: currentToken.roomId,
      callType: getAppRtcSessionSnapshot().callType || undefined,
      targetUserId: currentToken.targetUserId
    })
    currentToken = response.data
    await engine.renewToken(currentToken.roomId, currentToken.token)
    patchAppRtcSessionSnapshot({ expireAt: currentToken.expireAt })
  } catch (error) {
    emitRtcError('ZEGO RTC token 续期失败，请稍后重试', undefined, error)
  }
}

const bindEngineListeners = () => {
  if (!engine) {
    return
  }

  engine.on('roomStateUpdate', (_roomId, state) => {
    logZegoRtc('roomStateUpdate', { state })
    const roomState = state === ZEGO_ROOM_STATE_CONNECTED
      ? 'connected'
      : state === ZEGO_ROOM_STATE_CONNECTING
        ? 'connecting'
        : 'disconnected'
    patchAppRtcSessionSnapshot({ roomState })
  })

  engine.on('roomStateChanged', (_roomId, reason, errorCode, extendedData) => {
    logZegoRtc('roomStateChanged', { reason, errorCode, extendedData })
    if (reason === ZEGO_ROOM_REASON_LOGINING || reason === ZEGO_ROOM_REASON_RECONNECTING) {
      patchAppRtcSessionSnapshot({ roomState: reason === ZEGO_ROOM_REASON_RECONNECTING ? 'reconnecting' : 'connecting' })
      return
    }
    if (reason === ZEGO_ROOM_REASON_LOGINED || reason === ZEGO_ROOM_REASON_RECONNECTED) {
      patchAppRtcSessionSnapshot({ roomState: 'connected', entered: true, lastErrorMessage: '' })
      emitAppRtcEvent({ type: 'room-entered', raw: extendedData })
      return
    }
    if (reason === ZEGO_ROOM_REASON_LOGOUT) {
      patchAppRtcSessionSnapshot({ roomState: 'disconnected', entered: false })
      emitAppRtcEvent({ type: 'room-exited', raw: extendedData })
      return
    }
    if (
      reason === ZEGO_ROOM_REASON_LOGIN_FAILED ||
      reason === ZEGO_ROOM_REASON_RECONNECT_FAILED ||
      reason === ZEGO_ROOM_REASON_KICK_OUT
    ) {
      emitRtcError(`房间连接失败（${errorCode || reason}）`, errorCode || reason, extendedData)
    }
  })

  engine.on('roomUserUpdate', (_roomId, updateType, userList) => {
    const remoteUser = userList.find((user) => user.userID !== currentToken?.userId)
    if (!remoteUser) {
      return
    }
    if (updateType === ZEGO_UPDATE_TYPE_DELETE) {
      void clearRemoteStreamState()
      emitAppRtcEvent({ type: 'remote-user-left', userId: remoteUser.userID, raw: remoteUser })
      return
    }
    patchAppRtcSessionSnapshot({
      remoteUserId: remoteUser.userID,
      remoteUserName: remoteUser.userName || remoteUser.userID
    })
  })

  engine.on('roomStreamUpdate', (_roomId, updateType, streamList, extendedData) => {
    const remoteStream = streamList.find((stream) => stream.user.userID !== currentToken?.userId)
    if (!remoteStream) {
      return
    }
    if (updateType === ZEGO_UPDATE_TYPE_ADD) {
      void syncRemoteStream(remoteStream).catch((error) => emitRtcError('远端音视频拉流失败', undefined, error))
      return
    }
    if (updateType === ZEGO_UPDATE_TYPE_DELETE && remoteStream.streamID === remoteStreamId) {
      void clearRemoteStreamState()
      emitAppRtcEvent({ type: 'remote-user-left', userId: remoteStream.user.userID, raw: extendedData })
    }
  })

  engine.on('roomTokenWillExpire', () => {
    void refreshRoomToken()
  })

  engine.on('audioRouteChange', (audioRoute) => {
    logZegoRtc('audioRouteChange', { audioRoute })
    patchAudioRouteSnapshot(audioRoute)
  })

  engine.on('publisherCapturedVideoFirstFrame', (channel) => {
    logZegoRtc('publisherCapturedVideoFirstFrame', { channel })
  })

  engine.on('publisherRenderVideoFirstFrame', (channel) => {
    logZegoRtc('publisherRenderVideoFirstFrame', { channel })
    scheduleNativeVideoViewRefresh('publisher-render-first-frame')
  })

  engine.on('publisherVideoSizeChanged', (width, height, channel) => {
    logZegoRtc('publisherVideoSizeChanged', { width, height, channel })
  })

  engine.on('publisherStateUpdate', (_streamId, state, errorCode, extendedData) => {
    logZegoRtc('publisherStateUpdate', { state, errorCode, extendedData })
    if (state === ZEGO_PUBLISHER_STATE_PUBLISHING) {
      patchAppRtcSessionSnapshot({ lastErrorMessage: '' })
      return
    }
    if (state === ZEGO_PUBLISHER_STATE_NO_PUBLISH && errorCode) {
      emitRtcError('本地推流失败，请稍后重试', errorCode, extendedData)
    }
  })

  engine.on('playerStateUpdate', (streamId, state, errorCode, extendedData) => {
    logZegoRtc('playerStateUpdate', { streamId, state, errorCode, extendedData })
    if (streamId !== remoteStreamId) {
      return
    }
    if (state === ZEGO_PLAYER_STATE_PLAYING) {
      remotePlaybackStarted = true
      patchAppRtcSessionSnapshot({
        remoteAudioAvailable: true,
        remoteVideoAvailable: getAppRtcSessionSnapshot().callType === 'video'
      })
      emitAppRtcEvent({ type: 'remote-audio-available', userId: getAppRtcSessionSnapshot().remoteUserId, available: true })
      if (getAppRtcSessionSnapshot().callType === 'video') {
        emitAppRtcEvent({ type: 'remote-video-available', userId: getAppRtcSessionSnapshot().remoteUserId, available: true })
        scheduleNativeVideoViewRefresh('player-state-playing')
      }
      return
    }
    if (state === ZEGO_PLAYER_STATE_NO_PLAY && errorCode) {
      remotePlaybackStarted = false
      emitRtcError('远端拉流失败，请稍后重试', errorCode, extendedData)
    }
  })

  engine.on('playerRecvVideoFirstFrame', (streamId) => {
    logZegoRtc('playerRecvVideoFirstFrame', { streamId, remoteStreamId })
  })

  engine.on('playerRenderVideoFirstFrame', (streamId) => {
    logZegoRtc('playerRenderVideoFirstFrame', { streamId, remoteStreamId })
    scheduleNativeVideoViewRefresh('player-render-first-frame')
  })

  engine.on('playerVideoSizeChanged', (streamId, width, height) => {
    logZegoRtc('playerVideoSizeChanged', { streamId, width, height, remoteStreamId })
  })
}

const ensureEngine = async (token: AppRtcTokenResult, callType: AppRtcCallType) => {
  if (!resolveZegoNativeRuntime()) {
    throw new Error(getAppRtcUnavailableReason())
  }

  if (exitPromise) {
    await exitPromise
  }

  const engineModule = await loadZegoEngineModule()
  if (!engineModule) {
    throw new Error(getAppRtcUnavailableReason())
  }

  const profileKey = `${token.appId || 0}:${getZegoScenario(callType)}`
  if (!engine || engineProfileKey !== profileKey) {
    if (engine) {
      await exitAppRtcRoom()
    }
    logZegoRtc('createEngineWithProfile', {
      appID: Number(token.appId || 0),
      scenario: getZegoScenario(callType)
    })
    engine = await engineModule.createEngineWithProfile({
      appID: Number(token.appId || 0),
      appSign: '',
      scenario: getZegoScenario(callType)
    })
    engineProfileKey = profileKey
    bindEngineListeners()
  }

  currentToken = token
  publishStreamId = buildPublishStreamId(token)
  patchAppRtcSessionSnapshot({
    provider: 'zego',
    appId: Number(token.appId || 0),
    userId: token.userId,
    roomId: token.roomId,
    callType,
    targetUserId: token.targetUserId ?? null,
    publishStreamId,
    expireAt: token.expireAt,
    pluginReady: true,
    localAudioMuted: false,
    localVideoMuted: callType !== 'video',
    usingFrontCamera: true,
    speakerEnabled: DEFAULT_SPEAKER_BY_CALL_TYPE[callType],
    audioRoute: 'unknown',
    lastErrorCode: undefined,
    lastErrorMessage: ''
  })
  logZegoRtc('engineReady', { roomId: token.roomId, userId: token.userId, publishStreamId })
  return engine
}

export const initAppRtcEngine = async (token: AppRtcTokenResult, callType: AppRtcCallType) => {
  await ensureEngine(token, callType)
}

export const enterAppRtcRoom = async (
  token: AppRtcTokenResult,
  callType: AppRtcCallType,
  targets: AppRtcBindTargets = {}
) => {
  const rtcEngine = await ensureEngine(token, callType)
  remoteStreamId = ''
  previewStarted = false
  publishingStarted = false
  patchAppRtcSessionSnapshot({
    roomState: 'connecting',
    entered: false,
    remoteStreamId: '',
    remoteUserId: '',
    remoteUserName: '',
    remoteAudioAvailable: false,
    remoteVideoAvailable: false,
    localViewReady: Boolean(targets.localPreviewViewId),
    remoteViewReady: Boolean(targets.remoteViewId)
  })
  await configureCallAudio(rtcEngine, callType)
  logZegoRtc('loginRoom:start', { roomId: token.roomId, userId: token.userId })
  await rtcEngine.loginRoom(token.roomId, { userID: token.userId, userName: token.userId }, {
    maxMemberCount: 2,
    isUserStatusNotify: true,
    token: token.token
  })
  logZegoRtc('loginRoom:done', { roomId: token.roomId })
  logZegoRtc('muteMicrophone:start', { mute: false })
  await rtcEngine.muteMicrophone(false)
  logZegoRtc('muteMicrophone:done', { mute: false })
  if (callType === 'video') {
    logZegoRtc('enableCamera:start', { enable: true })
    await rtcEngine.enableCamera(true)
    logZegoRtc('enableCamera:done', { enable: true })
    logZegoRtc('useFrontCamera:start', { enable: true })
    await rtcEngine.useFrontCamera(true)
    patchAppRtcSessionSnapshot({ usingFrontCamera: true })
    logZegoRtc('useFrontCamera:done', { enable: true })
    logZegoRtc('startPreview:start', { callType })
    await withNativeTimeout('startPreview', rtcEngine.startPreview(), 5000)
    previewStarted = true
    logZegoRtc('startPreview:done', { callType })
  } else {
    logZegoRtc('voiceMode:skipPreview', {
      reason: 'voice-call-does-not-need-camera-preview'
    })
  }
  logZegoRtc('startPublishingStream:start', { publishStreamId })
  await withNativeTimeout('startPublishingStream', rtcEngine.startPublishingStream(publishStreamId), 5000)
  publishingStarted = true
  logZegoRtc('startPublishingStream:done', { publishStreamId })
  if (callType === 'video') {
    try {
      logZegoRtc('enterRoom:refreshVideoViews:start', { roomId: token.roomId })
      await refreshAppRtcVideoViews()
      logZegoRtc('enterRoom:refreshVideoViews:done', { roomId: token.roomId })
    } catch (error) {
      console.warn('[ballshow-mobile][zegoRtc] enterRoom refresh video views failed', error)
    }
  }
}

export const refreshAppRtcVideoViews = async (options: RefreshVideoViewOptions = {}) => {
  const snapshot = getAppRtcSessionSnapshot()
  if (!engine || snapshot.callType !== 'video') {
    logZegoRtc('refreshVideoViews:skip', {
      reason: !engine ? 'engine-not-ready' : 'not-video-call',
      callType: snapshot.callType
    })
    return
  }

  logZegoRtc('refreshVideoViews:start', {
    previewStarted,
    remoteStreamId,
    remoteVideoAvailable: snapshot.remoteVideoAvailable,
    localVideoMuted: snapshot.localVideoMuted,
    rebindLocalPreview: Boolean(options.rebindLocalPreview),
    rebindRemotePlayback: Boolean(options.rebindRemotePlayback)
  })

  const tasks: Promise<unknown>[] = []
  if (previewStarted && !snapshot.localVideoMuted && options.rebindLocalPreview) {
    tasks.push((async () => {
      logZegoRtc('refreshPreviewRebind:start', { remoteStreamId })
      try {
        await withNativeTimeout('refreshStopPreview', engine!.stopPreview(), 3000)
      } catch (error) {
        console.warn('[ballshow-mobile][zegoRtc] refresh stopPreview failed', error)
      }
      previewStarted = false
      await sleep(80)
      await withNativeTimeout('refreshStartPreview', engine!.startPreview(), 5000)
      previewStarted = true
      logZegoRtc('refreshPreviewRebind:done', { remoteStreamId })
    })())
  }
  // 只要拿到远端流 ID，就在刷新时重试拉流，避免因首帧时序导致远端画面长期不出。
  if (remoteStreamId) {
    if (options.rebindRemotePlayback) {
      tasks.push((async () => {
        const streamId = remoteStreamId
        logZegoRtc('refreshRemotePlaybackRebind:start', { streamId })
        try {
          await withNativeTimeout('refreshStopPlayingStream', engine!.stopPlayingStream(streamId), 3000)
        } catch (error) {
          console.warn('[ballshow-mobile][zegoRtc] refresh stopPlayingStream failed', error)
        }
        remotePlaybackStarted = false
        await sleep(80)
        await withNativeTimeout('refreshStartPlayingStream', engine!.startPlayingStream(streamId), 5000)
        remotePlaybackStarted = true
        logZegoRtc('refreshRemotePlaybackRebind:done', { streamId })
      })())
    } else if (!remotePlaybackStarted) {
      tasks.push((async () => {
        const streamId = remoteStreamId
        await withNativeTimeout('refreshStartPlayingStream', engine!.startPlayingStream(streamId), 3000)
        remotePlaybackStarted = true
      })())
    }
  }
  if (!tasks.length) {
    logZegoRtc('refreshVideoViews:done', {
      count: 0,
      reason: 'already-active-or-no-rebind'
    })
    patchAppRtcSessionSnapshot({})
    return
  }

  const results = await Promise.allSettled(tasks)
  const rejected = results.find((result): result is PromiseRejectedResult => result.status === 'rejected')
  if (rejected) {
    logZegoRtc('refreshVideoViews:partial-failed', {
      rejected: results.filter((result) => result.status === 'rejected').length
    })
    throw rejected.reason
  }
  logZegoRtc('refreshVideoViews:done', { count: results.length })
  patchAppRtcSessionSnapshot({})
}

export const captureAppRtcFloatingSnapshot = async () => {
  const snapshot = getAppRtcSessionSnapshot()
  if (!engine || snapshot.callType !== 'video') {
    logFloatingSnapshotOnce('floatingSnapshot:skip', {
      reason: !engine ? 'engine-not-ready' : 'not-video-call',
      callType: snapshot.callType
    })
    return ''
  }

  try {
    if (remoteStreamId && snapshot.remoteVideoAvailable && typeof engine.takePlayStreamSnapshot === 'function') {
      const remoteSource = normalizeSnapshotSource('remote', await withNativeTimeout(
        'takePlayStreamSnapshot',
        engine.takePlayStreamSnapshot(remoteStreamId),
        2500
      ))
      if (remoteSource) {
        return remoteSource
      }
    }
    if (previewStarted && typeof engine.takePublishStreamSnapshot === 'function') {
      return normalizeSnapshotSource('local', await withNativeTimeout(
        'takePublishStreamSnapshot',
        engine.takePublishStreamSnapshot(0),
        2500
      ))
    }
    logFloatingSnapshotOnce('floatingSnapshot:unavailable', {
      hasRemoteStream: Boolean(remoteStreamId),
      remoteVideoAvailable: snapshot.remoteVideoAvailable,
      previewStarted,
      hasPlaySnapshot: typeof engine.takePlayStreamSnapshot === 'function',
      hasPublishSnapshot: typeof engine.takePublishStreamSnapshot === 'function'
    })
  } catch (error) {
    console.warn('[ballshow-mobile][zegoRtc] floating snapshot failed', error)
  }

  return ''
}

export const bindAppRtcTargets = async (_callType: AppRtcCallType, targets: AppRtcBindTargets = {}) => {
  patchAppRtcSessionSnapshot({
    localViewReady: Boolean(targets.localPreviewViewId),
    remoteViewReady: Boolean(targets.remoteViewId)
  })
}

export const exitAppRtcRoom = async () => {
  if (exitPromise) {
    await exitPromise
    return
  }

  exitPromise = (async () => {
    const roomId = currentToken?.roomId || getAppRtcSessionSnapshot().roomId
    const engineModule = await loadZegoEngineModule()
    logZegoRtc('exitRoom:start', {
      roomId,
      hasEngine: Boolean(engine),
      remoteStreamId,
      publishStreamId,
      previewStarted,
      publishingStarted
    })
    if (engine) {
      await Promise.allSettled([
        remoteStreamId
          ? withNativeTimeout('stopPlayingStream', engine.stopPlayingStream(remoteStreamId)).catch((error) => {
              console.warn('[ballshow-mobile][zegoRtc] stopPlayingStream during exit failed', error)
            })
          : Promise.resolve(),
        publishingStarted
          ? withNativeTimeout('stopPublishingStream', engine.stopPublishingStream()).catch((error) => {
              console.warn('[ballshow-mobile][zegoRtc] stopPublishingStream during exit failed', error)
            })
          : Promise.resolve(),
        previewStarted
          ? withNativeTimeout('stopPreview', engine.stopPreview()).catch((error) => {
              console.warn('[ballshow-mobile][zegoRtc] stopPreview during exit failed', error)
            })
          : Promise.resolve(),
        roomId
          ? withNativeTimeout('logoutRoom', engine.logoutRoom(roomId)).catch((error) => {
              console.warn('[ballshow-mobile][zegoRtc] logoutRoom during exit failed', error)
            })
          : Promise.resolve()
      ])
    }
    if (engineModule) {
      await withNativeTimeout('destroyEngine', engineModule.destroyEngine()).catch((error) => {
        console.warn('[ballshow-mobile][zegoRtc] destroyEngine failed', error)
      })
    }
    engine = null
    engineProfileKey = ''
    currentToken = null
    publishStreamId = ''
    remoteStreamId = ''
    remotePlaybackStarted = false
    previewStarted = false
    publishingStarted = false
    if (videoViewRefreshTimer) {
      clearTimeout(videoViewRefreshTimer)
      videoViewRefreshTimer = null
    }
    resetAppRtcSessionSnapshot()
    logZegoRtc('exitRoom:done', { roomId })
  })()

  try {
    await exitPromise
  } finally {
    exitPromise = null
  }
}

export const setAppRtcLocalAudioMuted = async (muted: boolean) => {
  patchAppRtcSessionSnapshot({ localAudioMuted: muted })
  if (engine) {
    await engine.muteMicrophone(muted)
  }
}

export const getAppRtcSelectableAudioOutputs = () =>
  getSelectableAudioOutputs(getAppRtcSessionSnapshot().audioRoute)

export const setAppRtcAudioOutputRoute = async (route: AppRtcSelectableAudioOutput) => {
  patchAppRtcSessionSnapshot({
    speakerEnabled: route === 'speaker',
    audioRoute: route
  })
  if (!engine) {
    return
  }
  logZegoRtc('setAudioOutputRoute:start', {
    route,
    currentAudioRoute: getAppRtcSessionSnapshot().audioRoute
  })
  await safeCallAudioMethod(
    'setAudioRouteToSpeaker',
    engine.setAudioRouteToSpeaker(route === 'speaker')
  )
  setNativeAudioOutputRoute(route)
  await refreshAudioRouteFromEngine(
    engine,
    route === 'speaker',
    resolveExpectedSelectableAudioRoute(route)
  )
  logZegoRtc('setAudioOutputRoute:done', {
    route,
    currentAudioRoute: getAppRtcSessionSnapshot().audioRoute
  })
}

export const setAppRtcSpeakerEnabled = async (enabled: boolean) =>
  setAppRtcAudioOutputRoute(enabled ? 'speaker' : 'receiver')

export const setAppRtcLocalVideoMuted = async (muted: boolean) => {
  patchAppRtcSessionSnapshot({ localVideoMuted: muted })
  if (engine && getAppRtcSessionSnapshot().callType === 'video') {
    await engine.enableCamera(!muted)
  }
}

export const setAppRtcFrontCamera = async (enabled: boolean) => {
  patchAppRtcSessionSnapshot({ usingFrontCamera: enabled })
  if (!engine || getAppRtcSessionSnapshot().callType !== 'video') {
    return
  }
  logZegoRtc('useFrontCamera:start', { enable: enabled })
  await withNativeTimeout('useFrontCamera', engine.useFrontCamera(enabled))
  logZegoRtc('useFrontCamera:done', { enable: enabled })
}

export const toggleAppRtcCameraFacing = async () =>
  setAppRtcFrontCamera(!getAppRtcSessionSnapshot().usingFrontCamera)

export {
  addAppRtcCommandListener,
  addAppRtcEventListener,
  addAppRtcSessionListener,
  emitAppRtcCommand,
  getAppRtcSessionSnapshot,
  patchAppRtcSessionSnapshot
} from './state'
export { hasZegoNativeRuntime } from './sdk'
