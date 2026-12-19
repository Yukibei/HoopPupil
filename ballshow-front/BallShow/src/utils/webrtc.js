/**
 * WebRTC 音视频通话工具
 * 封装 RTCPeerConnection 的建立、Offer/Answer 交换、ICE 候选处理和媒体流管理。
 */

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' }
]

let peerConnection = null
let localStream = null
let remoteStream = null
let pendingIceCandidates = []
let activeSessionId = 0

function bindMediaElementStream(element, stream, options = {}) {
  if (!element) {
    return
  }

  element.autoplay = true
  element.playsInline = true
  if (typeof options.muted === 'boolean') {
    element.muted = options.muted
    element.defaultMuted = options.muted
  }
  if (typeof options.volume === 'number') {
    element.volume = options.volume
  }
  element.srcObject = stream || null
  if (!stream || typeof element.play !== 'function') {
    return
  }

  const playback = element.play()
  if (playback && typeof playback.catch === 'function') {
    playback.catch(() => {})
  }
}

/**
 * 发起呼叫并创建 Offer。
 * @param {'voice'|'video'} type
 * @param {(signal: object) => void} sendSignal
 * @param {{ localVideoRef?: { value: HTMLVideoElement | null }, remoteAudioRef?: { value: HTMLAudioElement | null }, remoteVideoRef?: { value: HTMLVideoElement | null } }} mediaRefs
 * @param {{ onConnectionStateChange?: (state: string) => void, onRemoteStream?: (stream: MediaStream) => void }} callbacks
 * @returns {Promise<RTCPeerConnection>}
 */
export async function startCall(type, sendSignal, mediaRefs = {}, callbacks = {}) {
  const sessionId = beginSession()
  const constraints = {
    audio: true,
    video: type === 'video'
  }

  localStream = await navigator.mediaDevices.getUserMedia(constraints)

  if (type === 'video' && mediaRefs.localVideoRef?.value) {
    bindMediaElementStream(mediaRefs.localVideoRef.value, localStream, { muted: true })
  }

  peerConnection = createPeerConnection(sendSignal, mediaRefs, callbacks, sessionId)
  localStream.getTracks().forEach((track) => {
    peerConnection.addTrack(track, localStream)
  })

  const offer = await peerConnection.createOffer()
  await peerConnection.setLocalDescription(offer)

  sendSignal({
    type: 'offer',
    sdp: offer.sdp
  })

  return peerConnection
}

/**
 * 处理来电 Offer 并创建 Answer。
 * @param {{ sdp: string }} offer
 * @param {'voice'|'video'} type
 * @param {(signal: object) => void} sendSignal
 * @param {{ localVideoRef?: { value: HTMLVideoElement | null }, remoteAudioRef?: { value: HTMLAudioElement | null }, remoteVideoRef?: { value: HTMLVideoElement | null } }} mediaRefs
 * @param {{ onConnectionStateChange?: (state: string) => void, onRemoteStream?: (stream: MediaStream) => void }} callbacks
 * @returns {Promise<RTCPeerConnection>}
 */
export async function handleOffer(offer, type, sendSignal, mediaRefs = {}, callbacks = {}) {
  const sessionId = beginSession({ preservePendingIceCandidates: true })
  const constraints = {
    audio: true,
    video: type === 'video'
  }

  localStream = await navigator.mediaDevices.getUserMedia(constraints)

  if (type === 'video' && mediaRefs.localVideoRef?.value) {
    bindMediaElementStream(mediaRefs.localVideoRef.value, localStream, { muted: true })
  }

  peerConnection = createPeerConnection(sendSignal, mediaRefs, callbacks, sessionId)
  await peerConnection.setRemoteDescription(
    new RTCSessionDescription({ type: 'offer', sdp: offer.sdp })
  )
  await flushPendingIceCandidates()

  localStream.getTracks().forEach((track) => {
    peerConnection.addTrack(track, localStream)
  })

  const answer = await peerConnection.createAnswer()
  await peerConnection.setLocalDescription(answer)

  sendSignal({
    type: 'answer',
    sdp: answer.sdp
  })

  return peerConnection
}

/**
 * 处理对方的 Answer。
 * @param {{ sdp: string }} answer
 */
export async function handleAnswer(answer) {
  if (!peerConnection) {
    return
  }
  await peerConnection.setRemoteDescription(
    new RTCSessionDescription({ type: 'answer', sdp: answer.sdp })
  )
  await flushPendingIceCandidates()
}

/**
 * 处理 ICE candidate。连接尚未就绪时先入队，避免“假接通”。
 * @param {object} candidate
 * @returns {Promise<boolean>}
 */
export async function addIceCandidate(candidate) {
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
  } catch (error) {
    pendingIceCandidates.push(candidate)
    console.warn('[WebRTC] 添加 ICE 候选失败:', error.message)
    return false
  }
}

/**
 * 挂断通话并释放资源。
 */
export function hangup() {
  cleanupRtcState()
}

/**
 * 切换本地麦克风静音状态。
 * @returns {boolean}
 */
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

/**
 * 切换本地摄像头启用状态。
 * @returns {boolean} 是否已关闭摄像头
 */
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

/**
 * 把当前通话中的媒体流重新绑定到新的元素引用上。
 * 适用于弹窗最小化/恢复、切页后的悬浮窗恢复。
 * @param {{ localVideoRef?: { value: HTMLVideoElement | null }, remoteAudioRef?: { value: HTMLAudioElement | null }, remoteVideoRef?: { value: HTMLVideoElement | null } }} mediaRefs
 */
export function attachMediaRefs(mediaRefs = {}) {
  if (mediaRefs.localVideoRef?.value) {
    bindMediaElementStream(mediaRefs.localVideoRef.value, localStream, { muted: true })
  }
  if (mediaRefs.remoteAudioRef?.value) {
    bindMediaElementStream(mediaRefs.remoteAudioRef.value, buildRemoteAudioStream(), { muted: false, volume: 1 })
  }
  if (mediaRefs.remoteVideoRef?.value) {
    bindMediaElementStream(mediaRefs.remoteVideoRef.value, remoteStream, { muted: true })
  }
}

/**
 * 获取当前连接状态。
 * @returns {string}
 */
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
    } catch (error) {
      console.warn('[WebRTC] 刷新 ICE 队列失败:', error.message)
    }
  }
}

function createPeerConnection(sendSignal, mediaRefs = {}, callbacks = {}, sessionId) {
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
    const state = pickConnectionState(pc)
    console.log('[WebRTC] 连接状态:', state)
    callbacks.onConnectionStateChange?.(state)
  }

  pc.oniceconnectionstatechange = () => {
    if (!isActivePeerSession(pc, sessionId)) {
      return
    }
    callbacks.onConnectionStateChange?.(pickConnectionState(pc))
  }

  return pc
}

function beginSession({ preservePendingIceCandidates = false } = {}) {
  cleanupRtcState({ invalidateSession: false, preservePendingIceCandidates })
  activeSessionId += 1
  return activeSessionId
}

function cleanupRtcState({ invalidateSession = true, preservePendingIceCandidates = false } = {}) {
  if (invalidateSession) {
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
  if (!preservePendingIceCandidates) {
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

function isActivePeerSession(pc, sessionId) {
  return Boolean(pc) && pc === peerConnection && sessionId === activeSessionId
}

function pickConnectionState(pc) {
  const connectionState = pc?.connectionState
  if (connectionState && connectionState !== 'new') {
    return connectionState
  }
  const iceState = pc?.iceConnectionState
  if (iceState === 'checking') {
    return 'connecting'
  }
  return iceState || connectionState || 'new'
}
