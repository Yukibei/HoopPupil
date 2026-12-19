import type { Ref, ShallowRef } from 'vue'
import { writeDiagnosticLog } from '../../../../utils/app/diagnosticLog'

export type TrainingFrameSourceKind = 'browser' | 'app-live-pusher' | 'app-live-pusher-nvue'

export type TrainingCameraFacing = 'front' | 'back'

export type TrainingFrameElement = HTMLVideoElement | HTMLImageElement

export interface TrainingFrameSnapshot {
  element: TrainingFrameElement
  isNewFrame: boolean
  timestamp: number
  width: number
  height: number
}

export interface TrainingFrameSourceStartResult {
  ok: boolean
  errorMessage?: string
}

export interface TrainingSnapshotLatencyMeta {
  frameId: number
  t0: number
  t1: number
  source?: string
}

export interface TrainingFrameSource {
  kind: TrainingFrameSourceKind
  nativePreviewComponentId?: string
  isReady: Ref<boolean>
  cameraFacing: Ref<TrainingCameraFacing>
  previewMirrored: Ref<boolean>
  snapshotMirrored: Ref<boolean>
  overlayMirrorX: Ref<boolean>
  isMirrored: Ref<boolean>
  start(): Promise<TrainingFrameSourceStartResult>
  stop(): void
  getCurrentFrame(): TrainingFrameSnapshot | null
  switchCamera?: () => Promise<boolean>
  syncLayout?: (reason?: string) => Promise<boolean>
  markLatencyFrameComplete?: (frameId: number) => void
  beforeStop?: () => void
}

export interface TrainingFrameSourceOptions {
  hostRef: ShallowRef<unknown>
  hostSelector?: string
  appLivePusherComponentId?: string
  appLivePusherRef?: ShallowRef<unknown>
  getAppNvueShellPayload?: () => {
    modeKey: string
    modeLabel: string
    targetHint: string
    targets: Array<{ id: number; x: number; y: number; label: string }>
  }
  getIsExpanded?: () => boolean
  onSetExpanded?: (expanded: boolean) => void
  onSnapshotPath?: (tempImagePath: string, timestampMs: number, latency?: TrainingSnapshotLatencyMeta) => void
  onClosed?: (detail: string) => void
  beforeRequestSnapshot?: () => boolean | void | Promise<boolean | void>
}

export const DEFAULT_APP_LIVE_PUSHER_COMPONENT_ID = 'main-training-live-pusher'
export const APP_PLUS_LIVE_PUSHER_DISABLED_REASON = '当前 App 端已开放投篮动作、防守滑步和运球触点，定点投篮、罚球与变向运球仍在调试。'
// plus.video.LivePusher.snapshot 真机节奏能稳定跑到 3~5 FPS；
// 主舞台至少要保持连续预览，间隔不能再卡到接近 1s。
export const APP_LIVE_SNAPSHOT_INTERVAL_MS = 260

const LIVE_TRAIN_LOG_PREFIX = '[LIVE-TRAIN]'
const LIVE_TRAIN_FRAME_SOURCE_DEBUG = true
const frameSourceLogCounters: Record<string, number> = {}

export const logFrameSource = (tag: string, payload?: unknown) => {
  if (!LIVE_TRAIN_FRAME_SOURCE_DEBUG) return
  writeDiagnosticLog(LIVE_TRAIN_LOG_PREFIX, tag, payload)
}

export const logFrameSourceThrottled = (tag: string, interval: number, payload?: unknown) => {
  if (!LIVE_TRAIN_FRAME_SOURCE_DEBUG) return
  const count = (frameSourceLogCounters[tag] || 0) + 1
  frameSourceLogCounters[tag] = count
  if (count === 1 || count % Math.max(1, interval) === 0) {
    logFrameSource(`${tag}#${count}`, payload)
  }
}
