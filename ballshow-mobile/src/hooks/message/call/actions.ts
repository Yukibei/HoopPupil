import { createRtcRoomToken } from '../../../api/community'
import {
  bindAppRtcTargets,
  enterAppRtcRoom,
  getAppRtcSessionSnapshot,
  getNativeRtcUnavailableReason,
  hasNativeRtcRuntime,
  initAppRtcEngine,
  refreshAppRtcVideoViews,
  setAppRtcAudioOutputRoute,
  setAppRtcLocalAudioMuted,
  setAppRtcSpeakerEnabled,
  setAppRtcLocalVideoMuted,
  toggleAppRtcCameraFacing
} from '../../../utils/app/appRtcCall'
import {
  buildMediaPermissionDeniedMessage,
  requestAppMediaPermissions,
  type AppMediaKind
} from '../../../utils/app/mediaAccess'
import { resolveUserAvatarUrl } from '../../../utils/media/avatar'
import {
  ensureSocketConnected,
  sendSocket,
  socketConnectStage,
  socketLastEvent
} from '../../../utils/realtime/stomp'
import { createCallId } from '../../../pages/message/support/chatCallSupport'
import {
  attachMediaRefs as rtcAttachMediaRefs,
  handleOffer as rtcHandleOffer,
  startCall as rtcStartCall,
  toggleMute as rtcToggleMute,
  toggleVideo as rtcToggleVideo
} from '../../../pages/message/support/webrtc'
import { resolveCallMediaErrorMessage, resolveRealtimeConnectErrorMessage } from './helpers'
import {
  bindCallMediaElements,
  clearCallMediaElements,
  getAppRtcTargets,
  getMediaRefs
} from './media'
import { openAppCallPage } from './navigation'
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
import type { AppRtcSelectableAudioOutput } from '../../../utils/app/appRtcCall'
import type { CallMediaElements, StartOutgoingCallPayload } from './types'
interface FinishCallOptions {
  message?: string
  remote?: boolean
  record?: boolean
}
interface CreateCallActionsOptions {
  isAppRuntime: boolean
  ensureReady: () => void
  clearHideDialogTimer: () => void
  scheduleCallTimeout: () => void
  resetCallState: () => void
  finishCall: (options?: FinishCallOptions) => void
  showCallNotice: (message: string) => void
  buildSignalSender: (targetId: string, callId: string) => (signal: {
    type: string
    sdp?: string | null
    candidate?: RTCIceCandidateInit
  }) => void
  getAuthToken: () => string
  isActiveStatus: () => boolean
  handleRtcConnectionState: (state: string) => void
}

const waitForAppCallPageMount = (delayMs = 400) =>
  new Promise<void>((resolve) => {
    setTimeout(() => resolve(), delayMs)
  })

const resolveRequiredKinds = (type: 'voice' | 'video'): AppMediaKind[] =>
  type === 'video' ? ['camera', 'microphone'] : ['microphone']

const resolveAppCallStageFallback = (stage: string, mode: 'start' | 'accept') => {
  if (stage === '创建通话房间') {
    return mode === 'start' ? '通话房间创建失败，请稍后重试' : '接听准备失败，请稍后重试'
  }
  if (stage === '初始化音视频模块') {
    return '音视频模块初始化失败，请检查插件和权限后重试'
  }
  if (stage === '打开通话页面') {
    return '通话页面打开失败，请稍后重试'
  }
  if (stage === '进入通话房间') {
    return '进入通话房间失败，请稍后重试'
  }
  if (stage === '发送通话信令') {
    return mode === 'start' ? '呼叫发送失败，请稍后重试' : '接听确认发送失败，请稍后重试'
  }
  return mode === 'start' ? '无法访问麦克风或摄像头，请检查权限' : '接听失败，请检查设备权限'
}

