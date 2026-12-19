export interface NativeCaptureStartOptions {
  cameraFacing?: 'front' | 'back'
  previewWidth?: number
  previewHeight?: number
}

export interface NativeCaptureStartResult {
  ok: boolean
  errorMessage?: string
}

export interface NativeCapturePhotoOptions {
  quality?: 'low' | 'medium' | 'high'
}

export interface NativeCapturePhotoResult {
  ok: boolean
  path?: string
  width?: number
  height?: number
  ts?: number
  errorMessage?: string
}

export interface NativeCaptureSwitchResult {
  ok: boolean
  cameraFacing?: 'front' | 'back'
  errorMessage?: string
}

export interface NativeCaptureStopResult {
  ok: boolean
  errorMessage?: string
}

export interface NativeCaptureModule {
  startPreview(options?: NativeCaptureStartOptions): Promise<NativeCaptureStartResult>
  stopPreview(): Promise<NativeCaptureStopResult>
  takePhoto(options?: NativeCapturePhotoOptions): Promise<NativeCapturePhotoResult>
  switchCamera(): Promise<NativeCaptureSwitchResult>
}

const FALLBACK_MESSAGE = 'UTS 原生采帧插件尚未接入当前平台构建。'

const unsupportedModule: NativeCaptureModule = {
  async startPreview() {
    return { ok: false, errorMessage: FALLBACK_MESSAGE }
  },
  async stopPreview() {
    return { ok: false, errorMessage: FALLBACK_MESSAGE }
  },
  async takePhoto() {
    return { ok: false, errorMessage: FALLBACK_MESSAGE }
  },
  async switchCamera() {
    return { ok: false, errorMessage: FALLBACK_MESSAGE }
  }
}

let nativeCaptureModule: NativeCaptureModule = unsupportedModule

// #ifdef APP-ANDROID
import AndroidNativeCapture from '../../uni_modules/ballshow-training-camera/utssdk/app-android/index.uts'
nativeCaptureModule = AndroidNativeCapture as NativeCaptureModule
// #endif

// #ifdef APP-IOS
import IosNativeCapture from '../../uni_modules/ballshow-training-camera/utssdk/app-ios/index.uts'
nativeCaptureModule = IosNativeCapture as NativeCaptureModule
// #endif

export const nativeCapture = nativeCaptureModule
