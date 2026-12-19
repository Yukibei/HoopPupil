import { ref, watch } from 'vue'
import { ElMessage } from '@/utils/element-message'
import { sendMessage as sendChatMessage } from '@/api/community/chat'
import { getToken } from '@/utils/auth'
import { connect as wsConnect, connected as wsConnected, send as wsSend, subscribe as wsSubscribe } from '@/utils/websocket'
import {
  buildCallRecordRequest,
  createCallId,
  shouldIgnoreDuplicateIncomingCall,
  shouldIgnoreMismatchedSignal,
  shouldShowCallNotice
} from '@/components/community/chatCallCenterSupport'
import {
  attachMediaRefs as rtcAttachMediaRefs,
  addIceCandidate as rtcAddIce,
  handleAnswer as rtcHandleAnswer,
  handleOffer as rtcHandleOffer,
  hangup as rtcHangup,
  startCall as rtcStartCall,
  toggleMute as rtcToggleMute,
  toggleVideo as rtcToggleVideo
} from '@/utils/webrtc'

const ACTIVE_STATUSES = ['calling', 'incoming', 'connecting', 'connected']
const CALL_TIMEOUT_MS = 30000

const callVisible = ref(false)
const callType = ref('voice')
const callStatus = ref('idle')
const callTimer = ref(0)
const connectionState = ref('new')
const isMuted = ref(false)
const isCameraOff = ref(false)
const callMinimized = ref(false)
const callPeerId = ref(null)
const callPeerName = ref('')
const callPeerAvatar = ref('')

let callTimerInterval = null
let callTimeoutTimer = null
let disconnectTimer = null
let hideDialogTimer = null
let signalSubscription = null
let signalRetryTimer = null
let signalWatchStop = null
let pendingOffer = null
let isEndingCall = false
let lastCallNotice = { message: '', time: 0 }
let currentCallId = ''
let mediaElements = {
  localVideo: null,
  remoteAudio: null,
  remoteVideo: null
}

function isActiveStatus(status = callStatus.value) {
  return ACTIVE_STATUSES.includes(status)
}

function getMediaRefs() {
  return {
    localVideoRef: { value: mediaElements.localVideo },
    remoteAudioRef: { value: mediaElements.remoteAudio },
    remoteVideoRef: { value: mediaElements.remoteVideo }
  }
}

function clearSignalRetryTimer() {
  if (signalRetryTimer) {
    clearTimeout(signalRetryTimer)
    signalRetryTimer = null
  }
}

function clearCallTimeout() {
  if (callTimeoutTimer) {
    clearTimeout(callTimeoutTimer)
    callTimeoutTimer = null
  }
}

function clearDisconnectTimer() {
  if (disconnectTimer) {
    clearTimeout(disconnectTimer)
    disconnectTimer = null
  }
}

function clearHideDialogTimer() {
  if (hideDialogTimer) {
    clearTimeout(hideDialogTimer)
    hideDialogTimer = null
  }
}

function startCallTimer() {
  if (callTimerInterval) {
    return
  }
  callTimerInterval = setInterval(() => {
    callTimer.value += 1
  }, 1000)
}

function stopCallTimer() {
  if (callTimerInterval) {
    clearInterval(callTimerInterval)
    callTimerInterval = null
  }
}

function formatCallTime(seconds) {
  const total = Math.max(Number(seconds) || 0, 0)
  const minutes = Math.floor(total / 60)
  const remain = total % 60
  return `${minutes}:${remain < 10 ? '0' : ''}${remain}`
}

function showCallNotice(message) {
  const now = Date.now()
  if (!shouldShowCallNotice(lastCallNotice, message, now)) {
    return
  }

  lastCallNotice = {
    message,
    time: now
  }
  ElMessage.info(message)
}

