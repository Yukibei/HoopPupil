import { ref } from 'vue'

type CallType = 'voice' | 'video'
type CallStatus = 'idle' | 'calling' | 'incoming' | 'connecting' | 'connected' | 'ended'

const callVisible = ref(false)
const callType = ref<CallType>('voice')
const callStatus = ref<CallStatus>('idle')
const callTimer = ref(0)
const isMuted = ref(false)
const isCameraOff = ref(false)
const callMinimized = ref(false)
const callPeerName = ref('')
const callPeerAvatar = ref('')

export const useChatCallControllerFallback = () => ({
  callVisible,
  callType,
  callStatus,
  callTimer,
  isMuted,
  isCameraOff,
  callMinimized,
  callPeerName,
  callPeerAvatar,
  bindMediaElements: (_elements: unknown) => undefined,
  unbindMediaElements: () => undefined,
  ensureReady: () => undefined,
  destroyCallCenter: () => undefined,
  startOutgoingCall: async (_payload: unknown) => false,
  acceptIncomingCall: async () => false,
  rejectIncomingCall: () => undefined,
  endCurrentCall: () => undefined,
  toggleCallMute: () => undefined,
  toggleCallCamera: () => undefined,
  switchCallCameraFacing: () => undefined,
  toggleCallSpeaker: () => undefined,
  setCallAudioOutputRoute: (_route: unknown) => undefined,
  minimizeCallPanel: () => undefined,
  refreshCallVideoViews: () => undefined,
  restoreCallPanel: () => undefined
})
