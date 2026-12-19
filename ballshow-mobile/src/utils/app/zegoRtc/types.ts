export const ZEGO_SCENARIO_STANDARD_VIDEO_CALL = 4
export const ZEGO_SCENARIO_STANDARD_VOICE_CALL = 10

export const ZEGO_ROOM_STATE_DISCONNECTED = 0
export const ZEGO_ROOM_STATE_CONNECTING = 1
export const ZEGO_ROOM_STATE_CONNECTED = 2

export const ZEGO_ROOM_REASON_LOGINING = 0
export const ZEGO_ROOM_REASON_LOGINED = 1
export const ZEGO_ROOM_REASON_LOGIN_FAILED = 2
export const ZEGO_ROOM_REASON_RECONNECTING = 3
export const ZEGO_ROOM_REASON_RECONNECTED = 4
export const ZEGO_ROOM_REASON_RECONNECT_FAILED = 5
export const ZEGO_ROOM_REASON_KICK_OUT = 6
export const ZEGO_ROOM_REASON_LOGOUT = 7

export const ZEGO_UPDATE_TYPE_ADD = 0
export const ZEGO_UPDATE_TYPE_DELETE = 1

export const ZEGO_PUBLISHER_STATE_NO_PUBLISH = 0
export const ZEGO_PUBLISHER_STATE_PUBLISHING = 2

export const ZEGO_PLAYER_STATE_NO_PLAY = 0
export const ZEGO_PLAYER_STATE_PLAYING = 2

export const ZEGO_AUDIO_ROUTE_SPEAKER = 0
export const ZEGO_AUDIO_ROUTE_HEADPHONE = 1
export const ZEGO_AUDIO_ROUTE_BLUETOOTH = 2
export const ZEGO_AUDIO_ROUTE_RECEIVER = 3
export const ZEGO_AUDIO_ROUTE_EXTERNAL_USB = 4
export const ZEGO_AUDIO_ROUTE_AIRPLAY = 5

export interface ZegoNativePluginLike {
  callMethod: (payload: Record<string, unknown>, callback?: (result: unknown) => void) => void
  prefix: () => string
}

export interface ZegoUserLike {
  userID: string
  userName: string
}

export interface ZegoStreamLike {
  user: ZegoUserLike
  streamID: string
  extraInfo: string
}

export interface ZegoRoomConfigLike {
  maxMemberCount?: number
  isUserStatusNotify?: boolean
  token?: string
}

export interface ZegoEngineProfileLike {
  appID: number
  appSign?: string
  scenario: number
}

export interface ZegoEventCallbackMap {
  apiCalledResult: (errorCode: number, funcName: string, info: string) => void
  roomStateUpdate: (roomID: string, state: number, errorCode: number, extendedData: string) => void
  roomStateChanged: (roomID: string, reason: number, errorCode: number, extendedData: string) => void
  roomUserUpdate: (roomID: string, updateType: number, userList: ZegoUserLike[]) => void
  roomStreamUpdate: (roomID: string, updateType: number, streamList: ZegoStreamLike[], extendedData: string) => void
  roomTokenWillExpire: (roomID: string, remainTimeInSecond: number) => void
  publisherCapturedVideoFirstFrame: (channel: number) => void
  publisherRenderVideoFirstFrame: (channel: number) => void
  publisherVideoSizeChanged: (width: number, height: number, channel: number) => void
  publisherStateUpdate: (streamID: string, state: number, errorCode: number, extendedData: string) => void
  playerStateUpdate: (streamID: string, state: number, errorCode: number, extendedData: string) => void
  playerRecvVideoFirstFrame: (streamID: string) => void
  playerRenderVideoFirstFrame: (streamID: string) => void
  playerVideoSizeChanged: (streamID: string, width: number, height: number) => void
  audioRouteChange: (audioRoute: number) => void
}

export interface ZegoEngineLike {
  on<K extends keyof ZegoEventCallbackMap>(event: K, callback: ZegoEventCallbackMap[K]): void
  off<K extends keyof ZegoEventCallbackMap>(event: K, callback?: ZegoEventCallbackMap[K]): void
  loginRoom(roomID: string, user: ZegoUserLike, config?: ZegoRoomConfigLike): Promise<unknown>
  renewToken(roomID: string, token: string): Promise<unknown>
  startPreview(): Promise<unknown>
  stopPreview(): Promise<unknown>
  startPublishingStream(streamID: string): Promise<unknown>
  stopPublishingStream(): Promise<unknown>
  startPlayingStream(streamID: string): Promise<unknown>
  stopPlayingStream(streamID: string): Promise<unknown>
  takePlayStreamSnapshot?(streamID: string): Promise<{ errorCode?: number; imageBase64?: string }>
  takePublishStreamSnapshot?(channel?: number): Promise<{ errorCode?: number; imageBase64?: string }>
  muteMicrophone(mute: boolean): Promise<unknown>
  setAudioRouteToSpeaker(defaultToSpeaker: boolean): Promise<unknown>
  getAudioRouteType(): Promise<number>
  enableAEC(enable: boolean): Promise<unknown>
  enableHeadphoneAEC(enable: boolean): Promise<unknown>
  enableAGC(enable: boolean): Promise<unknown>
  enableANS(enable: boolean): Promise<unknown>
  enableCamera(enable: boolean): Promise<unknown>
  useFrontCamera(enable: boolean): Promise<unknown>
  mutePlayStreamAudio(streamID: string, mute: boolean): Promise<unknown>
  mutePlayStreamVideo(streamID: string, mute: boolean): Promise<unknown>
  logoutRoom(roomID: string): Promise<unknown>
}

export interface ZegoEngineModuleLike {
  createEngineWithProfile(profile: ZegoEngineProfileLike): Promise<ZegoEngineLike>
  destroyEngine(): Promise<void>
}
