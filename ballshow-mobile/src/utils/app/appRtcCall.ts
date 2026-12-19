export type {
  AppRtcAudioRoute,
  AppRtcBindTargets,
  AppRtcCallType,
  AppRtcCallStatus,
  AppRtcCommand,
  AppRtcEvent,
  AppRtcEventType,
  AppRtcSelectableAudioOutput,
  AppRtcSessionSnapshot,
  AppRtcTokenPayload,
  AppRtcTokenResult
} from './appRtcTypes'

import { getAppRtcUnavailableReason } from './zegoRtc/state'
import { resolveZegoNativeRuntime } from './zegoRtc/sdk'
import {
  addAppRtcCommandListener,
  addAppRtcEventListener,
  addAppRtcSessionListener,
  bindAppRtcTargets,
  emitAppRtcCommand,
  enterAppRtcRoom,
  exitAppRtcRoom,
  getAppRtcSessionSnapshot,
  getAppRtcSelectableAudioOutputs,
  hasZegoNativeRuntime,
  initAppRtcEngine,
  patchAppRtcSessionSnapshot,
  captureAppRtcFloatingSnapshot,
  refreshAppRtcVideoViews,
  setAppRtcAudioOutputRoute,
  setAppRtcFrontCamera,
  setAppRtcLocalAudioMuted,
  setAppRtcSpeakerEnabled,
  setAppRtcLocalVideoMuted,
  toggleAppRtcCameraFacing
} from './zegoRtc/session'

const APP_RTC_PROVIDER = 'zego'

export const getNativeRtcProvider = () => APP_RTC_PROVIDER

export const getNativeRtcUnavailableReason = () => getAppRtcUnavailableReason()

export const resolveAppRtcRuntime = () => resolveZegoNativeRuntime()

export const hasNativeRtcRuntime = () => hasZegoNativeRuntime()

export {
  addAppRtcCommandListener,
  addAppRtcEventListener,
  addAppRtcSessionListener,
  bindAppRtcTargets,
  emitAppRtcCommand,
  enterAppRtcRoom,
  exitAppRtcRoom,
  getAppRtcSessionSnapshot,
  getAppRtcSelectableAudioOutputs,
  initAppRtcEngine,
  patchAppRtcSessionSnapshot,
  captureAppRtcFloatingSnapshot,
  refreshAppRtcVideoViews,
  setAppRtcAudioOutputRoute,
  setAppRtcFrontCamera,
  setAppRtcLocalAudioMuted,
  setAppRtcSpeakerEnabled,
  setAppRtcLocalVideoMuted,
  toggleAppRtcCameraFacing
}
