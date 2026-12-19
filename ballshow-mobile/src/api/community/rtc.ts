import { request, type ApiDataResponse } from '../http'

export interface RtcRoomTokenRequest {
  roomId?: string
  callType?: 'voice' | 'video'
  targetUserId?: number | string
}

export interface RtcRoomTokenResponse {
  provider?: string
  appId?: number | string
  userId: string
  token: string
  roomId: string
  callType?: string
  targetUserId?: number | string
  expireAt: number
}

export const createRtcRoomToken = (payload: RtcRoomTokenRequest) =>
  request<ApiDataResponse<RtcRoomTokenResponse>, RtcRoomTokenRequest>({
    url: '/community/chat/rtc/token',
    method: 'POST',
    data: payload
  })