export const createCallActions = (options: CreateCallActionsOptions) => {
  const startOutgoingCall = async (payload: StartOutgoingCallPayload) => {
    if (!payload.targetId) {
      options.showCallNotice('当前没有可通话的联系人')
      return false
    }
    if (options.isActiveStatus()) {
      options.showCallNotice('当前已有进行中的通话')
      return false
    }
    if (options.isAppRuntime && !hasNativeRtcRuntime()) {
      options.showCallNotice(getNativeRtcUnavailableReason())
      return false
    }
    options.ensureReady()
    try {
      await ensureSocketConnected(12000, options.getAuthToken())
    } catch (error) {
      console.warn('[ballshow-mobile][call] realtime connect failed', {
        stage: socketConnectStage.value,
        event: socketLastEvent.value,
        error: (error as Error)?.message || String(error)
      })
      options.showCallNotice(resolveRealtimeConnectErrorMessage(error))
      return false
    }
    options.clearHideDialogTimer()
    pendingOffer.value = null
    currentCallId.value = createCallId(payload.targetId)
    callType.value = payload.type
    callTimer.value = 0
    connectionState.value = 'new'
    isMuted.value = false
    isCameraOff.value = false
    callPeerId.value = payload.targetId
    callPeerName.value = payload.targetName || '用户'
    callPeerAvatar.value = resolveUserAvatarUrl(payload.targetAvatar)
    isEndingCall.value = false
    // 标记本端为主叫，用于通话结束时仅主叫写聊天记录
    callDirection.value = 'outgoing'
    let currentStage = '准备通话'
    try {
      if (options.isAppRuntime) {
        const requiredKinds = resolveRequiredKinds(payload.type)
        currentStage = '申请设备权限'
        console.info('[ballshow-mobile][call]', 'startOutgoingCall:permissions:start', {
          targetId: payload.targetId,
          type: payload.type
        })
        const permissionResult = await requestAppMediaPermissions(requiredKinds)
        console.info('[ballshow-mobile][call]', 'startOutgoingCall:permissions:done', permissionResult)
        if (!permissionResult.granted) {
          throw new Error(buildMediaPermissionDeniedMessage(requiredKinds, permissionResult))
        }
        callStatus.value = 'calling'
        currentStage = '创建通话房间'
        console.info('[ballshow-mobile][call]', 'startOutgoingCall:token:start', {
          callId: currentCallId.value,
          targetId: payload.targetId
        })
        const tokenResult = (await createRtcRoomToken({
          roomId: currentCallId.value,
          callType: payload.type,
          targetUserId: payload.targetId
        })).data
        console.info('[ballshow-mobile][call]', 'startOutgoingCall:token:done', {
          roomId: tokenResult.roomId,
          userId: tokenResult.userId
        })
        currentRoomId.value = tokenResult.roomId
        currentStage = '初始化音视频模块'
        console.info('[ballshow-mobile][call]', 'startOutgoingCall:engine:init', {
          roomId: tokenResult.roomId,
          type: payload.type
        })
        await initAppRtcEngine(tokenResult, payload.type)
        console.info('[ballshow-mobile][call]', 'startOutgoingCall:engine:init:done', {
          roomId: tokenResult.roomId
        })
        console.info('[ballshow-mobile][call]', 'startOutgoingCall:page:open', {
          callId: currentCallId.value,
          roomId: currentRoomId.value,
          targetId: payload.targetId,
          type: payload.type
        })
        currentStage = '打开通话页面'
        const pageOpened = await openAppCallPage({
          callId: currentCallId.value,
          roomId: currentRoomId.value,
          type: payload.type,
          peerId: payload.targetId,
          peerName: payload.targetName || '用户',
          peerAvatar: payload.targetAvatar || '',
          direction: 'outgoing'
        })
        if (!pageOpened) {
          throw new Error('通话页面打开失败')
        }
        callVisible.value = true
        setCallMinimizedState(false)
        console.info('[ballshow-mobile][call]', 'startOutgoingCall:page:wait-mount:start', {
          roomId: currentRoomId.value,
          type: payload.type
        })
        await waitForAppCallPageMount()
        console.info('[ballshow-mobile][call]', 'startOutgoingCall:page:wait-mount:done', {
          roomId: currentRoomId.value,
          type: payload.type
        })
        currentStage = '进入通话房间'
        console.info('[ballshow-mobile][call]', 'startOutgoingCall:room:enter:start', {
          roomId: tokenResult.roomId
        })
        await enterAppRtcRoom(tokenResult, payload.type, getAppRtcTargets())
        console.info('[ballshow-mobile][call]', 'startOutgoingCall:room:enter:done', {
          roomId: tokenResult.roomId
        })
        currentStage = '发送通话信令'
        sendSocket('/app/signal.call', {
          toUserId: payload.targetId,
          callType: payload.type,
          callId: currentCallId.value,
          roomId: currentRoomId.value
        })
        console.info('[ballshow-mobile][call]', 'startOutgoingCall:signal:done', {
          callId: currentCallId.value,
          roomId: currentRoomId.value
        })
      } else {
        const sessionCallId = currentCallId.value
        await rtcStartCall(
          payload.type,
          options.buildSignalSender(payload.targetId, sessionCallId),
          getMediaRefs(),
          { onConnectionStateChange: options.handleRtcConnectionState }
        )
        rtcAttachMediaRefs(getMediaRefs())
      }
      callStatus.value = 'calling'
      callVisible.value = true
      setCallMinimizedState(false)
      options.scheduleCallTimeout()
      return true
    } catch (error) {
      console.error('[ballshow-mobile][call] startOutgoingCall failed', {
        stage: currentStage,
        error: error instanceof Error ? error.message : String(error || '')
      })
      options.resetCallState()
      options.showCallNotice(
        resolveCallMediaErrorMessage(error, resolveAppCallStageFallback(currentStage, 'start'))
      )
      return false
    }
  }
  const acceptIncomingCall = async () => {
    if (callStatus.value !== 'incoming' || !callPeerId.value) return
    if (options.isAppRuntime && !hasNativeRtcRuntime()) {
      options.finishCall({ message: getNativeRtcUnavailableReason(), remote: false })
      return
    }
    options.clearHideDialogTimer()
    callStatus.value = 'connecting'
    callVisible.value = true
    setCallMinimizedState(false)
    connectionState.value = 'new'
    isEndingCall.value = false
    let currentStage = '准备接听'
    try {
      if (options.isAppRuntime) {
        const requiredKinds = resolveRequiredKinds(callType.value)
        currentStage = '申请设备权限'
        console.info('[ballshow-mobile][call]', 'acceptIncomingCall:permissions:start', {
          peerId: callPeerId.value,
          type: callType.value
        })
        const permissionResult = await requestAppMediaPermissions(requiredKinds)
        console.info('[ballshow-mobile][call]', 'acceptIncomingCall:permissions:done', permissionResult)
        if (!permissionResult.granted) {
          throw new Error(buildMediaPermissionDeniedMessage(requiredKinds, permissionResult))
        }
        currentStage = '创建通话房间'
        console.info('[ballshow-mobile][call]', 'acceptIncomingCall:token:start', {
          callId: currentCallId.value,
          roomId: currentRoomId.value || currentCallId.value,
          peerId: callPeerId.value
        })
        const tokenResult = (await createRtcRoomToken({
          roomId: currentRoomId.value || currentCallId.value,
          callType: callType.value,
          targetUserId: callPeerId.value
        })).data
        console.info('[ballshow-mobile][call]', 'acceptIncomingCall:token:done', {
          roomId: tokenResult.roomId,
          userId: tokenResult.userId
        })
        currentRoomId.value = tokenResult.roomId
        currentStage = '初始化音视频模块'
        console.info('[ballshow-mobile][call]', 'acceptIncomingCall:engine:init', {
          roomId: tokenResult.roomId,
          type: callType.value
        })
        await initAppRtcEngine(tokenResult, callType.value)
        console.info('[ballshow-mobile][call]', 'acceptIncomingCall:engine:init:done', {
          roomId: tokenResult.roomId
        })
        currentStage = '进入通话房间'
        console.info('[ballshow-mobile][call]', 'acceptIncomingCall:room:enter:start', {
          roomId: tokenResult.roomId
        })
        await enterAppRtcRoom(tokenResult, callType.value, getAppRtcTargets())
        console.info('[ballshow-mobile][call]', 'acceptIncomingCall:room:enter:done', {
          roomId: tokenResult.roomId
        })
        currentStage = '发送通话信令'
        sendSocket('/app/signal.answer', {
          toUserId: callPeerId.value,
          accepted: true,
          callId: currentCallId.value,
          roomId: currentRoomId.value
        })
        console.info('[ballshow-mobile][call]', 'acceptIncomingCall:signal:done', {
          callId: currentCallId.value,
          roomId: currentRoomId.value
        })
      } else {
        if (!pendingOffer.value) {
          throw new Error('缺少待接听的 offer')
        }
        const sessionCallId = currentCallId.value
        await rtcHandleOffer(
          pendingOffer.value,
          callType.value,
          options.buildSignalSender(callPeerId.value, sessionCallId),
          getMediaRefs(),
          { onConnectionStateChange: options.handleRtcConnectionState }
        )
        rtcAttachMediaRefs(getMediaRefs())
        pendingOffer.value = null
      }
      options.scheduleCallTimeout()
    } catch (error) {
      console.error('[ballshow-mobile][call] acceptIncomingCall failed', {
        stage: currentStage,
        error: error instanceof Error ? error.message : String(error || '')
      })
      options.finishCall({
        message: resolveCallMediaErrorMessage(error, resolveAppCallStageFallback(currentStage, 'accept')),
        remote: false
      })
    }
  }
  const rejectIncomingCall = () => {
    if (callStatus.value !== 'incoming' || !callPeerId.value) return
    sendSocket('/app/signal.answer', {
      toUserId: callPeerId.value,
      accepted: false,
      callId: currentCallId.value,
      roomId: currentRoomId.value
    })
    options.finishCall({ message: '已拒绝来电', remote: true })
  }
  const endCurrentCall = () => {
    if (!callVisible.value || !options.isActiveStatus()) {
      options.resetCallState()
      return
    }
    // 仅主叫端在通话结束时写记录，避免被叫挂断后看起来是被叫主动发起通话
    options.finishCall({ record: callDirection.value === 'outgoing' })
  }
  const toggleCallMute = async () => {
    if (options.isAppRuntime) {
      const nextMuted = !isMuted.value
      await setAppRtcLocalAudioMuted(nextMuted)
      isMuted.value = nextMuted
      return
    }
    isMuted.value = rtcToggleMute()
  }
  const toggleCallCamera = async () => {
    if (options.isAppRuntime) {
      const nextCameraOff = !isCameraOff.value
      await setAppRtcLocalVideoMuted(nextCameraOff)
      isCameraOff.value = nextCameraOff
      return
    }
    isCameraOff.value = rtcToggleVideo()
  }
  const switchCallCameraFacing = async () => {
    if (!options.isAppRuntime || callType.value !== 'video') {
      return
    }
    console.info('[ballshow-mobile][call]', 'switchCallCameraFacing:start', {
      roomId: currentRoomId.value,
      callStatus: callStatus.value
    })
    await toggleAppRtcCameraFacing()
    await refreshAppRtcVideoViews()
    console.info('[ballshow-mobile][call]', 'switchCallCameraFacing:done', {
      usingFrontCamera: getAppRtcSessionSnapshot().usingFrontCamera
    })
  }
  const refreshCallVideoViews = async (refreshOptions: {
    rebindLocalPreview?: boolean
    rebindRemotePlayback?: boolean
  } = {}) => {
    if (!options.isAppRuntime || callType.value !== 'video') {
      return
    }
    await refreshAppRtcVideoViews(refreshOptions)
  }
  const toggleCallSpeaker = async () => {
    if (!options.isAppRuntime) {
      return
    }
    const nextSpeakerEnabled = !getAppRtcSessionSnapshot().speakerEnabled
    await setAppRtcSpeakerEnabled(nextSpeakerEnabled)
  }
  const setCallAudioOutputRoute = async (route: AppRtcSelectableAudioOutput) => {
    if (!options.isAppRuntime) {
      return
    }
    await setAppRtcAudioOutputRoute(route)
  }
  const minimizeCallPanel = () => {
    if (!callVisible.value || callStatus.value === 'ended' || callStatus.value === 'idle') return
    setCallMinimizedState(true)
  }
  const restoreCallPanel = () => {
    if (!callVisible.value) return
    setCallMinimizedState(false)
    if (options.isAppRuntime) {
      openAppCallPage({
        callId: currentCallId.value,
        roomId: currentRoomId.value,
        type: callType.value,
        peerId: callPeerId.value,
        peerName: callPeerName.value,
        peerAvatar: callPeerAvatar.value,
        direction: callStatus.value === 'incoming' ? 'incoming' : 'outgoing'
      })
      return
    }
    rtcAttachMediaRefs(getMediaRefs())
  }
  const bindMediaElements = (elements: CallMediaElements) => {
    bindCallMediaElements(elements)
    if (options.isAppRuntime) {
      if (callVisible.value && callStatus.value !== 'idle' && callStatus.value !== 'ended') {
        void bindAppRtcTargets(callType.value, getAppRtcTargets()).catch(() => undefined)
      }
      return
    }
    rtcAttachMediaRefs(getMediaRefs())
  }
  const unbindMediaElements = () => {
    clearCallMediaElements()
    if (!options.isAppRuntime) {
      rtcAttachMediaRefs(getMediaRefs())
    }
  }
  return {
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
  }
}
