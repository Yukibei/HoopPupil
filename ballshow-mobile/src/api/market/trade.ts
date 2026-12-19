import {
  request,
  type ApiBasicResponse,
  type ApiDataResponse,
  type ApiPagedResponse
} from '../http'

export interface MarketTrade {
  tradeId?: number | string
  shoeId?: number | string
  shoeName?: string
  coverImg?: string
  brand?: string
  size?: string
  condition?: string
  tradeType?: string
  buyerId?: number | string
  sellerId?: number | string
  price?: number | string
  status?: string
  orderNo?: string
  payChannel?: string
  payTime?: string
  expireTime?: string
  shipNo?: string
  address?: string
  createTime?: string
}

export interface MarketTradeListQuery {
  pageNum?: number
  pageSize?: number
}

export interface CreateMarketTradePayload {
  shoeId: number | string
  payChannel?: string
  address?: string
}

export interface UpdateMarketTradeStatusPayload {
  tradeId: number | string
  action: 'cancel' | 'ship' | 'confirm'
  shipNo?: string
}

export interface PrepareTradePaymentPayload {
  tradeId: number | string
  payChannel?: string
}

export interface MarketTradePaymentStatus {
  tradeId?: number | string
  orderNo?: string
  tradeStatus?: string
  orderStatus?: number | string
  payChannel?: string
  payTime?: string
  expireTime?: string
  amount?: number | string
  address?: string
  paid?: boolean
  message?: string
}

export interface MarketTradeRefund {
  refundId?: number | string
  tradeId?: number | string
  orderNo?: string
  buyerId?: number | string
  sellerId?: number | string
  amount?: number | string
  reason?: string
  status?: string
  auditRemark?: string
  auditTime?: string
  refundTime?: string
  shoeName?: string
  tradeStatus?: string
  createTime?: string
}

export interface MarketTradeRefundListQuery {
  pageNum?: number
  pageSize?: number
  tradeId?: number | string
}

export interface ApplyTradeRefundPayload {
  tradeId: number | string
  reason: string
}

export interface AuditTradeRefundPayload {
  refundId: number | string
  action: 'approve' | 'reject'
  auditRemark?: string
}

export interface MarketTradeTokenResult extends ApiBasicResponse {
  token?: string
}

export const getMarketTradeToken = () =>
  request<MarketTradeTokenResult>({
    url: '/market/shoe/trade/token',
    method: 'GET'
  })

export const createMarketTrade = (
  payload: CreateMarketTradePayload,
  idempotentToken?: string
) =>
  request<ApiDataResponse<MarketTrade>, CreateMarketTradePayload>({
    url: '/market/shoe/trade',
    method: 'POST',
    data: payload,
    header: idempotentToken ? { 'X-Idempotent-Token': idempotentToken } : undefined
  })

export const listMyMarketTrades = (query: MarketTradeListQuery) =>
  request<ApiPagedResponse<MarketTrade>, MarketTradeListQuery>({
    url: '/market/shoe/trade/list',
    method: 'GET',
    data: query
  })

export const updateMarketTradeStatus = (payload: UpdateMarketTradeStatusPayload) =>
  request<ApiBasicResponse, UpdateMarketTradeStatusPayload>({
    url: '/market/shoe/trade/status',
    method: 'PUT',
    data: payload
  })

export const prepareTradePayment = (payload: PrepareTradePaymentPayload) =>
  request<ApiDataResponse<MarketTradePaymentStatus>, PrepareTradePaymentPayload>({
    url: '/market/trade/pay',
    method: 'POST',
    data: payload
  })

export const queryTradePaymentStatus = (tradeId: number | string) =>
  request<ApiDataResponse<MarketTradePaymentStatus>, { tradeId: number | string }>({
    url: '/market/trade/pay/status',
    method: 'GET',
    data: { tradeId }
  })

export const applyTradeRefund = (payload: ApplyTradeRefundPayload) =>
  request<ApiDataResponse<MarketTradeRefund>, ApplyTradeRefundPayload>({
    url: '/market/trade/refund',
    method: 'POST',
    data: payload
  })

export const listTradeRefunds = (query: MarketTradeRefundListQuery) =>
  request<ApiPagedResponse<MarketTradeRefund>, MarketTradeRefundListQuery>({
    url: '/market/trade/refund/list',
    method: 'GET',
    data: query
  })

export const auditTradeRefund = (payload: AuditTradeRefundPayload) =>
  request<ApiBasicResponse, AuditTradeRefundPayload>({
    url: '/market/trade/refund/audit',
    method: 'PUT',
    data: payload
  })
