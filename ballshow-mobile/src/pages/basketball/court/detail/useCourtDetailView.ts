import { computed, type ComputedRef } from 'vue'
import type { BasketballCourt, BasketballCourtDatePlanView } from '../court-types'
import { courtDetailReviewLocalAvatars } from '../../../../utils/media/localGallery'

type CourtFeatureIcon = 'floor' | 'light' | 'shower' | 'parking' | 'cool' | 'court'

interface CourtFeatureCard {
  icon: CourtFeatureIcon
  label: string
}

interface CourtReviewCard {
  id: string
  author: string
  timeText: string
  content: string
  avatarUrl: string
}

const REVIEW_AVATARS = [
  courtDetailReviewLocalAvatars[0],
  courtDetailReviewLocalAvatars[1],
  courtDetailReviewLocalAvatars[2],
  courtDetailReviewLocalAvatars[3]
]

const FEATURE_TOKENS: Array<{ keyword: string; label: string; icon: CourtFeatureIcon }> = [
  { keyword: '木地板', label: '专业木地板', icon: 'floor' },
  { keyword: '灯', label: 'NBA 级灯光', icon: 'light' },
  { keyword: '淋浴', label: '淋浴间', icon: 'shower' },
  { keyword: '停车', label: '停车便利', icon: 'parking' },
  { keyword: '空调', label: '中央空调', icon: 'cool' },
  { keyword: '联赛', label: '联赛级场地', icon: 'court' }
]

const pickFeatureCards = (court?: BasketballCourt): CourtFeatureCard[] => {
  if (!court) {
    return []
  }

  const source = [...court.tagList, ...court.amenityList, ...court.highlightList]
  const cards: CourtFeatureCard[] = []

  FEATURE_TOKENS.forEach((token) => {
    if (source.some((item) => item.includes(token.keyword)) && !cards.some((item) => item.label === token.label)) {
      cards.push({ icon: token.icon, label: token.label })
    }
  })

  if (!cards.length) {
    cards.push({ icon: 'court', label: court.courtTypeLabel })
  }

  return cards.slice(0, 5)
}

const buildReviews = (court?: BasketballCourt): CourtReviewCard[] => {
  if (!court) {
    return []
  }

  return [
    {
      id: `${court.courtId}-review-1`,
      author: '王小伟',
      timeText: '2 小时前',
      content: `${court.intro}${court.highlightList[0] ? ` 我最喜欢的是 ${court.highlightList[0]}。` : ''}`,
      avatarUrl: REVIEW_AVATARS[0]
    },
    {
      id: `${court.courtId}-review-2`,
      author: 'Liya Baller',
      timeText: '昨天',
      content: `${court.amenityList[0] ? `${court.amenityList[0]}很方便，` : ''}${court.rules[0] ? `${court.rules[0]}，` : ''}整体打起来很顺。`,
      avatarUrl: REVIEW_AVATARS[1]
    }
  ]
}

const buildHeatColumns = (plan?: BasketballCourtDatePlanView) => {
  const base = [0.24, 0.2, 0.34, 0.56, 0.72, 1, 0.84, 0.58, 0.38, 0.22]

  if (!plan?.slots.length) {
    return base.map((height, index) => ({ height, highlight: index === 5 }))
  }

  const levels = [...base]
  const hourAnchors = [9, 11, 13, 15, 17, 18, 19, 20, 21, 22]
  const getLevel = (status: BasketballCourtDatePlanView['slots'][number]['status']) =>
    status === 'hot' ? 1 : status === 'few' ? 0.88 : status === 'available' ? 0.68 : 0.3

  plan.slots.forEach((slot) => {
    const slotHour = Number(slot.startTime.split(':')[0] || 0)
    const index = hourAnchors.findIndex((hour) => hour >= slotHour)
    const target = index === -1 ? hourAnchors.length - 1 : index
    levels[target] = Math.max(levels[target], getLevel(slot.status))
  })

  const peak = levels.reduce((best, value, index, list) => (value > list[best] ? index : best), 0)
  return levels.map((height, index) => ({ height, highlight: index === peak }))
}

export const useCourtDetailView = ({
  court,
  datePlan,
  selectedDateLabel,
  availableSlotCount
}: {
  court: ComputedRef<BasketballCourt | undefined>
  datePlan: ComputedRef<BasketballCourtDatePlanView | undefined>
  selectedDateLabel: ComputedRef<string>
  availableSlotCount: ComputedRef<number>
}) => {
  const infoStrip = computed(() => {
    if (!court.value) {
      return []
    }

    return [
      { label: '营业时间', value: court.value.openHours },
      { label: '价格区间', value: `¥${court.value.priceFrom}/小时起` },
      { label: '预约状态', value: availableSlotCount.value ? `${availableSlotCount.value} 片时段可约` : '当前较满' }
    ]
  })

  const featureCards = computed(() => pickFeatureCards(court.value))
  const reviews = computed(() => buildReviews(court.value))
  const avatarStack = computed(() => [...reviews.value.map((item) => item.avatarUrl), REVIEW_AVATARS[2], REVIEW_AVATARS[3]].slice(0, 4))
  const heatColumns = computed(() => buildHeatColumns(datePlan.value))
  const peakLabel = computed(() => {
    const hotSlot = datePlan.value?.slots.find((item) => item.status === 'hot') || datePlan.value?.slots[0]
    return hotSlot ? `${hotSlot.startTime}` : '18:00'
  })
  const stickySummary = computed(() => {
    if (!court.value) {
      return ''
    }

    return `${selectedDateLabel.value} · ${availableSlotCount.value || 0} 个时段可约`
  })

  return {
    infoStrip,
    featureCards,
    reviews,
    avatarStack,
    heatColumns,
    peakLabel,
    stickySummary
  }
}
