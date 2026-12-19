interface LegacyNavigatorLike extends Navigator {
  getUserMedia?: LegacyGetUserMedia
  webkitGetUserMedia?: LegacyGetUserMedia
  mozGetUserMedia?: LegacyGetUserMedia
  msGetUserMedia?: LegacyGetUserMedia
}

type LegacyGetUserMedia = (
  constraints: MediaStreamConstraints,
  successCallback: (stream: MediaStream) => void,
  errorCallback: (error: unknown) => void
) => void

const resolveNavigatorLike = () =>
  (typeof navigator !== 'undefined' ? navigator : null) as LegacyNavigatorLike | null

const resolveLegacyGetUserMedia = (navigatorLike: LegacyNavigatorLike | null) =>
  navigatorLike?.getUserMedia ||
  navigatorLike?.webkitGetUserMedia ||
  navigatorLike?.mozGetUserMedia ||
  navigatorLike?.msGetUserMedia ||
  null

export const logBrowserMediaCapabilities = (label = 'media') => {
  const navigatorLike = resolveNavigatorLike()
  const legacyGetUserMedia = resolveLegacyGetUserMedia(navigatorLike)
  console.info('[ballshow-mobile][media]', `[${label}] navigator=${navigatorLike ? 'yes' : 'no'}`)
  console.info('[ballshow-mobile][media]', `[${label}] mediaDevices.getUserMedia=${typeof navigatorLike?.mediaDevices?.getUserMedia}`)
  console.info('[ballshow-mobile][media]', `[${label}] legacy.getUserMedia=${typeof legacyGetUserMedia}`)
  console.info('[ballshow-mobile][media]', `[${label}] RTCPeerConnection=${typeof (globalThis as typeof globalThis & { RTCPeerConnection?: unknown }).RTCPeerConnection}`)
  console.info('[ballshow-mobile][media]', `[${label}] MediaStream=${typeof (globalThis as typeof globalThis & { MediaStream?: unknown }).MediaStream}`)
  console.info('[ballshow-mobile][media]', `[${label}] location=${typeof location !== 'undefined' ? location.href : ''}`)
}

export const hasCompleteWebRtcRuntime = () => {
  const navigatorLike = resolveNavigatorLike()
  const getUserMedia = navigatorLike?.mediaDevices?.getUserMedia || resolveLegacyGetUserMedia(navigatorLike)
  const runtime = globalThis as typeof globalThis & {
    RTCPeerConnection?: unknown
    MediaStream?: unknown
  }

  return Boolean(getUserMedia && runtime.RTCPeerConnection && runtime.MediaStream)
}

export const canUseBrowserMediaDevices = () => {
  const navigatorLike = resolveNavigatorLike()
  return Boolean(navigatorLike?.mediaDevices?.getUserMedia || resolveLegacyGetUserMedia(navigatorLike))
}

export const requestBrowserMediaStream = async (constraints: MediaStreamConstraints) => {
  const navigatorLike = resolveNavigatorLike()
  if (!navigatorLike) {
    throw new Error('当前环境不支持音视频采集')
  }

  if (navigatorLike.mediaDevices?.getUserMedia) {
    return await navigatorLike.mediaDevices.getUserMedia(constraints)
  }

  const legacyGetUserMedia = resolveLegacyGetUserMedia(navigatorLike)
  if (!legacyGetUserMedia) {
    throw new Error('当前环境不支持音视频采集')
  }

  return await new Promise<MediaStream>((resolve, reject) => {
    legacyGetUserMedia.call(navigatorLike, constraints, resolve, reject)
  })
}
