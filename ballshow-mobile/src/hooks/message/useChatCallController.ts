import { watch } from 'vue'
import { sendChatMessage } from '../../api/community'
import { getToken } from '../../utils/storage'
import { resolveRuntimePlatform } from '../../utils/platform'
import {
  connectSocket,
  sendSocket,
  socketConnected,
  subscribeSocket,
  type StompSubscriptionLike
} from '../../utils/realtime/stomp'
import { buildCallRecordPayload, shouldShowCallNotice } from '../../pages/message/support/chatCallSupport'
import { attachMediaRefs as rtcAttachMediaRefs, hangup as rtcHangup } from '../../pages/message/support/webrtc'
import {
  addAppRtcEventListener,
  addAppRtcSessionListener,
  exitAppRtcRoom,
  getAppRtcSessionSnapshot,
  type AppRtcSessionSnapshot
} from '../../utils/app/appRtcCall'
import { createCallActions } from './call/actions'
import { setupAppRtcSessionBridge } from './call/appRtcSessionBridge'
import { formatCallTime, isActiveCallStatus } from './call/helpers'
import { createRuntimeHandlers, createSignalSender } from './call/runtime'
import { createSignalMessageHandler } from './call/signal'
import {
  setCallMinimizedState,
  callMinimized,
  callPeerAvatar,
  callPeerId,
  callPeerName,
  callStatus,
  callTimer,
  callType,
  callVisible,
  callDirection,
  connectionState,
  currentCallId,
  currentRoomId,
  isCameraOff,
  isEndingCall,
  isMuted,
  pendingOffer,
  resetCallSessionState,
  resetCallViewState
} from './call/state'
import { CALL_TIMEOUT_MS, type CallStatus, type SignalMessagePayload } from './call/types'
const isAppRuntime = resolveRuntimePlatform() === 'app-plus'
let signalRetryTimer: ReturnType<typeof setTimeout> | null = null
let signalWatchStop: (() => void) | null = null
let signalSubscription: StompSubscriptionLike | null = null
let callTimerInterval: ReturnType<typeof setInterval> | null = null
let callTimeoutTimer: ReturnType<typeof setTimeout> | null = null
let disconnectTimer: ReturnType<typeof setTimeout> | null = null
let hideDialogTimer: ReturnType<typeof setTimeout> | null = null
let rtcEventStop: (() => void) | null = null
let rtcSessionStop: (() => void) | null = null
let lastCallNotice = { message: '', time: 0 }
const isActiveStatus = (status: CallStatus = callStatus.value) => isActiveCallStatus(status)
const clearSignalRetryTimer = () => {
  if (!signalRetryTimer) return
  clearTimeout(signalRetryTimer)
  signalRetryTimer = null
}
const clearCallTimeout = () => {
  if (!callTimeoutTimer) return
  clearTimeout(callTimeoutTimer)
  callTimeoutTimer = null
}
const clearDisconnectTimer = () => {
  if (!disconnectTimer) return
  clearTimeout(disconnectTimer)
  disconnectTimer = null
}
const clearHideDialogTimer = () => {
  if (!hideDialogTimer) return
  clearTimeout(hideDialogTimer)
  hideDialogTimer = null
}
const startCallTimer = () => {
  if (callTimerInterval) return
  callTimerInterval = setInterval(() => {
    callTimer.value += 1
  }, 1000)
}
const stopCallTimer = () => {
  if (!callTimerInterval) return
  clearInterval(callTimerInterval)
  callTimerInterval = null
}
const showCallNotice = (message: string) => {
  const now = Date.now()
  if (!shouldShowCallNotice(lastCallNotice, message, now)) {
    return
  }

  lastCallNotice = { message, time: now }
  try {
    uni.showToast({ title: message, icon: 'none', duration: 2200 })
  } catch (error) {
    console.warn('[ballshow-mobile][call] show notice failed', error)
  }
}
const releaseRtcSession = () => {
  if (isAppRuntime) {
    void exitAppRtcRoom().catch(() => undefined)
    return
  }
  rtcHangup()
  rtcAttachMediaRefs({
    localVideoRef: { value: null },
    remoteAudioRef: { value: null },
    remoteVideoRef: { value: null }
  })
}
const resetCallState = () => {
  clearCallTimeout()
  clearDisconnectTimer()
  clearHideDialogTimer()
  stopCallTimer()
  resetCallSessionState()
  releaseRtcSession()
  resetCallViewState()
}
const finishCall = ({ message = '', remote = false, record = false } = {}) => {
  if (isEndingCall.value || callStatus.value === 'ended' || callStatus.value === 'idle') {
    return
  }

  const statusBeforeFinish = callStatus.value
  const duration = callTimer.value
  const targetId = callPeerId.value
  const activeType = callType.value
  const sessionCallId = currentCallId.value
  const sessionRoomId = currentRoomId.value
  clearCallTimeout()
  clearDisconnectTimer()
  clearHideDialogTimer()
  stopCallTimer()
  isEndingCall.value = true
  pendingOffer.value = null
  callVisible.value = true
  setCallMinimizedState(false)
  callStatus.value = 'ended'
  connectionState.value = remote ? 'closed' : connectionState.value
  releaseRtcSession()
  connectionState.value = 'closed'
  isCameraOff.value = false
  if (!remote && targetId) {
    sendSocket('/app/signal.hangup', {
      toUserId: targetId,
      callId: sessionCallId,
      roomId: sessionRoomId
    })
  }
  if (record && targetId) {
    const payload = buildCallRecordPayload({
      targetId,
      type: activeType,
      statusBeforeFinish,
      duration,
      formatCallTime
    })
    if (payload) {
      void sendChatMessage(payload).catch(() => undefined)
    }
  }
  if (message) {
    showCallNotice(message)
  }
  hideDialogTimer = setTimeout(() => {
    resetCallState()
  }, 900)
}
const scheduleDisconnectTimeout = (task: () => void) => {
  disconnectTimer = setTimeout(task, 3500)
}
const { handleRtcConnectionState, handleAppRtcEvent } = createRuntimeHandlers({
  clearDisconnectTimer,
  clearCallTimeout,
  startCallTimer,
  showCallNotice,
  scheduleDisconnectTimeout,
  isActiveStatus,
  finishCall
})
const promoteConnectedFromRtcSnapshot = (snapshot: AppRtcSessionSnapshot) => {
  if (isEndingCall.value || callStatus.value === 'connected' || !isActiveStatus()) {
    return
  }
  if (snapshot.roomId && currentRoomId.value && snapshot.roomId !== currentRoomId.value) {
    return
  }
  if (snapshot.callType && callType.value && snapshot.callType !== callType.value) {
    return
  }
  if (!snapshot.remoteAudioAvailable && !snapshot.remoteVideoAvailable && !snapshot.remoteStreamId) {
    return
  }

  console.info('[ballshow-mobile][call]', 'rtc-session-promote-connected', {
    roomId: snapshot.roomId,
    remoteStreamId: snapshot.remoteStreamId,
    remoteAudioAvailable: snapshot.remoteAudioAvailable,
    remoteVideoAvailable: snapshot.remoteVideoAvailable,
    callStatus: callStatus.value
  })
  handleRtcConnectionState('connected')
}
const ensureAppRtcEventBinding = () => {
  if (!isAppRuntime) {
    return
  }
  if (!rtcEventStop) {
    rtcEventStop = addAppRtcEventListener(handleAppRtcEvent)
  }
  if (!rtcSessionStop) {
    rtcSessionStop = addAppRtcSessionListener(promoteConnectedFromRtcSnapshot)
    promoteConnectedFromRtcSnapshot(getAppRtcSessionSnapshot())
  }
}
const buildSignalSender = createSignalSender({ sendSocket })
const scheduleCallTimeout = () => {
  clearCallTimeout()
  callTimeoutTimer = setTimeout(() => {
    if (callStatus.value === 'calling' || callStatus.value === 'connecting') {
      // 仅主叫端写记录，避免被叫方等待超时也写出"已发起通话"
      finishCall({ message: '对方暂时无法接听', record: callDirection.value === 'outgoing' })
    }
  }, CALL_TIMEOUT_MS)
}
const handleSignalMessage = createSignalMessageHandler({
  isAppRuntime,
  ensureReady: () => controller.ensureReady(),
  isActiveStatus,
  clearHideDialogTimer,
  clearCallTimeout,
  clearDisconnectTimer,
  scheduleCallTimeout,
  showCallNotice,
  finishCall
})
const ensureSignalSubscription = () => {
  clearSignalRetryTimer()
  const token = getToken()
  if (!token) return
  if (!socketConnected.value) {
    try {
      connectSocket(token)
    } catch (error) {
      console.error('[ballshow-mobile][call] realtime connect bootstrap failed', error)
      return
    }
    signalRetryTimer = setTimeout(ensureSignalSubscription, 800)
    return
  }
  if (signalSubscription) return
  console.info('[ballshow-mobile][call]', 'signal-subscribe:start')
  signalSubscription = subscribeSocket<SignalMessagePayload>('/user/queue/signal', (message) => {
    void handleSignalMessage(message)
  })
  if (!signalSubscription) {
    signalRetryTimer = setTimeout(ensureSignalSubscription, 800)
    return
  }
  console.info('[ballshow-mobile][call]', 'signal-subscribe:ready')
}
const ensureReady = () => {
  ensureAppRtcEventBinding()
  ensureSignalSubscription()
  if (signalWatchStop) return
  signalWatchStop = watch(socketConnected, (ready) => {
    if (ready) {
      ensureSignalSubscription()
      return
    }
    clearSignalRetryTimer()
    signalSubscription?.unsubscribe()
    signalSubscription = null
  })
}
const {
  startOutgoingCall,
  acceptIncomingCall,
  rejectIncomingCall,
  endCurrentCall,
  toggleCallMute,
  toggleCallCamera,
  switchCallCameraFacing,
  toggleCallSpeaker,
  setCallAudioOutputRoute,
  refreshCallVideoViews,
  minimizeCallPanel,
  restoreCallPanel,
  bindMediaElements,
  unbindMediaElements
} = createCallActions({
  isAppRuntime,
  ensureReady,
  clearHideDialogTimer,
  scheduleCallTimeout,
  resetCallState,
  finishCall,
  showCallNotice,
  buildSignalSender,
  getAuthToken: () => getToken(),
  isActiveStatus,
  handleRtcConnectionState
})
setupAppRtcSessionBridge({
  isAppRuntime,
  acceptIncomingCall,
  rejectIncomingCall,
  endCurrentCall,
  toggleCallMute,
  toggleCallCamera,
  switchCallCameraFacing,
  toggleCallSpeaker,
  setCallAudioOutputRoute,
  refreshCallVideoViews
})
const destroyCallCenter = () => {
  clearSignalRetryTimer()
  signalSubscription?.unsubscribe()
  signalSubscription = null
  signalWatchStop?.()
  signalWatchStop = null
  rtcEventStop?.()
  rtcEventStop = null
  rtcSessionStop?.()
  rtcSessionStop = null
  resetCallState()
}
const controller = {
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
  formatCallTime,
  bindMediaElements,
  unbindMediaElements,
  ensureReady,
  destroyCallCenter,
  startOutgoingCall,
  acceptIncomingCall,
  rejectIncomingCall,
  endCurrentCall,
  toggleCallMute,
  toggleCallCamera,
  switchCallCameraFacing,
  toggleCallSpeaker,
  setCallAudioOutputRoute,
  refreshCallVideoViews,
  minimizeCallPanel,
  restoreCallPanel
}
export const useChatCallController = () => controller
