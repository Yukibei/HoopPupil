export interface AppRtcTokenPayload {
  roomId?: string
  callType?: 'voice' | 'video'
  targetUserId?: number | string
}

export interface AppRtcTokenResult {
  provider?: string
  appId?: number | string
  userId: string
  token: string
  roomId: string
  callType?: string
  targetUserId?: number | string
  expireAt: number
}

export type AppRtcCallType = 'voice' | 'video'

export type AppRtcCallStatus = 'idle' | 'calling' | 'incoming' | 'connecting' | 'connected' | 'ended'

export type AppRtcAudioRoute =
  | 'unknown'
  | 'speaker'
  | 'receiver'
  | 'headphone'
  | 'bluetooth'
  | 'external-usb'
  | 'airplay'

export type AppRtcSelectableAudioOutput = 'speaker' | 'receiver' | 'bluetooth'

export interface AppRtcBindTargets {
  localPreviewViewId?: string | null
  remoteViewId?: string | null
}

export interface AppRtcCommand {
  action:
    | 'accept'
    | 'reject'
    | 'hangup'
    | 'toggle-mute'
    | 'toggle-camera'
    | 'switch-camera'
    | 'toggle-speaker'
    | 'set-audio-output'
    | 'refresh-video-views'
  route?: AppRtcSelectableAudioOutput
  rebindLocalPreview?: boolean
  rebindRemotePlayback?: boolean
}

export type AppRtcEventType =
  | 'room-entered'
  | 'room-exited'
  | 'remote-user-entered'
  | 'remote-user-left'
  | 'remote-audio-available'
  | 'remote-video-available'
  | 'error'

export interface AppRtcEvent {
  type: AppRtcEventType
  userId?: string
  available?: boolean
  code?: number
  message?: string
  raw?: unknown
}

export interface AppRtcSessionSnapshot {
  provider: string
  appId: number
  userId: string
  roomId: string
  callType: AppRtcCallType | ''
  callStatus: AppRtcCallStatus
  callTimer: number
  targetUserId: number | string | null
  peerName: string
  peerAvatar: string
  publishStreamId: string
  remoteStreamId: string
  remoteUserId: string
  remoteUserName: string
  roomState: 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected'
  entered: boolean
  pluginReady: boolean
  localAudioMuted: boolean
  localVideoMuted: boolean
  usingFrontCamera: boolean
  speakerEnabled: boolean
  audioRoute: AppRtcAudioRoute
  localViewReady: boolean
  remoteViewReady: boolean
  remoteAudioAvailable: boolean
  remoteVideoAvailable: boolean
  expireAt: number
  lastErrorCode?: number
  lastErrorMessage: string
  lastUpdatedAt: number
}
