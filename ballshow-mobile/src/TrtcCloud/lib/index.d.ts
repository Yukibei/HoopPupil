export interface TrtcCloudInstance {
  on(event: string, callback: (payload: unknown) => void): void
  off(event: string | '*'): void
  enterRoom(params: Record<string, unknown>, scene: number): void
  exitRoom(): void
  startLocalPreview(isFrontCamera?: boolean, viewId?: string): void
  stopLocalPreview(): void
  startLocalAudio(): void
  stopLocalAudio(): void
  muteLocalAudio(mute: boolean): void
  muteLocalVideo(streamType: number, mute: boolean): void
  startRemoteView(userId: string, streamType: number, viewId: string): void
  stopRemoteView(userId: string, streamType: number): void
}

export default class TrtcCloud {
  static createInstance(): TrtcCloudInstance
  static destroyInstance(): void
}
