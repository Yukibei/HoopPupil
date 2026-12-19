import type {
  ZegoEngineLike,
  ZegoEngineModuleLike,
  ZegoEngineProfileLike,
  ZegoEventCallbackMap,
  ZegoNativePluginLike,
  ZegoRoomConfigLike,
  ZegoUserLike
} from './types'

type ZegoGlobalEventPayload = {
  data?: unknown[]
}

type ZegoGlobalEventPluginLike = {
  addEventListener: (event: string, callback: (payload: ZegoGlobalEventPayload) => void) => void
  removeEventListener: (event: string, callback?: (payload: ZegoGlobalEventPayload) => void) => void
}

const ZEGO_PLUGIN_VERSION = '3.16.0'
const ZEGO_PUBLISH_CHANNEL_MAIN = 0

const callNativeMethod = <T>(
  runtime: ZegoNativePluginLike,
  method: string,
  args?: Record<string, unknown>
) =>
  new Promise<T>((resolve) => {
    runtime.callMethod({ method, args }, (result) => {
      resolve(result as T)
    })
  })

class ZegoNativeEngine implements ZegoEngineLike {
  constructor(
    private readonly runtime: ZegoNativePluginLike,
    private readonly globalEvent: ZegoGlobalEventPluginLike,
    private readonly prefix: string,
    private readonly listeners: Map<
      keyof ZegoEventCallbackMap,
      Map<Function, (payload: ZegoGlobalEventPayload) => void>
    >
  ) {}

  on<K extends keyof ZegoEventCallbackMap>(event: K, callback: ZegoEventCallbackMap[K]): void {
    const nativeListener = (payload: ZegoGlobalEventPayload) => {
      const args = Array.isArray(payload?.data) ? payload.data : []
      ;(callback as (...values: unknown[]) => void)(...args)
    }

    let eventListeners = this.listeners.get(event)
    if (!eventListeners) {
      eventListeners = new Map()
      this.listeners.set(event, eventListeners)
    }

    eventListeners.set(callback as Function, nativeListener)
    this.globalEvent.addEventListener(this.prefix + event, nativeListener)
  }

  off<K extends keyof ZegoEventCallbackMap>(event: K, callback?: ZegoEventCallbackMap[K]): void {
    if (!callback) {
      this.globalEvent.removeEventListener(this.prefix + event)
      this.listeners.delete(event)
      return
    }

    const eventListeners = this.listeners.get(event)
    if (!eventListeners) {
      return
    }

    const nativeListener = eventListeners.get(callback as Function)
    if (!nativeListener) {
      return
    }

    this.globalEvent.removeEventListener(this.prefix + event, nativeListener)
    eventListeners.delete(callback as Function)
    if (eventListeners.size === 0) {
      this.listeners.delete(event)
    }
  }

  loginRoom(roomID: string, user: ZegoUserLike, config?: ZegoRoomConfigLike) {
    return callNativeMethod(this.runtime, 'loginRoom', { roomID, user, config })
  }

  renewToken(roomID: string, token: string) {
    return callNativeMethod(this.runtime, 'renewToken', { roomID, token })
  }

  startPreview() {
    return callNativeMethod(this.runtime, 'startPreview', { channel: ZEGO_PUBLISH_CHANNEL_MAIN })
  }

  stopPreview() {
    return callNativeMethod(this.runtime, 'stopPreview', { channel: ZEGO_PUBLISH_CHANNEL_MAIN })
  }

  startPublishingStream(streamID: string) {
    return callNativeMethod(this.runtime, 'startPublishingStream', {
      streamID,
      channel: ZEGO_PUBLISH_CHANNEL_MAIN
    })
  }

  stopPublishingStream() {
    return callNativeMethod(this.runtime, 'stopPublishingStream', { channel: ZEGO_PUBLISH_CHANNEL_MAIN })
  }

  startPlayingStream(streamID: string) {
    return callNativeMethod(this.runtime, 'startPlayingStream', { streamID })
  }

  stopPlayingStream(streamID: string) {
    return callNativeMethod(this.runtime, 'stopPlayingStream', { streamID })
  }

  muteMicrophone(mute: boolean) {
    return callNativeMethod(this.runtime, 'muteMicrophone', { mute })
  }

  setAudioRouteToSpeaker(defaultToSpeaker: boolean) {
    return callNativeMethod(this.runtime, 'setAudioRouteToSpeaker', { defaultToSpeaker })
  }

  getAudioRouteType() {
    return callNativeMethod<number>(this.runtime, 'getAudioRouteType')
  }

  enableAEC(enable: boolean) {
    return callNativeMethod(this.runtime, 'enableAEC', { enable })
  }

  enableHeadphoneAEC(enable: boolean) {
    return callNativeMethod(this.runtime, 'enableHeadphoneAEC', { enable })
  }

  enableAGC(enable: boolean) {
    return callNativeMethod(this.runtime, 'enableAGC', { enable })
  }

  enableANS(enable: boolean) {
    return callNativeMethod(this.runtime, 'enableANS', { enable })
  }

  enableCamera(enable: boolean) {
    return callNativeMethod(this.runtime, 'enableCamera', { enable })
  }

  useFrontCamera(enable: boolean) {
    return callNativeMethod(this.runtime, 'useFrontCamera', { enable })
  }

  mutePlayStreamAudio(streamID: string, mute: boolean) {
    return callNativeMethod(this.runtime, 'mutePlayStreamAudio', { streamID, mute })
  }

  mutePlayStreamVideo(streamID: string, mute: boolean) {
    return callNativeMethod(this.runtime, 'mutePlayStreamVideo', { streamID, mute })
  }

  logoutRoom(roomID: string) {
    return callNativeMethod(this.runtime, 'logoutRoom', { roomID })
  }
}

export const createZegoNativeEngineModule = (
  runtime: ZegoNativePluginLike,
  globalEvent: ZegoGlobalEventPluginLike
): ZegoEngineModuleLike => {
  const listeners = new Map<
    keyof ZegoEventCallbackMap,
    Map<Function, (payload: ZegoGlobalEventPayload) => void>
  >()

  let engine: ZegoNativeEngine | null = null

  const removeAllListeners = () => {
    for (const event of listeners.keys()) {
      globalEvent.removeEventListener(runtime.prefix() + event)
    }
    listeners.clear()
  }

  return {
    async createEngineWithProfile(profile: ZegoEngineProfileLike) {
      if (engine) {
        return engine
      }

      await callNativeMethod(runtime, 'createEngineWithProfile', { profile })
      await callNativeMethod(runtime, 'setPluginVersion', { version: ZEGO_PLUGIN_VERSION })
      engine = new ZegoNativeEngine(runtime, globalEvent, runtime.prefix(), listeners)
      return engine
    },
    async destroyEngine() {
      engine = null
      removeAllListeners()
      await callNativeMethod(runtime, 'destroyEngine')
    }
  }
}
