import { ref } from 'vue'
import type { CallMediaElements, CallStatus, CallType } from './types'

const CALL_MINIMIZED_CHANNEL = 'ballshow:call:minimized'
const CALL_MINIMIZED_STORAGE_KEY = 'ballshow:call:minimized'

export const callVisible = ref(false)
export const callType = ref<CallType>('voice')
export const callStatus = ref<CallStatus>('idle')
export const callTimer = ref(0)
export const connectionState = ref('new')
export const isMuted = ref(false)
export const isCameraOff = ref(false)
export const callMinimized = ref(false)
export const callPeerId = ref('')
export const callPeerName = ref('')
export const callPeerAvatar = ref('')
export const currentCallId = ref('')
export const currentRoomId = ref('')
export const pendingOffer = ref<{ sdp?: string | null } | null>(null)
export const isEndingCall = ref(false)
// 通话方向：'outgoing'=本端主叫；'incoming'=本端被叫；''=空
// 用于决定通话结束时哪一端写聊天记录（仅主叫写），避免被叫挂断时
// 看起来是被叫主动发起通话。
export const callDirection = ref<'outgoing' | 'incoming' | ''>('')

const createEmptyMediaElements = (): CallMediaElements => ({
  localVideo: null,
  remoteAudio: null,
  remoteVideo: null
})

let mediaElements = createEmptyMediaElements()

export const getCallMediaElements = () => mediaElements

export const setCallMediaElements = (elements: CallMediaElements) => {
  mediaElements = elements
}

const getUniBus = () => {
  if (typeof uni === 'undefined') {
    return null
  }
  return uni
}

export const setCallMinimizedState = (value: boolean) => {
  callMinimized.value = value

  try {
    getUniBus()?.setStorageSync(CALL_MINIMIZED_STORAGE_KEY, value ? '1' : '0')
  } catch {
    // ignore storage sync errors
  }

  getUniBus()?.$emit(CALL_MINIMIZED_CHANNEL, value)
}

export const syncCallMinimizedState = () => {
  try {
    const cached = getUniBus()?.getStorageSync(CALL_MINIMIZED_STORAGE_KEY)
    callMinimized.value = cached === '1'
  } catch {
    callMinimized.value = false
  }
  return callMinimized.value
}

export const addCallMinimizedStateListener = (listener: (value: boolean) => void) => {
  const bus = getUniBus()
  if (!bus) {
    return () => undefined
  }

  const wrapped = (value: boolean) => listener(Boolean(value))
  bus.$on(CALL_MINIMIZED_CHANNEL, wrapped)
  return () => bus.$off(CALL_MINIMIZED_CHANNEL, wrapped)
}

export const resetCallViewState = () => {
  connectionState.value = 'new'
  callVisible.value = false
  setCallMinimizedState(false)
  callType.value = 'voice'
  callStatus.value = 'idle'
  callTimer.value = 0
  isMuted.value = false
  isCameraOff.value = false
  callPeerId.value = ''
  callPeerName.value = ''
  callPeerAvatar.value = ''
  callDirection.value = ''
}

export const resetCallSessionState = () => {
  currentCallId.value = ''
  currentRoomId.value = ''
  pendingOffer.value = null
  isEndingCall.value = false
}
