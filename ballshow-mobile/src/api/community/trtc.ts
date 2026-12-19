import { request, type ApiDataResponse } from '../http'

export interface TrtcTokenRequest {
  roomId?: string
  callType?: 'voice' | 'video'
  targetUserId?: number | string
}

export interface TrtcTokenResponse {
  sdkAppId: number
  userId: string
  userSig: string
  roomId: string
  callType?: string
  targetUserId?: number | string
  expireAt: number
}

export const createTrtcToken = (payload: TrtcTokenRequest) =>
  request<ApiDataResponse<TrtcTokenResponse>, TrtcTokenRequest>({
    url: '/community/chat/trtc/token',
    method: 'POST',
    data: payload
  })
