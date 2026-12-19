export type NativeCaptureFacing = 'front' | 'back'
export type NativeCaptureBackend = 'camera2' | 'camerax'

export interface NativeCaptureStartOptions {
  cameraFacing?: NativeCaptureFacing
  facing?: NativeCaptureFacing
  previewWidth?: number
  previewHeight?: number
  width?: number
  height?: number
  fps?: number
  frameRate?: number
  poseEnabled?: boolean
  poseTargetFps?: number
  poseModelAssetPath?: string
  poseMinDetectionConfidence?: number
  poseMinTrackingConfidence?: number
  poseMinPresenceConfidence?: number
}

export interface NativeCaptureStartResult {
  ok: boolean
  backend?: NativeCaptureBackend
  cameraFacing?: NativeCaptureFacing
  width?: number
  height?: number
  fps?: number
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
  cameraFacing?: NativeCaptureFacing
  mirrored?: boolean
  errorMessage?: string
}

export interface NativeCaptureStopResult {
  ok: boolean
  errorMessage?: string
}

export interface NativeCapturePreviewSurfaceResult {
  ok: boolean
  viewId?: string
  attached?: boolean
  errorMessage?: string
}

export interface NativeFrameStatPayload {
  frameId: number
  width: number
  height: number
  ts: number
  captureCostMs: number
  cameraFacing: NativeCaptureFacing
  mirrored: boolean
  backend: NativeCaptureBackend
}

export interface NativeCaptureErrorPayload {
  code: string
  msg: string
  ts: number
}

export interface NativePoseKeypoint {
  name: string
  x: number
  y: number
  confidence: number
}

export interface NativePoseResultPayload {
  frameId: number
  ts: number
  keypoints: NativePoseKeypoint[]
  avgConfidence: number
  inferCostMs: number
  width: number
  height: number
  cameraFacing: NativeCaptureFacing
  mirrored: boolean
  backend: NativeCaptureBackend
  rotationDegrees: number
  modelAssetPath: string
}

export type NativeFrameStatCallback = (payload: NativeFrameStatPayload) => void
export type NativeCaptureErrorCallback = (payload: NativeCaptureErrorPayload) => void
export type NativePoseResultCallback = (payload: NativePoseResultPayload) => void

export interface NativeCaptureEventResult {
  ok: boolean
  errorMessage?: string
}

export interface NativeCaptureModule {
  start(options?: NativeCaptureStartOptions | null): Promise<NativeCaptureStartResult>
  stop(): Promise<NativeCaptureStopResult>
  setPreviewSurface(viewId: string): Promise<NativeCapturePreviewSurfaceResult>
  reset(reason?: string | null): Promise<NativeCaptureStopResult>
  onFrameStat(callback: NativeFrameStatCallback): NativeCaptureEventResult
  offFrameStat(callback?: NativeFrameStatCallback | null): NativeCaptureEventResult
  onPoseResult(callback: NativePoseResultCallback): NativeCaptureEventResult
  offPoseResult(callback?: NativePoseResultCallback | null): NativeCaptureEventResult
  onError(callback: NativeCaptureErrorCallback): NativeCaptureEventResult
  offError(callback?: NativeCaptureErrorCallback | null): NativeCaptureEventResult
  startPreview(options?: NativeCaptureStartOptions | null): Promise<NativeCaptureStartResult>
  stopPreview(): Promise<NativeCaptureStopResult>
  takePhoto(options?: NativeCapturePhotoOptions | null): Promise<NativeCapturePhotoResult>
  switchCamera(facing?: NativeCaptureFacing | null): Promise<NativeCaptureSwitchResult>
}

export function start(options?: NativeCaptureStartOptions | null): Promise<NativeCaptureStartResult>
export function stop(): Promise<NativeCaptureStopResult>
export function setPreviewSurface(viewId: string): Promise<NativeCapturePreviewSurfaceResult>
export function reset(reason?: string | null): Promise<NativeCaptureStopResult>
export function onFrameStat(callback: NativeFrameStatCallback): NativeCaptureEventResult
export function offFrameStat(callback?: NativeFrameStatCallback | null): NativeCaptureEventResult
export function onPoseResult(callback: NativePoseResultCallback): NativeCaptureEventResult
export function offPoseResult(callback?: NativePoseResultCallback | null): NativeCaptureEventResult
export function onError(callback: NativeCaptureErrorCallback): NativeCaptureEventResult
export function offError(callback?: NativeCaptureErrorCallback | null): NativeCaptureEventResult
export function startPreview(options?: NativeCaptureStartOptions | null): Promise<NativeCaptureStartResult>
export function stopPreview(): Promise<NativeCaptureStopResult>
export function takePhoto(options?: NativeCapturePhotoOptions | null): Promise<NativeCapturePhotoResult>
export function switchCamera(facing?: NativeCaptureFacing | null): Promise<NativeCaptureSwitchResult>
