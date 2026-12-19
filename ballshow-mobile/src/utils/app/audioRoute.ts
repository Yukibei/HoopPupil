import type { AppRtcAudioRoute, AppRtcSelectableAudioOutput } from './appRtcTypes'

type AndroidImportClass = (target: unknown) => unknown

type AndroidAudioManagerClassLike = {
  GET_DEVICES_OUTPUTS?: number
  MODE_IN_COMMUNICATION?: number
}

type AndroidAudioDeviceInfoClassLike = {
  TYPE_BLUETOOTH_A2DP?: number
  TYPE_BLUETOOTH_SCO?: number
  TYPE_BLE_HEADSET?: number
  TYPE_BLE_SPEAKER?: number
  TYPE_BLE_BROADCAST?: number
}

type AndroidAudioDeviceLike = {
  getType?: () => number
}

type AndroidAudioManagerLike = {
  getDevices?: (flag: number) => ArrayLike<AndroidAudioDeviceLike> | null | undefined
  setMode?: (mode: number) => void
  setSpeakerphoneOn?: (enabled: boolean) => void
  startBluetoothSco?: () => void
  stopBluetoothSco?: () => void
  setBluetoothScoOn?: (enabled: boolean) => void
  isBluetoothScoOn?: () => boolean
  isBluetoothA2dpOn?: () => boolean
}

type NativeAudioRouteContext = {
  audioManager: AndroidAudioManagerLike
  audioManagerClass: AndroidAudioManagerClassLike
  audioDeviceInfoClass: AndroidAudioDeviceInfoClassLike
  importClass: AndroidImportClass
}

type AppPlusAudioRuntime = typeof globalThis & {
  plus?: {
    os?: { name?: string }
    android?: {
      importClass?: AndroidImportClass
      runtimeMainActivity?: () => {
        getSystemService?: (name: string) => AndroidAudioManagerLike | null | undefined
      }
    }
  }
}

const BLUETOOTH_DEVICE_KEYS = [
  'TYPE_BLUETOOTH_A2DP',
  'TYPE_BLUETOOTH_SCO',
  'TYPE_BLE_HEADSET',
  'TYPE_BLE_SPEAKER',
  'TYPE_BLE_BROADCAST'
] as const

const isAndroidAppRuntime = () => {
  const runtime = globalThis as AppPlusAudioRuntime
  return runtime.plus?.os?.name?.toLowerCase() === 'android'
}

const safeImport = (importClass: AndroidImportClass, target: unknown) => {
  try {
    importClass(target)
  } catch {
    return
  }
}

const toArray = <T>(value: ArrayLike<T> | null | undefined) => {
  if (!value) {
    return [] as T[]
  }

  const length = Number(value.length ?? 0)
  const result: T[] = []
  for (let index = 0; index < length; index += 1) {
    result.push(value[index])
  }
  return result
}

const resolveNativeAudioRouteContext = (): NativeAudioRouteContext | null => {
  if (!isAndroidAppRuntime()) {
    return null
  }

  try {
    const runtime = globalThis as AppPlusAudioRuntime
    const importClass = runtime.plus?.android?.importClass
    const runtimeMainActivity = runtime.plus?.android?.runtimeMainActivity
    if (typeof importClass !== 'function' || typeof runtimeMainActivity !== 'function') {
      return null
    }

    const mainActivity = runtimeMainActivity()
    if (!mainActivity?.getSystemService) {
      return null
    }

    safeImport(importClass, mainActivity)

    const contextClass = importClass('android.content.Context') as { AUDIO_SERVICE?: string }
    const audioManagerClass = importClass('android.media.AudioManager') as AndroidAudioManagerClassLike
    const audioDeviceInfoClass = importClass('android.media.AudioDeviceInfo') as AndroidAudioDeviceInfoClassLike
    const audioManager = mainActivity.getSystemService(contextClass.AUDIO_SERVICE || 'audio')
    if (!audioManager) {
      return null
    }

    safeImport(importClass, audioManager)

    return {
      audioManager,
      audioManagerClass,
      audioDeviceInfoClass,
      importClass
    }
  } catch {
    return null
  }
}

const hasBluetoothDeviceFromManager = (context: NativeAudioRouteContext) => {
  const { audioManager, audioManagerClass, audioDeviceInfoClass, importClass } = context
  if (
    typeof audioManager.getDevices !== 'function' ||
    typeof audioManagerClass.GET_DEVICES_OUTPUTS !== 'number'
  ) {
    return false
  }

  try {
    const devices = toArray(audioManager.getDevices(audioManagerClass.GET_DEVICES_OUTPUTS))
    const bluetoothTypes = BLUETOOTH_DEVICE_KEYS
      .map((key) => audioDeviceInfoClass[key])
      .filter((value): value is number => typeof value === 'number')

    return devices.some((device) => {
      safeImport(importClass, device)
      const type = device?.getType?.()
      return typeof type === 'number' && bluetoothTypes.includes(type)
    })
  } catch {
    return false
  }
}

const setCommunicationMode = (context: NativeAudioRouteContext) => {
  const { audioManager, audioManagerClass } = context
  if (
    typeof audioManager.setMode === 'function' &&
    typeof audioManagerClass.MODE_IN_COMMUNICATION === 'number'
  ) {
    audioManager.setMode(audioManagerClass.MODE_IN_COMMUNICATION)
  }
}

const disableBluetoothSco = (audioManager: AndroidAudioManagerLike) => {
  audioManager.setBluetoothScoOn?.(false)
  audioManager.stopBluetoothSco?.()
}

const enableBluetoothSco = (audioManager: AndroidAudioManagerLike) => {
  audioManager.startBluetoothSco?.()
  audioManager.setBluetoothScoOn?.(true)
}

export const hasConnectedBluetoothAudioOutput = () => {
  const context = resolveNativeAudioRouteContext()
  if (!context) {
    return false
  }

  if (hasBluetoothDeviceFromManager(context)) {
    return true
  }

  return Boolean(
    context.audioManager.isBluetoothScoOn?.() ||
      context.audioManager.isBluetoothA2dpOn?.()
  )
}

export const getSelectableAudioOutputs = (
  currentRoute?: AppRtcAudioRoute
): AppRtcSelectableAudioOutput[] => {
  const outputs: AppRtcSelectableAudioOutput[] = ['receiver', 'speaker']
  if (currentRoute === 'bluetooth' || hasConnectedBluetoothAudioOutput()) {
    outputs.push('bluetooth')
  }
  return outputs
}

export const setNativeAudioOutputRoute = (route: AppRtcSelectableAudioOutput) => {
  try {
    const context = resolveNativeAudioRouteContext()
    if (!context) {
      return
    }

    const { audioManager } = context
    setCommunicationMode(context)

    if (route === 'speaker') {
      disableBluetoothSco(audioManager)
      audioManager.setSpeakerphoneOn?.(true)
      return
    }

    audioManager.setSpeakerphoneOn?.(false)

    if (route === 'bluetooth') {
      enableBluetoothSco(audioManager)
      return
    }

    disableBluetoothSco(audioManager)
  } catch (error) {
    console.warn('[ballshow-mobile][audioRoute] setNativeAudioOutputRoute failed', {
      route,
      error
    })
  }
}
