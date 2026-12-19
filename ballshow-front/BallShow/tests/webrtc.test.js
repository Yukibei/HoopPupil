import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

function createTrack(kind) {
  return {
    kind,
    enabled: true,
    stop() {
      this.stopped = true
    }
  }
}

function createStream({ video = false } = {}) {
  const tracks = [createTrack('audio')]
  if (video) {
    tracks.push(createTrack('video'))
  }

  return {
    getTracks() {
      return tracks
    },
    getAudioTracks() {
      return tracks.filter((track) => track.kind === 'audio')
    },
    getVideoTracks() {
      return tracks.filter((track) => track.kind === 'video')
    }
  }
}

function createMediaElement() {
  return {
    srcObject: null,
    playCalls: 0,
    async play() {
      this.playCalls += 1
    }
  }
}

function installWebRtcMocks() {
  const previous = {
    navigator: globalThis.navigator,
    RTCPeerConnection: globalThis.RTCPeerConnection,
    RTCSessionDescription: globalThis.RTCSessionDescription,
    RTCIceCandidate: globalThis.RTCIceCandidate
  }
  const createdPeers = []

  class MockRTCPeerConnection {
    constructor() {
      this.connectionState = 'new'
      this.localDescription = null
      this.remoteDescription = null
      this.addedTracks = []
      this.addedIceCandidates = []
      createdPeers.push(this)
    }

    addTrack(track, stream) {
      this.addedTracks.push({ track, stream })
    }

    async createOffer() {
      return { type: 'offer', sdp: 'offer-sdp' }
    }

    async createAnswer() {
      return { type: 'answer', sdp: 'answer-sdp' }
    }

    async setLocalDescription(description) {
      this.localDescription = description
    }

    async setRemoteDescription(description) {
      this.remoteDescription = description
    }

    async addIceCandidate(candidate) {
      this.addedIceCandidates.push(candidate)
    }

    close() {
      this.closed = true
    }
  }

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      mediaDevices: {
        async getUserMedia(constraints) {
          return createStream({ video: Boolean(constraints.video) })
        }
      }
    }
  })
  globalThis.RTCPeerConnection = MockRTCPeerConnection
  globalThis.RTCSessionDescription = class MockRTCSessionDescription {
    constructor(init) {
      Object.assign(this, init)
    }
  }
  globalThis.RTCIceCandidate = class MockRTCIceCandidate {
    constructor(init) {
      Object.assign(this, init)
    }
  }

  return {
    createdPeers,
    restore() {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: previous.navigator
      })
      globalThis.RTCPeerConnection = previous.RTCPeerConnection
      globalThis.RTCSessionDescription = previous.RTCSessionDescription
      globalThis.RTCIceCandidate = previous.RTCIceCandidate
    }
  }
}

function importWebRtcModule(tag) {
  const moduleUrl = pathToFileURL(path.resolve('src/utils/webrtc.js')).href
  return import(`${moduleUrl}?case=${tag}-${Date.now()}`)
}

test('addIceCandidate should queue candidates until the caller receives an answer', async () => {
  const env = installWebRtcMocks()

  try {
    const signals = []
    const { addIceCandidate, handleAnswer, hangup, startCall } = await importWebRtcModule('caller')

    await startCall('voice', (signal) => signals.push(signal), {})
    const peer = env.createdPeers[0]

    assert.equal(signals[0]?.type, 'offer')
    assert.equal(await addIceCandidate({ candidate: 'ice-1', sdpMid: '0', sdpMLineIndex: 0 }), false)
    assert.equal(peer.addedIceCandidates.length, 0)

    await handleAnswer({ sdp: 'remote-answer-sdp' })

    assert.equal(peer.remoteDescription?.sdp, 'remote-answer-sdp')
    assert.equal(peer.addedIceCandidates.length, 1)
    assert.equal(peer.addedIceCandidates[0].candidate, 'ice-1')

    hangup()
  } finally {
    env.restore()
  }
})

test('handleOffer should flush queued candidates and bind the local preview for video calls', async () => {
  const env = installWebRtcMocks()

  try {
    const localVideoRef = { value: { srcObject: null } }
    const signals = []
    const { addIceCandidate, handleOffer, hangup } = await importWebRtcModule('callee')

    assert.equal(await addIceCandidate({ candidate: 'ice-2', sdpMid: '0', sdpMLineIndex: 0 }), false)
    await handleOffer(
      { sdp: 'remote-offer-sdp' },
      'video',
      (signal) => signals.push(signal),
      { localVideoRef }
    )

    const peer = env.createdPeers[0]
    assert.equal(peer.remoteDescription?.type, 'offer')
    assert.equal(peer.addedIceCandidates.length, 1)
    assert.equal(peer.addedIceCandidates[0].candidate, 'ice-2')
    assert.equal(localVideoRef.value.srcObject?.getVideoTracks().length, 1)
    assert.equal(signals[0]?.type, 'answer')

    hangup()
  } finally {
    env.restore()
  }
})

