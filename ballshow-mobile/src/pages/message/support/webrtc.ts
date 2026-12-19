import {
  buildMediaCaptureErrorMessage,
  buildMediaPermissionDeniedMessage,
  requestAppMediaPermissions,
  type AppMediaKind
} from '../../../utils/app/mediaAccess'
import {
  canUseBrowserMediaDevices,
  logBrowserMediaCapabilities,
  requestBrowserMediaStream
} from '../../../utils/app/browserMedia'

interface IceRuntimeEnv {
  VITE_WEBRTC_STUN_URLS?: string
  VITE_WEBRTC_TURN_URL?: string
  VITE_WEBRTC_TURN_URLS?: string
  VITE_WEBRTC_TURN_USERNAME?: string
  VITE_WEBRTC_TURN_CREDENTIAL?: string
}

const DEFAULT_STUN_URLS = [
  'stun:stun.cloudflare.com:3478',
  'stun:stun.cloudflare.com:53',
  'stun:stun.l.google.com:19302',
  'stun:stun1.l.google.com:19302'
]

const sanitizeIceEnvValue = (value: unknown) =>
  String(value || '').trim().replace(/^['"]|['"]$/g, '')

const splitIceUrls = (value: unknown) =>
  sanitizeIceEnvValue(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

const buildIceServers = (env: IceRuntimeEnv = import.meta.env as IceRuntimeEnv): RTCIceServer[] => {
  const stunUrls = splitIceUrls(env.VITE_WEBRTC_STUN_URLS)
  const turnUrls = splitIceUrls(env.VITE_WEBRTC_TURN_URLS || env.VITE_WEBRTC_TURN_URL)
  const turnUsername = sanitizeIceEnvValue(env.VITE_WEBRTC_TURN_USERNAME)
  const turnCredential = sanitizeIceEnvValue(env.VITE_WEBRTC_TURN_CREDENTIAL)
  const servers: RTCIceServer[] = [
    {
      urls: stunUrls.length > 0 ? stunUrls : DEFAULT_STUN_URLS
    }
  ]

  if (turnUrls.length > 0 && turnUsername && turnCredential) {
    servers.push({
      urls: turnUrls,
      username: turnUsername,
      credential: turnCredential
    })
  }

  return servers
}

const ICE_SERVERS: RTCIceServer[] = buildIceServers()

export interface WebRtcMediaRefs {
  localVideoRef?: { value: unknown | null }
  remoteAudioRef?: { value: unknown | null }
  remoteVideoRef?: { value: unknown | null }
}

export interface WebRtcCallbacks {
  onConnectionStateChange?: (state: string) => void
  onRemoteStream?: (stream: MediaStream | null) => void
}

type WebRtcSignal =
  | { type: 'offer'; sdp: string | null }
  | { type: 'answer'; sdp: string | null }
  | { type: 'ice'; candidate: RTCIceCandidateInit }

type SendSignal = (signal: WebRtcSignal) => void

let peerConnection: RTCPeerConnection | null = null
let localStream: MediaStream | null = null
let remoteStream: MediaStream | null = null
let pendingIceCandidates: RTCIceCandidateInit[] = []
let activeSessionId = 0

const bindMediaElementStream = (
  element: unknown,
  stream: MediaStream | null,
  options: { muted?: boolean; volume?: number } = {}
) => {
  const mediaElement = resolveMediaElement(element)
  if (!mediaElement) {
    return
  }

  mediaElement.autoplay = true
  if ('playsInline' in mediaElement) {
    ;(mediaElement as HTMLVideoElement).playsInline = true
  }
  if (typeof options.muted === 'boolean') {
    mediaElement.muted = options.muted
    mediaElement.defaultMuted = options.muted
  }
  if (typeof options.volume === 'number') {
    mediaElement.volume = options.volume
  }

  mediaElement.srcObject = stream
  if (!stream || typeof mediaElement.play !== 'function') {
    return
  }

  const playback = mediaElement.play()
  if (playback && typeof playback.catch === 'function') {
    playback.catch(() => undefined)
  }
}

const ensureMediaDevices = () => {
  logBrowserMediaCapabilities('ensure')
  if (!canUseBrowserMediaDevices()) {
    // #ifdef APP-PLUS
    throw new Error('App 端实时通话升级中，请先使用 H5 版本通话，或升级到带原生音视频模块的最新客户端。')
    // #endif
    // #ifdef MP-WEIXIN
    throw new Error('小程序暂不支持音视频通话，请在 App 或 H5 版本中发起。')
    // #endif
    // #ifdef H5
    throw new Error('当前浏览器未开启音视频采集权限，请在 HTTPS 环境下刷新并允许麦克风/摄像头。')
    // #endif
  }
}

const requestMediaStream = async (
  type: 'voice' | 'video',
  constraints: MediaStreamConstraints
) => {
  const requiredKinds: AppMediaKind[] = type === 'video'
    ? ['camera', 'microphone']
    : ['microphone']
  const permissionResult = await requestAppMediaPermissions(requiredKinds)
  console.info('[ballshow-mobile][media]', `[permission] granted=${permissionResult.granted ? 1 : 0} denied=${permissionResult.denied.join(',')} permanent=${permissionResult.permanentlyDenied.join(',')}`)
  if (!permissionResult.granted) {
    throw new Error(buildMediaPermissionDeniedMessage(requiredKinds, permissionResult))
  }

  try {
    return await requestBrowserMediaStream(constraints)
  } catch (error) {
    throw new Error(buildMediaCaptureErrorMessage(error, {
      featureLabel: type === 'video' ? '视频通话' : '语音通话',
      kinds: requiredKinds
    }))
  }
}

export async function startCall(
  type: 'voice' | 'video',
  sendSignal: SendSignal,
  mediaRefs: WebRtcMediaRefs = {},
  callbacks: WebRtcCallbacks = {}
) {
  ensureMediaDevices()
  const sessionId = beginSession()
  const constraints: MediaStreamConstraints = {
    audio: true,
    video: type === 'video'
  }

  localStream = await requestMediaStream(type, constraints)

  if (type === 'video' && mediaRefs.localVideoRef?.value) {
    bindMediaElementStream(mediaRefs.localVideoRef.value, localStream, { muted: true })
  }

  peerConnection = createPeerConnection(sendSignal, mediaRefs, callbacks, sessionId)
  localStream.getTracks().forEach((track) => {
    peerConnection?.addTrack(track, localStream as MediaStream)
  })

  const offer = await peerConnection.createOffer()
  await peerConnection.setLocalDescription(offer)

  sendSignal({
    type: 'offer',
    sdp: offer.sdp || null
  })

  return peerConnection
}

export async function handleOffer(
  offer: { sdp?: string | null },
  type: 'voice' | 'video',
  sendSignal: SendSignal,
  mediaRefs: WebRtcMediaRefs = {},
  callbacks: WebRtcCallbacks = {}
) {
  ensureMediaDevices()
  const sessionId = beginSession({ preservePendingIceCandidates: true })
  const constraints: MediaStreamConstraints = {
    audio: true,
    video: type === 'video'
  }

  localStream = await requestMediaStream(type, constraints)

  if (type === 'video' && mediaRefs.localVideoRef?.value) {
    bindMediaElementStream(mediaRefs.localVideoRef.value, localStream, { muted: true })
  }

  peerConnection = createPeerConnection(sendSignal, mediaRefs, callbacks, sessionId)
  await peerConnection.setRemoteDescription(
    new RTCSessionDescription({ type: 'offer', sdp: offer.sdp || '' })
  )
  await flushPendingIceCandidates()

  localStream.getTracks().forEach((track) => {
    peerConnection?.addTrack(track, localStream as MediaStream)
  })

  const answer = await peerConnection.createAnswer()
  await peerConnection.setLocalDescription(answer)

  sendSignal({
    type: 'answer',
    sdp: answer.sdp || null
  })

  return peerConnection
}

export async function handleAnswer(answer: { sdp?: string | null }) {
  if (!peerConnection) {
    return
  }

  await peerConnection.setRemoteDescription(
    new RTCSessionDescription({ type: 'answer', sdp: answer.sdp || '' })
  )
  await flushPendingIceCandidates()
}

export async function addIceCandidate(candidate?: RTCIceCandidateInit | null) {
  if (!candidate) {
    return false
  }

  if (!peerConnection || !peerConnection.remoteDescription?.type) {
    pendingIceCandidates.push(candidate)
    return false
  }

  try {
    await peerConnection.addIceCandidate(new RTCIceCandidate(candidate))
    return true
  } catch {
    pendingIceCandidates.push(candidate)
    return false
  }
}

export function hangup() {
  cleanupRtcState()
}

export function toggleMute() {
  if (!localStream) {
    return false
  }

  const audioTrack = localStream.getAudioTracks()[0]
  if (!audioTrack) {
    return false
  }

  audioTrack.enabled = !audioTrack.enabled
  return !audioTrack.enabled
}

export function toggleVideo() {
  if (!localStream) {
    return false
  }

  const videoTrack = localStream.getVideoTracks()[0]
  if (!videoTrack) {
    return false
  }

  videoTrack.enabled = !videoTrack.enabled
  return !videoTrack.enabled
}

export function attachMediaRefs(mediaRefs: WebRtcMediaRefs = {}) {
  if (mediaRefs.localVideoRef?.value) {
    bindMediaElementStream(mediaRefs.localVideoRef.value, localStream, { muted: true })
  }
  if (mediaRefs.remoteAudioRef?.value) {
    bindMediaElementStream(mediaRefs.remoteAudioRef.value, buildRemoteAudioStream(), {
      muted: false,
      volume: 1
    })
  }
  if (mediaRefs.remoteVideoRef?.value) {
    bindMediaElementStream(mediaRefs.remoteVideoRef.value, remoteStream, {
      muted: Boolean(mediaRefs.remoteAudioRef?.value)
    })
  }
}

export function getConnectionState() {
  return peerConnection?.connectionState || 'closed'
}

async function flushPendingIceCandidates() {
  if (!peerConnection || !peerConnection.remoteDescription?.type || !pendingIceCandidates.length) {
    return
  }

  const queuedCandidates = [...pendingIceCandidates]
  pendingIceCandidates = []
  for (const candidate of queuedCandidates) {
    try {
      await peerConnection.addIceCandidate(new RTCIceCandidate(candidate))
    } catch {
      // 保留失败静默，后续新的信令会继续刷新状态。
    }
  }
}

function createPeerConnection(
  sendSignal: SendSignal,
  mediaRefs: WebRtcMediaRefs,
  callbacks: WebRtcCallbacks,
  sessionId: number
) {
  const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })

  pc.onicecandidate = (event) => {
    if (!event.candidate || !isActivePeerSession(pc, sessionId)) {
      return
    }

    sendSignal({
      type: 'ice',
      candidate: event.candidate.toJSON()
    })
  }

  pc.ontrack = (event) => {
    if (!isActivePeerSession(pc, sessionId)) {
      return
    }

    if (event.streams?.[0]) {
      remoteStream = event.streams[0]
    } else if (typeof MediaStream !== 'undefined' && event.track) {
      if (!remoteStream) {
        remoteStream = new MediaStream()
      }

      const hasTrack = remoteStream.getTracks().some((track) => track.id === event.track.id)
      if (!hasTrack) {
        remoteStream.addTrack(event.track)
      }
    }

    attachMediaRefs(mediaRefs)
    callbacks.onRemoteStream?.(remoteStream)
  }

  pc.onconnectionstatechange = () => {
    if (!isActivePeerSession(pc, sessionId)) {
      return
    }

    callbacks.onConnectionStateChange?.(pickConnectionState(pc))
  }

  pc.oniceconnectionstatechange = () => {
    if (!isActivePeerSession(pc, sessionId)) {
      return
    }

    callbacks.onConnectionStateChange?.(pickConnectionState(pc))
  }

  return pc
}

function beginSession(options: { preservePendingIceCandidates?: boolean } = {}) {
  cleanupRtcState({
    invalidateSession: false,
    preservePendingIceCandidates: options.preservePendingIceCandidates
  })
  activeSessionId += 1
  return activeSessionId
}

function cleanupRtcState(options: { invalidateSession?: boolean; preservePendingIceCandidates?: boolean } = {}) {
  if (options.invalidateSession !== false) {
    activeSessionId += 1
  }

  const currentPeer = peerConnection
  peerConnection = null
  if (currentPeer) {
    currentPeer.onicecandidate = null
    currentPeer.ontrack = null
    currentPeer.onconnectionstatechange = null
    currentPeer.oniceconnectionstatechange = null
    currentPeer.close()
  }

  if (localStream) {
    localStream.getTracks().forEach((track) => track.stop())
    localStream = null
  }

  remoteStream = null
  if (!options.preservePendingIceCandidates) {
    pendingIceCandidates = []
  }
}

function buildRemoteAudioStream() {
  if (!remoteStream || typeof remoteStream.getAudioTracks !== 'function') {
    return remoteStream || null
  }

  const audioTracks = remoteStream.getAudioTracks()
  if (!audioTracks.length) {
    return null
  }
  if (typeof MediaStream === 'undefined') {
    return remoteStream
  }

  const audioStream = new MediaStream()
  audioTracks.forEach((track) => audioStream.addTrack(track))
  return audioStream
}

function resolveMediaElement(target: unknown): HTMLMediaElement | null {
  if (!target) {
    return null
  }

  if (typeof HTMLMediaElement !== 'undefined' && target instanceof HTMLMediaElement) {
    return target
  }

  const componentLike = target as {
    $el?: unknown
    $?: { subTree?: { el?: unknown } }
  }
  const rootElement = (() => {
    const direct = componentLike.$el
    if (direct && typeof direct === 'object') {
      return direct as {
        querySelector?: (selector: string) => unknown
        tagName?: string
        srcObject?: MediaStream | null
        play?: () => Promise<void> | void
      }
    }

    const subtree = componentLike.$?.subTree?.el
    if (subtree && typeof subtree === 'object') {
      return subtree as {
        querySelector?: (selector: string) => unknown
        tagName?: string
        srcObject?: MediaStream | null
        play?: () => Promise<void> | void
      }
    }

    return null
  })()

  if (!rootElement) {
    return null
  }

  if (
    typeof HTMLMediaElement !== 'undefined' &&
    rootElement instanceof HTMLMediaElement
  ) {
    return rootElement
  }

  const nestedMedia = typeof rootElement.querySelector === 'function'
    ? rootElement.querySelector('video, audio')
    : null
  if (typeof HTMLMediaElement !== 'undefined' && nestedMedia instanceof HTMLMediaElement) {
    return nestedMedia
  }

  const tagName = String((rootElement as { tagName?: string }).tagName || '').toLowerCase()
  if (tagName === 'video' || tagName === 'audio') {
    return rootElement as unknown as HTMLMediaElement
  }

  const nestedTagName = String((nestedMedia as { tagName?: string } | null)?.tagName || '').toLowerCase()
  if (nestedTagName === 'video' || nestedTagName === 'audio') {
    return nestedMedia as HTMLMediaElement
  }

  return null
}

function isActivePeerSession(pc: RTCPeerConnection | null, sessionId: number) {
  return Boolean(pc) && pc === peerConnection && sessionId === activeSessionId
}

function pickConnectionState(pc: RTCPeerConnection) {
  const connectionState = pc.connectionState
  if (connectionState && connectionState !== 'new') {
    return connectionState
  }

  if (pc.iceConnectionState === 'checking') {
    return 'connecting'
  }

  return pc.iceConnectionState || connectionState || 'new'
}
