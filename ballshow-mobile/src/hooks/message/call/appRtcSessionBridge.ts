import { watch } from 'vue'
import {
  addAppRtcCommandListener,
  getAppRtcSessionSnapshot,
  patchAppRtcSessionSnapshot
} from '../../../utils/app/appRtcCall'
import type { AppRtcSelectableAudioOutput } from '../../../utils/app/appRtcCall'
import {
  callPeerAvatar,
  callPeerName,
  callStatus,
  callTimer,
  callType,
  currentRoomId
} from './state'

interface AppRtcCommandHandlers {
  acceptIncomingCall: () => Promise<void> | void
  rejectIncomingCall: () => void
  endCurrentCall: () => void
  toggleCallMute: () => Promise<void> | void
  toggleCallCamera: () => Promise<void> | void
  switchCallCameraFacing: () => Promise<void> | void
  toggleCallSpeaker: () => Promise<void> | void
  setCallAudioOutputRoute: (route: AppRtcSelectableAudioOutput) => Promise<void> | void
  refreshCallVideoViews: (options?: {
    rebindLocalPreview?: boolean
    rebindRemotePlayback?: boolean
  }) => Promise<void> | void
}

interface SetupAppRtcSessionBridgeOptions extends AppRtcCommandHandlers {
  isAppRuntime: boolean
}

let sessionMirrorStop: (() => void) | null = null
let commandListenerStop: (() => void) | null = null

const buildSessionMirrorPatch = () => {
  const snapshot = getAppRtcSessionSnapshot()
  return {
    callStatus: callStatus.value,
    callTimer: callTimer.value,
    callType: callType.value || snapshot.callType,
    roomId: currentRoomId.value || snapshot.roomId,
    peerName: callPeerName.value,
    peerAvatar: callPeerAvatar.value
  }
}

const bindSessionMirror = () => {
  if (sessionMirrorStop) {
    return
  }

  sessionMirrorStop = watch(
    [callStatus, callTimer, callType, currentRoomId, callPeerName, callPeerAvatar],
    () => {
      patchAppRtcSessionSnapshot(buildSessionMirrorPatch())
    },
    {
      immediate: true,
      flush: 'sync'
    }
  )
}

const bindCommandListener = (handlers: AppRtcCommandHandlers) => {
  if (commandListenerStop) {
    return
  }

  commandListenerStop = addAppRtcCommandListener((command) => {
    console.info('[ballshow-mobile][call]', 'appRtcCommand:received', command)
    switch (command.action) {
      case 'accept':
        void handlers.acceptIncomingCall()
        return
      case 'reject':
        handlers.rejectIncomingCall()
        return
      case 'hangup':
        handlers.endCurrentCall()
        return
      case 'toggle-mute':
        void handlers.toggleCallMute()
        return
      case 'toggle-camera':
        void handlers.toggleCallCamera()
        return
      case 'switch-camera':
        void handlers.switchCallCameraFacing()
        return
      case 'toggle-speaker':
        void handlers.toggleCallSpeaker()
        return
      case 'set-audio-output':
        if (command.route) {
          void handlers.setCallAudioOutputRoute(command.route)
        }
        return
      case 'refresh-video-views':
        void handlers.refreshCallVideoViews({
          rebindLocalPreview: Boolean(command.rebindLocalPreview),
          rebindRemotePlayback: Boolean(command.rebindRemotePlayback)
        })
        return
      default:
        return
    }
  })
}

export const setupAppRtcSessionBridge = (options: SetupAppRtcSessionBridgeOptions) => {
  if (!options.isAppRuntime) {
    return
  }

  bindSessionMirror()
  bindCommandListener(options)
}
