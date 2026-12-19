import { BASKETBALL_COURT_DATA } from './court-data.js'
import type {
  BasketballCourt,
  BasketballCourtBookingDraft,
  BasketballCourtCard,
  BasketballCourtDatePlanView,
  BasketballCourtFilter
} from './court-types.js'

const SLOT_STATUS_LABEL_MAP = {
  available: '可约',
  hot: '热门',
  few: '紧张',
  closed: '已结束'
} as const

const toPriceText = (price: number) => `¥${price} 起 / 小时`

const buildCourtCard = (court: BasketballCourt): BasketballCourtCard => ({
  courtId: court.courtId,
  courtName: court.courtName,
  districtLine: `${court.district} / ${court.area}`,
  intro: court.intro,
  distanceText: court.distanceText,
  ratingText: court.ratingText,
  priceText: toPriceText(court.priceFrom),
  tagList: court.tagList,
  coverImage: court.coverImage,
  availableSlotCount: court.datePlans.flatMap((item) => item.slots).filter((item) => item.status !== 'closed').length
})

export const listBasketballCourtDistricts = () =>
  Array.from(new Set(BASKETBALL_COURT_DATA.map((item) => item.district)))

export const getDefaultBasketballCourtId = () => BASKETBALL_COURT_DATA[0]?.courtId || ''

export const getBasketballCourtById = (courtId?: string) =>
  BASKETBALL_COURT_DATA.find((item) => item.courtId === courtId)

export const listBasketballCourtCards = (filter: BasketballCourtFilter = {}) => {
  const keyword = (filter.keyword || '').trim().toLowerCase()

  return BASKETBALL_COURT_DATA.filter((court) => {
    const matchesKeyword =
      !keyword ||
      [court.courtName, court.district, court.area, court.intro, court.tagList.join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(keyword)
    const matchesDistrict = !filter.district || filter.district === 'all' || court.district === filter.district
    const matchesSurface =
      !filter.surfaceType || filter.surfaceType === 'all' || court.surfaceType === filter.surfaceType
    const matchesAvailability =
      !filter.availableOnly ||
      court.datePlans.some((plan) => plan.slots.some((slot) => slot.status !== 'closed'))

    return matchesKeyword && matchesDistrict && matchesSurface && matchesAvailability
  }).map(buildCourtCard)
}

export const listBasketballCourtDateOptions = (courtId?: string) =>
  getBasketballCourtById(courtId)?.datePlans.map((item) => ({
    key: item.dateKey,
    label: item.label
  })) || []

export const getBasketballCourtDatePlan = (courtId?: string, dateKey?: string): BasketballCourtDatePlanView | undefined => {
  const court = getBasketballCourtById(courtId)
  if (!court) {
    return undefined
  }

  const matchedPlan = court.datePlans.find((item) => item.dateKey === dateKey)
  const fallbackPlan = court.datePlans[0]
  const plan = matchedPlan || fallbackPlan
  if (!plan) {
    return undefined
  }

  return {
    ...plan,
    slots: plan.slots.map((slot) => ({
      ...slot,
      statusLabel: SLOT_STATUS_LABEL_MAP[slot.status]
    }))
  }
}

export const buildBasketballCourtBookingDraft = (payload: {
  courtId?: string
  dateKey?: string
  slotId?: string
  teamSize?: number
  contactName?: string
}): BasketballCourtBookingDraft => {
  const court = getBasketballCourtById(payload.courtId)
  const plan = getBasketballCourtDatePlan(payload.courtId, payload.dateKey)
  const slot = plan?.slots.find((item) => item.slotId === payload.slotId) || plan?.slots[0]
  const teamSize = payload.teamSize || 0

  return {
    courtId: court?.courtId || '',
    courtLine: court ? `${court.courtName} / ${court.district} / ${court.area}` : '未选择球场',
    priceLine: slot ? `预计费用 ¥${slot.price} / ${slot.durationHours} 小时` : '请选择预约时段',
    contactLine: `联系人：${payload.contactName || '待填写'}`,
    summaryCards: [
      { label: '预约日期', value: plan?.label || '未选择' },
      { label: '预约时段', value: slot ? `${slot.startTime}-${slot.endTime}` : '未选择' },
      { label: '参训人数', value: teamSize > 0 ? `${teamSize} 人` : '待填写' }
    ]
  }
}