function resetCallState() {
  clearCallTimeout()
  clearDisconnectTimer()
  stopCallTimer()
  clearHideDialogTimer()
  isEndingCall = false
  rtcHangup()
  rtcAttachMediaRefs(getMediaRefs())
  pendingOffer = null
  currentCallId = ''
  connectionState.value = 'new'
  callVisible.value = false
  callMinimized.value = false
  callType.value = 'voice'
  callStatus.value = 'idle'
  callTimer.value = 0
  isMuted.value = false
  isCameraOff.value = false
  callPeerId.value = null
  callPeerName.value = ''
  callPeerAvatar.value = ''
}

function finishCall({ message = '', remote = false, record = false } = {}) {
  if (isEndingCall || callStatus.value === 'ended' || callStatus.value === 'idle') {
    return
  }

  const statusBeforeFinish = callStatus.value
  const duration = callTimer.value
  const targetId = callPeerId.value
  const type = callType.value

  clearCallTimeout()
  clearDisconnectTimer()
  stopCallTimer()
  clearHideDialogTimer()
  isEndingCall = true
  pendingOffer = null
  callVisible.value = true
  callMinimized.value = false
  callStatus.value = 'ended'
  connectionState.value = remote ? 'closed' : connectionState.value
  rtcHangup()
  rtcAttachMediaRefs(getMediaRefs())
  connectionState.value = 'closed'
  isCameraOff.value = false

  if (!remote && targetId) {
    wsSend('/app/signal.hangup', { toUserId: targetId, callId: currentCallId })
  }

  if (record && targetId) {
    const recordRequest = buildCallRecordRequest({
      targetId,
      type,
      statusBeforeFinish,
      duration,
      formatCallTime
    })
    if (recordRequest) {
      sendChatMessage(recordRequest.data, recordRequest.options).catch(() => {})
    }
  }

  if (message) {
    showCallNotice(message)
  }

  hideDialogTimer = setTimeout(() => {
    resetCallState()
  }, 900)
}

function handleRtcConnectionState(nextState) {
  connectionState.value = nextState || 'unknown'
  if (isEndingCall) {
    return
  }
  if ((nextState === 'connected' || nextState === 'completed') && callStatus.value !== 'connected') {
    clearDisconnectTimer()
    callStatus.value = 'connected'
    clearCallTimeout()
    startCallTimer()
    ElMessage.success('通话已接通')
    return
  }

  if (nextState === 'connecting' || nextState === 'checking') {
    if (callStatus.value === 'calling' || callStatus.value === 'incoming') {
      callStatus.value = 'connecting'
    }
    return
  }

  if (nextState === 'disconnected' && isActiveStatus()) {
    clearDisconnectTimer()
    disconnectTimer = setTimeout(() => {
      if (isActiveStatus()) {
        finishCall({ message: '通话已断开', remote: true })
      }
    }, 3500)
    return
  }

  if (nextState === 'closed' && isActiveStatus()) {
    finishCall({ message: '对方已挂断', remote: true })
    return
  }

  if (nextState === 'failed' && isActiveStatus()) {
    finishCall({ message: '通话连接失败，请稍后重试', remote: true })
  }
}

function buildSignalSender(targetId, callId) {
  return (signal) => {
    if (!targetId || !callId) {
      return
    }
    if (signal.type === 'offer') {
      wsSend('/app/signal.call', {
        toUserId: targetId,
        callType: callType.value,
        callId,
        offer: { sdp: signal.sdp }
      })
      return
    }
    if (signal.type === 'answer') {
      wsSend('/app/signal.answer', {
        toUserId: targetId,
        accepted: true,
        callId,
        answer: { sdp: signal.sdp }
      })
      return
    }
    if (signal.type === 'ice') {
      wsSend('/app/signal.ice', { toUserId: targetId, callId, candidate: signal.candidate })
    }
  }
}

function buildRtcCallbacks(callId) {
  return {
    onConnectionStateChange(nextState) {
      if (callId !== currentCallId) {
        return
      }
      handleRtcConnectionState(nextState)
    }
  }
}

function scheduleCallTimeout() {
  clearCallTimeout()
  callTimeoutTimer = setTimeout(() => {
    if (callStatus.value === 'calling' || callStatus.value === 'connecting') {
      finishCall({ message: '对方暂时无法接听', record: true })
    }
  }, CALL_TIMEOUT_MS)
}

