import {
  createCallId,
  shouldIgnoreDuplicateIncomingCall,
  shouldIgnoreMismatchedSignal
} from '../../../pages/message/support/chatCallSupport'
import {
  addIceCandidate as rtcAddIce,
  attachMediaRefs as rtcAttachMediaRefs,
  handleAnswer as rtcHandleAnswer
} from '../../../pages/message/support/webrtc'
import { getNativeRtcUnavailableReason, hasNativeRtcRuntime } from '../../../utils/app/appRtcCall'
import { resolveUserAvatarUrl } from '../../../utils/media/avatar'
import { sendSocket } from '../../../utils/realtime/stomp'
import { getMediaRefs } from './media'
import { openAppCallPage, openIncomingCallDetail } from './navigation'
import {
  setCallMinimizedState,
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
  pendingOffer
} from './state'
import type { CallStatus, SignalMessagePayload } from './types'

interface FinishCallOptions {
  message?: string
  remote?: boolean
  record?: boolean
}

interface CreateSignalMessageHandlerOptions {
  isAppRuntime: boolean
  ensureReady: () => void
  isActiveStatus: (status?: CallStatus) => boolean
  clearHideDialogTimer: () => void
  clearCallTimeout: () => void
  clearDisconnectTimer: () => void
  scheduleCallTimeout: () => void
  showCallNotice: (message: string) => void
  finishCall: (options?: FinishCallOptions) => void
}

export const createSignalMessageHandler = (options: CreateSignalMessageHandlerOptions) =>
  async (data: SignalMessagePayload) => {
    const ensureIncomingCallPage = () => {
      const route = 'pages/message/call-app/index'
      let retries = 0
      const run = async () => {
        const pages = getCurrentPages()
        const currentPage = pages[pages.length - 1] as { route?: string } | undefined
        if (currentPage?.route === route || callStatus.value !== 'incoming') {
          return
        }
        try {
          const opened = await openAppCallPage({
            callId: currentCallId.value,
            roomId: currentRoomId.value,
            type: callType.value,
            peerId: callPeerId.value,
            peerName: callPeerName.value,
            peerAvatar: callPeerAvatar.value,
            direction: 'incoming'
          })
          console.info('[ballshow-mobile][call]', 'incoming-page:open-attempt', {
            opened,
            retry: retries,
            currentRoute: currentPage?.route || ''
          })
        } catch (error) {
          console.warn('[ballshow-mobile][call] incoming page open failed', error)
        }
        retries += 1
        if (retries < 3) {
          setTimeout(run, 220)
        }
      }
      run()
    }

    switch (data?.type) {
      case 'call':
        console.info('[ballshow-mobile][call]', 'signal:call:received', {
          callId: data.callId,
          roomId: data.roomId,
          fromUserId: data.fromUserId,
          callType: data.callType,
          currentStatus: callStatus.value
        })
        if (shouldIgnoreDuplicateIncomingCall({
          incomingCallId: data.callId,
          currentCallId: currentCallId.value,
          fromUserId: data.fromUserId ? String(data.fromUserId) : '',
          currentPeerId: callPeerId.value,
          currentStatus: callStatus.value
        })) return
        options.ensureReady()
        if (options.isAppRuntime && !hasNativeRtcRuntime()) {
          sendSocket('/app/signal.answer', {
            toUserId: data.fromUserId,
            accepted: false,
            callId: data.callId || currentCallId.value,
            roomId: data.roomId || currentRoomId.value
          })
          options.showCallNotice(getNativeRtcUnavailableReason())
          return
        }
        if (options.isActiveStatus()) {
          sendSocket('/app/signal.answer', {
            toUserId: data.fromUserId,
            accepted: false,
            callId: data.callId || currentCallId.value,
            roomId: data.roomId || currentRoomId.value
          })
          return
        }
        options.clearHideDialogTimer()
        pendingOffer.value = data.offer || null
        currentCallId.value = data.callId || createCallId(String(data.fromUserId || 'peer'))
        currentRoomId.value = data.roomId || currentCallId.value
        callType.value = data.callType || 'voice'
        callStatus.value = 'incoming'
        callVisible.value = true
        setCallMinimizedState(false)
        callTimer.value = 0
        connectionState.value = 'new'
        isMuted.value = false
        isCameraOff.value = false
        callPeerId.value = String(data.fromUserId || '')
        callPeerName.value = data.fromUserName || '用户'
        callPeerAvatar.value = resolveUserAvatarUrl(data.fromUserAvatar)
        isEndingCall.value = false
        // 标记本端为被叫，结束时不写聊天记录（主叫一端会写）
        callDirection.value = 'incoming'
        if (options.isAppRuntime) {
          ensureIncomingCallPage()
        } else {
          openIncomingCallDetail(data)
        }
        options.showCallNotice(callType.value === 'video' ? '视频来电' : '语音来电')
        break
      case 'answer':
        if (shouldIgnoreMismatchedSignal(data.callId, currentCallId.value)) return
        if (isEndingCall.value || callStatus.value === 'ended' || callStatus.value === 'idle') return
        options.clearCallTimeout()
        options.clearDisconnectTimer()
        if (!data.accepted) {
          options.finishCall({ message: '对方已拒绝接听', remote: true, record: true })
          return
        }
        callStatus.value = 'connecting'
        if (!options.isAppRuntime && data.answer) {
          await rtcHandleAnswer(data.answer)
        }
        options.scheduleCallTimeout()
        break
      case 'ice':
        if (shouldIgnoreMismatchedSignal(data.callId, currentCallId.value)) return
        if (!options.isAppRuntime) {
          await rtcAddIce(data.candidate)
          rtcAttachMediaRefs(getMediaRefs())
        }
        break
      case 'hangup':
        if (shouldIgnoreMismatchedSignal(data.callId, currentCallId.value)) return
        if (isEndingCall.value || callStatus.value === 'ended' || callStatus.value === 'idle') return
        // 远端挂断时，仅本端是主叫才写聊天记录（避免双端都不写或被叫一端写出导致来电方向反转）
        options.finishCall({
          message: '对方已挂断',
          remote: true,
          record: callDirection.value === 'outgoing'
        })
        break
      case 'callFailed':
        if (shouldIgnoreMismatchedSignal(data.callId, currentCallId.value)) return
        if (isEndingCall.value || callStatus.value === 'ended' || callStatus.value === 'idle') return
        options.finishCall({ message: data.message || '呼叫失败', remote: true, record: true })
        break
      default:
        break
    }
  }