test('startCall should report connection state changes through callbacks', async () => {
  const env = installWebRtcMocks()

  try {
    const states = []
    const { hangup, startCall } = await importWebRtcModule('connection-state')

    await startCall('voice', () => {}, {}, {
      onConnectionStateChange(state) {
        states.push(state)
      }
    })

    const peer = env.createdPeers[0]
    peer.connectionState = 'connected'
    peer.onconnectionstatechange?.()

    assert.deepEqual(states, ['connected'])

    hangup()
  } finally {
    env.restore()
  }
})

test('attachMediaRefs should rebind current local and remote streams to new elements', async () => {
  const env = installWebRtcMocks()

  try {
    const { attachMediaRefs, hangup, startCall } = await importWebRtcModule('attach-media')

    await startCall('video', () => {}, {})
    const peer = env.createdPeers[0]
    const remoteStream = createStream({ video: true })

    peer.ontrack?.({ streams: [remoteStream] })

    const localVideoRef = { value: { srcObject: null } }
    const remoteVideoRef = { value: { srcObject: null } }
    const remoteAudioRef = { value: { srcObject: null } }

    attachMediaRefs({
      localVideoRef,
      remoteVideoRef,
      remoteAudioRef
    })

    assert.equal(localVideoRef.value.srcObject?.getVideoTracks().length, 1)
    assert.equal(remoteVideoRef.value.srcObject, remoteStream)
    assert.equal(remoteAudioRef.value.srcObject, remoteStream)

    hangup()
  } finally {
    env.restore()
  }
})

test('attachMediaRefs should request playback for rebound media elements', async () => {
  const env = installWebRtcMocks()

  try {
    const { attachMediaRefs, hangup, startCall } = await importWebRtcModule('play-media')

    await startCall('video', () => {}, {})
    const peer = env.createdPeers[0]
    const remoteStream = createStream({ video: true })

    peer.ontrack?.({ streams: [remoteStream] })

    const localVideoRef = { value: createMediaElement() }
    const remoteVideoRef = { value: createMediaElement() }
    const remoteAudioRef = { value: createMediaElement() }

    attachMediaRefs({
      localVideoRef,
      remoteVideoRef,
      remoteAudioRef
    })

    assert.equal(localVideoRef.value.playCalls, 1)
    assert.equal(remoteVideoRef.value.playCalls, 1)
    assert.equal(remoteAudioRef.value.playCalls, 1)

    hangup()
  } finally {
    env.restore()
  }
})

test('attachMediaRefs should clear stale media bindings after hangup', async () => {
  const env = installWebRtcMocks()

  try {
    const { attachMediaRefs, hangup, startCall } = await importWebRtcModule('clear-media')

    await startCall('video', () => {}, {})
    const peer = env.createdPeers[0]
    const remoteStream = createStream({ video: true })

    peer.ontrack?.({ streams: [remoteStream] })

    const localVideoRef = { value: { srcObject: null } }
    const remoteVideoRef = { value: { srcObject: null } }
    const remoteAudioRef = { value: { srcObject: null } }

    attachMediaRefs({
      localVideoRef,
      remoteVideoRef,
      remoteAudioRef
    })

    hangup()
    attachMediaRefs({
      localVideoRef,
      remoteVideoRef,
      remoteAudioRef
    })

    assert.equal(localVideoRef.value.srcObject, null)
    assert.equal(remoteVideoRef.value.srcObject, null)
    assert.equal(remoteAudioRef.value.srcObject, null)
  } finally {
    env.restore()
  }
})

test('late tracks from a closed peer should not leak into the next call session', async () => {
  const env = installWebRtcMocks()

  try {
    const { attachMediaRefs, hangup, startCall } = await importWebRtcModule('stale-track-session')

    await startCall('video', () => {}, {})
    const firstPeer = env.createdPeers[0]

    hangup()
    await startCall('video', () => {}, {})

    const remoteVideoRef = { value: { srcObject: null } }
    const remoteAudioRef = { value: { srcObject: null } }
    const staleStream = createStream({ video: true })

    firstPeer.ontrack?.({ streams: [staleStream] })
    attachMediaRefs({
      remoteVideoRef,
      remoteAudioRef
    })

    assert.equal(remoteVideoRef.value.srcObject, null)
    assert.equal(remoteAudioRef.value.srcObject, null)

    hangup()
  } finally {
    env.restore()
  }
})

test('toggleVideo should disable and re-enable the local camera track', async () => {
  const env = installWebRtcMocks()

  try {
    const { hangup, startCall, toggleVideo } = await importWebRtcModule('toggle-video')

    await startCall('video', () => {}, {})

    assert.equal(toggleVideo(), true)
    assert.equal(toggleVideo(), false)

    hangup()
  } finally {
    env.restore()
  }
})
