export type BasketballCourtSurfaceType = 'indoor' | 'outdoor'

export type BasketballCourtSlotStatus = 'available' | 'hot' | 'few' | 'closed'

export interface BasketballCourtSlot {
  slotId: string
  startTime: string
  endTime: string
  durationHours: number
  price: number
  status: BasketballCourtSlotStatus
  remainingText: string
}

export interface BasketballCourtDatePlan {
  dateKey: string
  label: string
  slots: BasketballCourtSlot[]
}

export interface BasketballCourt {
  courtId: string
  courtName: string
  district: string
  area: string
  surfaceType: BasketballCourtSurfaceType
  courtTypeLabel: string
  address: string
  distanceText: string
  ratingText: string
  openHours: string
  priceFrom: number
  tagList: string[]
  amenityList: string[]
  parkingText: string
  coverImage: string
  gallery: string[]
  intro: string
  highlightList: string[]
  rules: string[]
  datePlans: BasketballCourtDatePlan[]
}

export interface BasketballCourtCard {
  courtId: string
  courtName: string
  districtLine: string
  intro: string
  distanceText: string
  ratingText: string
  priceText: string
  tagList: string[]
  coverImage: string
  availableSlotCount: number
}

export interface BasketballCourtFilter {
  keyword?: string
  district?: string
  surfaceType?: BasketballCourtSurfaceType | 'all'
  availableOnly?: boolean
}

export interface BasketballCourtBookingDraft {
  courtId: string
  courtLine: string
  priceLine: string
  contactLine: string
  summaryCards: Array<{
    label: string
    value: string
  }>
}

export interface BasketballCourtSlotView extends BasketballCourtSlot {
  statusLabel: string
}

export interface BasketballCourtDatePlanView {
  dateKey: string
  label: string
  slots: BasketballCourtSlotView[]
}
