import type { AppRtcEvent } from '../../../utils/app/appRtcCall'
import { callDirection, callStatus, callType, connectionState, currentRoomId, isEndingCall } from './state'
import type { CallStatus } from './types'

interface FinishCallOptions {
  message?: string
  remote?: boolean
  record?: boolean
}

interface CreateRuntimeHandlersOptions {
  clearDisconnectTimer: () => void
  clearCallTimeout: () => void
  startCallTimer: () => void
  showCallNotice: (message: string) => void
  scheduleDisconnectTimeout: (task: () => void) => void
  isActiveStatus: (status?: CallStatus) => boolean
  finishCall: (options?: FinishCallOptions) => void
}

interface CreateSignalSenderOptions {
  sendSocket: (destination: string, payload: Record<string, unknown>) => void
}

export const createRuntimeHandlers = (options: CreateRuntimeHandlersOptions) => {
  const handleRtcConnectionState = (nextState: string) => {
    connectionState.value = nextState || 'unknown'
    if (isEndingCall.value) return
    if ((nextState === 'connected' || nextState === 'completed') && callStatus.value !== 'connected') {
      options.clearDisconnectTimer()
      options.clearCallTimeout()
      callStatus.value = 'connected'
      options.startCallTimer()
      options.showCallNotice('通话已接通')
      return
    }
    if (nextState === 'connecting' || nextState === 'checking') {
      if (callStatus.value === 'calling' || callStatus.value === 'incoming') {
        callStatus.value = 'connecting'
      }
      return
    }
    if (nextState === 'disconnected' && options.isActiveStatus()) {
      options.clearDisconnectTimer()
      options.scheduleDisconnectTimeout(() => {
        if (options.isActiveStatus()) {
          // 仅主叫端写记录
          options.finishCall({ message: '通话已断开', remote: true, record: callDirection.value === 'outgoing' })
        }
      })
      return
    }
    if (nextState === 'closed' && options.isActiveStatus()) {
      options.finishCall({ message: '对方已挂断', remote: true, record: callDirection.value === 'outgoing' })
      return
    }
    if (nextState === 'failed' && options.isActiveStatus()) {
      options.finishCall({ message: '通话连接失败，请稍后重试', remote: true, record: callDirection.value === 'outgoing' })
    }
  }

  const handleAppRtcEvent = (event: AppRtcEvent) => {
    if (isEndingCall.value) return

    switch (event.type) {
      case 'room-entered':
        connectionState.value = 'connecting'
        if (callStatus.value === 'calling' || callStatus.value === 'incoming') {
          callStatus.value = 'connecting'
        }
        return
      case 'remote-user-entered':
      case 'remote-audio-available':
      case 'remote-video-available':
        if (event.type !== 'remote-user-entered' && event.available === false) {
          return
        }
        handleRtcConnectionState('connected')
        return
      case 'remote-user-left':
        if (options.isActiveStatus()) {
          options.finishCall({ message: '对方已挂断', remote: true, record: callDirection.value === 'outgoing' })
        }
        return
      case 'room-exited':
        if (options.isActiveStatus()) {
          handleRtcConnectionState('closed')
        }
        return
      case 'error':
        if (options.isActiveStatus()) {
          options.finishCall({
            message: event.message || (event.code !== undefined ? `通话异常（${event.code}）` : '通话异常，请稍后重试'),
            remote: true,
            record: callDirection.value === 'outgoing'
          })
        }
        return
      default:
        return
    }
  }

  return {
    handleRtcConnectionState,
    handleAppRtcEvent
  }
}

export const createSignalSender = (options: CreateSignalSenderOptions) =>
  (targetId: string, callId: string) =>
    (signal: { type: string; sdp?: string | null; candidate?: RTCIceCandidateInit }) => {
      if (!targetId || !callId) return
      if (signal.type === 'offer') {
        options.sendSocket('/app/signal.call', {
          toUserId: targetId,
          callType: callType.value,
          callId,
          roomId: currentRoomId.value,
          offer: { sdp: signal.sdp }
        })
        return
      }
      if (signal.type === 'answer') {
        options.sendSocket('/app/signal.answer', {
          toUserId: targetId,
          accepted: true,
          callId,
          roomId: currentRoomId.value,
          answer: { sdp: signal.sdp }
        })
        return
      }
      if (signal.type === 'ice' && signal.candidate) {
        options.sendSocket('/app/signal.ice', {
          toUserId: targetId,
          callId,
          roomId: currentRoomId.value,
          candidate: signal.candidate
        })
      }
    }