function ensureSignalSubscription() {
  clearSignalRetryTimer()
  const token = getToken()
  if (!token) {
    return
  }
  if (!wsConnected.value) {
    wsConnect(token)
    signalRetryTimer = setTimeout(ensureSignalSubscription, 800)
    return
  }
  if (signalSubscription) {
    return
  }
  signalSubscription = wsSubscribe('/user/queue/signal', handleSignalMessage)
  if (!signalSubscription) {
    signalRetryTimer = setTimeout(ensureSignalSubscription, 800)
  }
}

function ensureSignalWatcher() {
  if (signalWatchStop) {
    return
  }
  ensureSignalSubscription()
  signalWatchStop = watch(wsConnected, (ready) => {
    if (ready) {
      ensureSignalSubscription()
      return
    }
    clearSignalRetryTimer()
    if (signalSubscription) {
      signalSubscription.unsubscribe()
      signalSubscription = null
    }
  })
}

async function ensureSocketConnected() {
  const token = getToken()
  if (!token) {
    throw new Error('未登录，无法发起通话')
  }
  if (!wsConnected.value) {
    wsConnect(token)
  }
  ensureSignalSubscription()
  if (wsConnected.value) {
    return
  }
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      stop()
      reject(new Error('实时连接超时'))
    }, 5000)
    const stop = watch(wsConnected, (ready) => {
      if (!ready) {
        return
      }
      clearTimeout(timer)
      stop()
      resolve()
    })
  })
}

async function startCall({ type = 'voice', targetId, targetName = '', targetAvatar = '' }) {
  if (!targetId) {
    ElMessage.warning('请先选择联系人')
    return
  }
  if (isActiveStatus()) {
    ElMessage.warning('当前已有进行中的通话')
    return
  }

  ensureSignalWatcher()
  await ensureSocketConnected()

  clearHideDialogTimer()
  pendingOffer = null
  currentCallId = createCallId(targetId)
  callType.value = type
  callStatus.value = 'calling'
  callVisible.value = true
  callMinimized.value = false
  callTimer.value = 0
  connectionState.value = 'new'
  isMuted.value = false
  isCameraOff.value = false
  callPeerId.value = targetId
  callPeerName.value = targetName || '用户'
  callPeerAvatar.value = targetAvatar || ''
  isEndingCall = false

  try {
    const sessionCallId = currentCallId
    await rtcStartCall(
      type,
      buildSignalSender(targetId, sessionCallId),
      getMediaRefs(),
      buildRtcCallbacks(sessionCallId)
    )
    rtcAttachMediaRefs(getMediaRefs())
    scheduleCallTimeout()
  } catch (error) {
    resetCallState()
    console.error('[ChatCall] 发起通话失败:', error)
    ElMessage.error('无法访问麦克风或摄像头，请检查权限')
  }
}

async function acceptCall() {
  if (callStatus.value !== 'incoming' || !pendingOffer) {
    return
  }
  clearHideDialogTimer()
  callStatus.value = 'connecting'
  callVisible.value = true
  callMinimized.value = false
  connectionState.value = 'new'
  isEndingCall = false
  try {
    const targetId = callPeerId.value
    const sessionCallId = currentCallId
    await rtcHandleOffer(
      pendingOffer,
      callType.value,
      buildSignalSender(targetId, sessionCallId),
      getMediaRefs(),
      buildRtcCallbacks(sessionCallId)
    )
    rtcAttachMediaRefs(getMediaRefs())
    pendingOffer = null
    scheduleCallTimeout()
  } catch (error) {
    console.error('[ChatCall] 接听通话失败:', error)
    finishCall({ message: '接听失败，请检查设备权限', remote: false })
  }
}

function rejectCall() {
  if (callStatus.value !== 'incoming' || !callPeerId.value) {
    return
  }
  wsSend('/app/signal.answer', { toUserId: callPeerId.value, accepted: false, callId: currentCallId })
  finishCall({ message: '已拒绝来电', remote: true })
}

function endCall() {
  if (!callVisible.value || !isActiveStatus()) {
    resetCallState()
    return
  }
  finishCall({ record: true })
}

