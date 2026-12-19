import type { AppRtcCommand, AppRtcEvent, AppRtcSessionSnapshot } from '../appRtcTypes'

export const DEFAULT_APP_RTC_UNAVAILABLE_REASON = 'ZEGO RTC 原生插件未接入当前自定义基座，请先在 HBuilderX 中勾选插件市场原生插件并重打自定义基座'

const APP_RTC_EVENT_CHANNEL = 'ballshow:app-rtc:event'
const APP_RTC_SESSION_CHANNEL = 'ballshow:app-rtc:session'
const APP_RTC_COMMAND_CHANNEL = 'ballshow:app-rtc:command'
const APP_RTC_SESSION_STORAGE_KEY = 'ballshow:app-rtc:session'
const STORED_SESSION_MAX_AGE = 6 * 60 * 60 * 1000

let unavailableReason = DEFAULT_APP_RTC_UNAVAILABLE_REASON
let sessionSnapshot: AppRtcSessionSnapshot = createEmptySnapshot()

function createEmptySnapshot(): AppRtcSessionSnapshot {
  return {
    provider: 'zego',
    appId: 0,
    userId: '',
    roomId: '',
    callType: '',
    callStatus: 'idle',
    callTimer: 0,
    targetUserId: null,
    peerName: '',
    peerAvatar: '',
    publishStreamId: '',
    remoteStreamId: '',
    remoteUserId: '',
    remoteUserName: '',
    roomState: 'idle',
    entered: false,
    pluginReady: false,
    localAudioMuted: false,
    localVideoMuted: false,
    usingFrontCamera: true,
    speakerEnabled: false,
    audioRoute: 'unknown',
    localViewReady: false,
    remoteViewReady: false,
    remoteAudioAvailable: false,
    remoteVideoAvailable: false,
    expireAt: 0,
    lastErrorMessage: '',
    lastUpdatedAt: Date.now()
  }
}

const getUniBus = () => {
  if (typeof uni === 'undefined') {
    return null
  }
  return uni
}

const emitOnBus = <T>(channel: string, payload: T) => {
  getUniBus()?.$emit(channel, payload)
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object'

const normalizeStoredSessionSnapshot = (value: unknown) => {
  const source = typeof value === 'string'
    ? parseStoredSessionSnapshot(value)
    : value
  if (!isRecord(source)) {
    return null
  }

  const lastUpdatedAt = Number(source.lastUpdatedAt || 0)
  if (!Number.isFinite(lastUpdatedAt) || Date.now() - lastUpdatedAt > STORED_SESSION_MAX_AGE) {
    return null
  }

  return {
    ...createEmptySnapshot(),
    ...source,
    lastUpdatedAt
  } as AppRtcSessionSnapshot
}

const parseStoredSessionSnapshot = (value: string): unknown => {
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

const readStoredSessionSnapshot = () => {
  try {
    return normalizeStoredSessionSnapshot(getUniBus()?.getStorageSync(APP_RTC_SESSION_STORAGE_KEY))
  } catch {
    return null
  }
}

const writeStoredSessionSnapshot = (snapshot: AppRtcSessionSnapshot) => {
  try {
    getUniBus()?.setStorageSync(APP_RTC_SESSION_STORAGE_KEY, JSON.stringify(snapshot))
  } catch {
    // ignore storage sync errors
  }
}

export const getAppRtcUnavailableReason = () => unavailableReason

export const setAppRtcUnavailableReason = (reason: string) => {
  unavailableReason = reason || DEFAULT_APP_RTC_UNAVAILABLE_REASON
}

export const getAppRtcSessionSnapshot = () => {
  const storedSnapshot = readStoredSessionSnapshot()
  if (
    storedSnapshot &&
    (!sessionSnapshot.roomId || storedSnapshot.lastUpdatedAt > sessionSnapshot.lastUpdatedAt)
  ) {
    sessionSnapshot = storedSnapshot
  }
  return { ...sessionSnapshot }
}

export const patchAppRtcSessionSnapshot = (patch: Partial<AppRtcSessionSnapshot>) => {
  sessionSnapshot = {
    ...sessionSnapshot,
    ...patch,
    lastUpdatedAt: Date.now()
  }
  writeStoredSessionSnapshot(sessionSnapshot)
  emitOnBus(APP_RTC_SESSION_CHANNEL, getAppRtcSessionSnapshot())
  return getAppRtcSessionSnapshot()
}

export const resetAppRtcSessionSnapshot = () => {
  sessionSnapshot = createEmptySnapshot()
  writeStoredSessionSnapshot(sessionSnapshot)
  emitOnBus(APP_RTC_SESSION_CHANNEL, getAppRtcSessionSnapshot())
}

export const emitAppRtcEvent = (event: AppRtcEvent) => {
  emitOnBus(APP_RTC_EVENT_CHANNEL, event)
}

export const emitAppRtcCommand = (command: AppRtcCommand) => {
  emitOnBus(APP_RTC_COMMAND_CHANNEL, command)
}

export const addAppRtcEventListener = (listener: (event: AppRtcEvent) => void) => {
  const bus = getUniBus()
  if (!bus) {
    return () => undefined
  }

  const wrapped = (payload: AppRtcEvent) => listener(payload)
  bus.$on(APP_RTC_EVENT_CHANNEL, wrapped)
  return () => bus.$off(APP_RTC_EVENT_CHANNEL, wrapped)
}

export const addAppRtcSessionListener = (listener: (snapshot: AppRtcSessionSnapshot) => void) => {
  const bus = getUniBus()
  if (!bus) {
    return () => undefined
  }

  const wrapped = (payload: AppRtcSessionSnapshot) => listener(payload)
  bus.$on(APP_RTC_SESSION_CHANNEL, wrapped)
  return () => bus.$off(APP_RTC_SESSION_CHANNEL, wrapped)
}

export const addAppRtcCommandListener = (listener: (command: AppRtcCommand) => void) => {
  const bus = getUniBus()
  if (!bus) {
    return () => undefined
  }

  const wrapped = (payload: AppRtcCommand) => listener(payload)
  bus.$on(APP_RTC_COMMAND_CHANNEL, wrapped)
  return () => bus.$off(APP_RTC_COMMAND_CHANNEL, wrapped)
}
