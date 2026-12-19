import { request, type ApiBasicResponse, type ApiDataResponse } from '../http.js'

export interface VipStatusResponse extends ApiBasicResponse {
  vipLevel?: number
  vipTitle?: string
  vipExpireTime?: string | null
  isVipActive?: boolean
  isSeniorUser?: boolean
  seniorUserExpireTime?: string | null
}

export interface VipPlan {
  code: string
  title: string
  description: string
  vipLevel: number
  durationDays: number
  price: number | string
  badge?: string
}

export interface SubscribeVipPayload {
  planCode: string
  payChannel?: string
}

export interface SubscribeVipResult {
  orderNo?: string
  payChannel?: string
  planCode?: string
  planTitle?: string
  amount?: number | string
  paid?: boolean
  message?: string
  status?: Omit<VipStatusResponse, 'code' | 'msg'>
}

export const getVipStatus = () =>
  request<VipStatusResponse>({
    url: '/user/vip/status',
    method: 'GET'
  })

export const listVipPlans = () =>
  request<ApiDataResponse<VipPlan[]>>({
    url: '/user/vip/plans',
    method: 'GET'
  })

export const subscribeVipPlan = (payload: SubscribeVipPayload) =>
  request<ApiDataResponse<SubscribeVipResult>, SubscribeVipPayload>({
    url: '/user/vip/subscribe',
    method: 'POST',
    data: payload
  })