function toggleMute() {
  isMuted.value = rtcToggleMute()
}

function toggleCamera() {
  isCameraOff.value = rtcToggleVideo()
}

function minimizeCallPanel() {
  if (!callVisible.value || callStatus.value === 'ended' || callStatus.value === 'idle') {
    return
  }
  callMinimized.value = true
}

function restoreCallPanel() {
  if (!callVisible.value) {
    return
  }
  callMinimized.value = false
}

async function handleSignalMessage(data) {
  switch (data?.type) {
    case 'call':
      if (shouldIgnoreDuplicateIncomingCall({
        incomingCallId: data.callId,
        currentCallId,
        fromUserId: data.fromUserId,
        currentPeerId: callPeerId.value,
        currentStatus: callStatus.value
      })) {
        return
      }
      ensureSignalWatcher()
      if (isActiveStatus()) {
        wsSend('/app/signal.answer', { toUserId: data.fromUserId, accepted: false, callId: data.callId || currentCallId })
        return
      }
      clearHideDialogTimer()
      pendingOffer = data.offer || null
      currentCallId = data.callId || createCallId(data.fromUserId)
      callType.value = data.callType || 'voice'
      callStatus.value = 'incoming'
      callVisible.value = true
      callMinimized.value = false
      callTimer.value = 0
      connectionState.value = 'new'
      isMuted.value = false
      isCameraOff.value = false
      callPeerId.value = data.fromUserId || null
      callPeerName.value = data.fromUserName || '用户'
      callPeerAvatar.value = data.fromUserAvatar || ''
      isEndingCall = false
      break
    case 'answer':
      if (shouldIgnoreMismatchedSignal(data.callId, currentCallId)) {
        return
      }
      if (isEndingCall || callStatus.value === 'ended' || callStatus.value === 'idle') {
        return
      }
      clearCallTimeout()
      clearDisconnectTimer()
      if (!data.accepted) {
        finishCall({ message: '对方已拒绝接听', remote: true })
        return
      }
      callStatus.value = 'connecting'
      if (data.answer) {
        await rtcHandleAnswer(data.answer)
      }
      scheduleCallTimeout()
      break
    case 'ice':
      if (shouldIgnoreMismatchedSignal(data.callId, currentCallId)) {
        return
      }
      await rtcAddIce(data.candidate)
      rtcAttachMediaRefs(getMediaRefs())
      break
    case 'hangup':
      if (shouldIgnoreMismatchedSignal(data.callId, currentCallId)) {
        return
      }
      if (isEndingCall || callStatus.value === 'ended' || callStatus.value === 'idle') {
        return
      }
      finishCall({ message: '对方已挂断', remote: true })
      break
    case 'callFailed':
      if (shouldIgnoreMismatchedSignal(data.callId, currentCallId)) {
        return
      }
      if (isEndingCall || callStatus.value === 'ended' || callStatus.value === 'idle') {
        return
      }
      finishCall({ message: data.message || '呼叫失败', remote: true })
      break
    default:
      break
  }
}

function bindMediaElements(elements) {
  mediaElements = {
    localVideo: elements.localVideo || null,
    remoteAudio: elements.remoteAudio || null,
    remoteVideo: elements.remoteVideo || null
  }
  rtcAttachMediaRefs(getMediaRefs())
}

function destroyChatCallCenter() {
  clearSignalRetryTimer()
  if (signalSubscription) {
    signalSubscription.unsubscribe()
    signalSubscription = null
  }
  if (signalWatchStop) {
    signalWatchStop()
    signalWatchStop = null
  }
  resetCallState()
}

export function useChatCallCenter() {
  ensureSignalWatcher()
  return {
    callVisible,
    callType,
    callStatus,
    callTimer,
    connectionState,
    isMuted,
    isCameraOff,
    callMinimized,
    callPeerId,
    callPeerName,
    callPeerAvatar,
    bindMediaElements,
    destroyChatCallCenter,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleCamera,
    minimizeCallPanel,
    restoreCallPanel,
    formatCallTime
  }
}
