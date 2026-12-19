import { onUnmounted, ref } from 'vue'
import { canUseBrowserMediaDevices, requestBrowserMediaStream } from '../../../../utils/app/browserMedia'
import { buildMediaCaptureErrorMessage, buildMediaPermissionDeniedMessage, requestAppMediaPermissions } from '../../../../utils/app/mediaAccess'
import type {
  TrainingCameraFacing,
  TrainingFrameSnapshot,
  TrainingFrameSource,
  TrainingFrameSourceOptions,
  TrainingFrameSourceStartResult
} from './trainingFrameSource.shared'

type BrowserTrainingFrameHostElement = Element & {
  innerHTML: string
  querySelector: ParentNode['querySelector']
  appendChild: <T extends Node>(node: T) => T
  contains: (other: Node | null) => boolean
}

const isTrainingFrameHostElement = (value: unknown): value is BrowserTrainingFrameHostElement => {
  if (!value || typeof value !== 'object') {
    return false
  }
  const candidate = value as Partial<BrowserTrainingFrameHostElement>
  return typeof candidate.querySelector === 'function'
    && typeof candidate.appendChild === 'function'
    && typeof candidate.contains === 'function'
}

const resolveHostElement = (value: unknown): BrowserTrainingFrameHostElement | null => {
  const source = value && typeof value === 'object' && '$el' in (value as Record<string, unknown>)
    ? (value as { $el?: unknown }).$el
    : value
  return isTrainingFrameHostElement(source) ? source : null
}

export const createBrowserTrainingFrameSource = (options: TrainingFrameSourceOptions): TrainingFrameSource => {
  const isReady = ref(false)
  const cameraFacing = ref<TrainingCameraFacing>('front')
  const previewMirrored = ref(true)
  const snapshotMirrored = ref(false)
  const overlayMirrorX = ref(true)
  const isMirrored = overlayMirrorX
  let mediaStream: MediaStream | null = null
  let videoElement: HTMLVideoElement | null = null
  let lastSeenCurrentTime = -1

  const ensureVideoElement = () => {
    if (typeof document === 'undefined') {
      return null
    }
    const host = resolveHostElement(options.hostRef.value)
    if (!host) {
      return null
    }
    if (videoElement && host.contains(videoElement)) {
      return videoElement
    }
    const existing = host.querySelector('video') as HTMLVideoElement | null
    if (existing) {
      videoElement = existing
      return existing
    }
    const video = document.createElement('video')
    video.autoplay = true
    video.muted = true
    video.playsInline = true
    video.setAttribute('playsinline', 'true')
    video.setAttribute('webkit-playsinline', 'true')
    video.setAttribute('x5-playsinline', 'true')
    video.controls = false
    video.preload = 'auto'
    video.className = 'training-stage-card__video'
    video.style.width = '100%'
    video.style.height = '100%'
    video.style.objectFit = 'cover'
    video.style.opacity = '0'
    video.style.visibility = 'hidden'
    video.style.pointerEvents = 'none'
    host.innerHTML = ''
    host.appendChild(video)
    videoElement = video
    return video
  }

  const stopMediaStream = () => {
    mediaStream?.getTracks().forEach((track) => track.stop())
    mediaStream = null
    if (videoElement) {
      videoElement.srcObject = null
    }
  }

  const start = async (): Promise<TrainingFrameSourceStartResult> => {
    lastSeenCurrentTime = -1
    const video = ensureVideoElement()
    if (!video) {
      return { ok: false, errorMessage: '训练画布还没准备好，请刷新后重试。' }
    }

    try {
      const permissionResult = await requestAppMediaPermissions(['camera'])
      if (!permissionResult.granted) {
        return {
          ok: false,
          errorMessage: buildMediaPermissionDeniedMessage(['camera'], permissionResult)
        }
      }

      const stream = await requestBrowserMediaStream({
        audio: false,
        video: {
          facingMode: 'user',
          width: { ideal: 640, max: 1280 },
          height: { ideal: 480, max: 720 },
          frameRate: { ideal: 30 }
        }
      })

      mediaStream = stream
      video.srcObject = stream

      await new Promise<void>((resolve) => {
        if (video.readyState >= 1 && video.videoWidth > 0) {
          resolve()
          return
        }
        video.onloadedmetadata = () => resolve()
      })

      await video.play()
      isReady.value = true
      return { ok: true }
    } catch (error) {
      stopMediaStream()
      isReady.value = false
      return {
        ok: false,
        errorMessage: buildMediaCaptureErrorMessage(error, {
          featureLabel: '实时训练',
          kinds: ['camera']
        })
      }
    }
  }

  const stop = () => {
    stopMediaStream()
    isReady.value = false
    lastSeenCurrentTime = -1
  }

  const getCurrentFrame = (): TrainingFrameSnapshot | null => {
    if (!videoElement) {
      return null
    }
    const video = videoElement
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      return null
    }
    const isNewFrame = video.currentTime !== lastSeenCurrentTime
    lastSeenCurrentTime = video.currentTime
    return {
      element: video,
      isNewFrame,
      timestamp: performance.now(),
      width: video.videoWidth,
      height: video.videoHeight
    }
  }

  onUnmounted(() => {
    stop()
    videoElement = null
  })

  return {
    kind: 'browser',
    isReady,
    cameraFacing,
    previewMirrored,
    snapshotMirrored,
    overlayMirrorX,
    isMirrored,
    start,
    stop,
    getCurrentFrame
  }
}

export const isBrowserTrainingFrameSourceSupported = () => canUseBrowserMediaDevices()
