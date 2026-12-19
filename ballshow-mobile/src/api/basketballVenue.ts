import { request, type ApiBasicResponse, type ApiDataResponse, type ApiPagedResponse } from './http.js'

export interface BasketballCourtItem {
  courtId?: number | string
  courtName?: string
  address?: string
  courtCount?: number | string
  openTime?: string
  closeTime?: string
  price?: number | string
  coverImg?: string
  phone?: string
  description?: string
  status?: string
}

export interface BasketballCourtQuery {
  pageNum?: number
  pageSize?: number
  status?: string
}

export interface BasketballBookingSlot {
  time?: string
  available?: number | string
  total?: number | string
}

export interface BasketballBookingAvailability {
  courtId?: number | string
  date?: string
  courtCount?: number | string
  slots?: BasketballBookingSlot[]
}

export interface BasketballBookingAvailabilityQuery {
  courtId: number | string
  date: string
}

export interface BasketballBookingPayload {
  courtId: number | string
  bookingDate: string
  startTime: string
  endTime: string
  remark?: string
}

export interface BasketballBookingItem {
  bookingId?: number | string
  courtId?: number | string
  courtName?: string
  bookingDate?: string
  startTime?: string
  endTime?: string
  status?: string
  remark?: string
  createTime?: string
}

export interface BasketballBookingQuery {
  pageNum?: number
  pageSize?: number
  courtId?: number | string
  status?: string
}

export const listBasketballCourts = (query: BasketballCourtQuery) =>
  request<ApiPagedResponse<BasketballCourtItem>, BasketballCourtQuery>({
    url: '/basketball/court/list',
    method: 'GET',
    data: query
  })

export const getBasketballCourt = (courtId: number | string) =>
  request<ApiDataResponse<BasketballCourtItem>>({
    url: `/basketball/court/${courtId}`,
    method: 'GET'
  })

export const getBasketballBookingAvailability = (query: BasketballBookingAvailabilityQuery) =>
  request<ApiDataResponse<BasketballBookingAvailability>, BasketballBookingAvailabilityQuery>({
    url: '/basketball/booking/available',
    method: 'GET',
    data: query
  })

export const createBasketballBooking = (payload: BasketballBookingPayload) =>
  request<ApiBasicResponse, BasketballBookingPayload>({
    url: '/basketball/booking',
    method: 'POST',
    data: payload
  })

export const listBasketballBookings = (query: BasketballBookingQuery) =>
  request<ApiPagedResponse<BasketballBookingItem>, BasketballBookingQuery>({
    url: '/basketball/booking/list',
    method: 'GET',
    data: query
  })

export const cancelBasketballBooking = (bookingId: number | string) =>
  request<ApiBasicResponse>({
    url: `/basketball/booking/cancel/${bookingId}`,
    method: 'PUT'
  })
