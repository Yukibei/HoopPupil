export const ACTIVE_STATUSES = ['calling', 'incoming', 'connecting', 'connected'] as const

export const CALL_TIMEOUT_MS = 30000

export type CallType = 'voice' | 'video'

export type CallStatus = 'idle' | 'calling' | 'incoming' | 'connecting' | 'connected' | 'ended'

export interface StartOutgoingCallPayload {
  type: CallType
  targetId: string
  targetName?: string
  targetAvatar?: string
}

export interface SignalMessagePayload {
  type?: string
  callId?: string
  callType?: CallType
  fromUserId?: string | number
  fromUserName?: string
  fromUserAvatar?: string
  offer?: { sdp?: string | null }
  answer?: { sdp?: string | null }
  accepted?: boolean
  candidate?: RTCIceCandidateInit
  message?: string
  roomId?: string
}

export interface CallMediaElements {
  localVideo: unknown | null
  remoteAudio: unknown | null
  remoteVideo: unknown | null
}
