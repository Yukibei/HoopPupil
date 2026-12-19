import {
  buildBasketballCourtBookingDraft,
  getBasketballCourtById,
  getBasketballCourtDatePlan,
  listBasketballCourtCards
} from '../../src/pages/basketball/court/court-directory.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const cards = listBasketballCourtCards({
    keyword: '星环',
    district: '浦东新区',
    surfaceType: 'indoor'
  })

  assertEqual(cards.length, 1, 'court list should filter by keyword + district + type')
  assertEqual(cards[0]?.courtId, 'court-pudong-starloop', 'court list should keep matched court')
  assertEqual(cards[0]?.priceText, '￥180 起 / 小时', 'court card should expose price text')
  assertEqual(cards[0]?.tagList[0], '室内全场', 'court card should expose tag list')

  const court = getBasketballCourtById('court-pudong-starloop')
  assertEqual(court?.courtName, '星环训练中心', 'detail should locate court by id')

  const plan = getBasketballCourtDatePlan('court-pudong-starloop', 'today')
  assertEqual(plan?.slots.length, 4, 'date plan should expose slots for selected day')
  assertEqual(plan?.slots[1]?.slotId, 'sl-today-2030', 'date plan should preserve slot order')
  assertEqual(plan?.slots[1]?.statusLabel, '热门', 'date plan should expose slot status')

  const draft = buildBasketballCourtBookingDraft({
    courtId: 'court-pudong-starloop',
    dateKey: 'tomorrow',
    slotId: 'sl-tomorrow-1930',
    teamSize: 10,
    contactName: '王教练'
  })

  assertEqual(draft.summaryCards[0]?.value, '明天', 'booking draft should expose selected date')
  assertEqual(draft.summaryCards[1]?.value, '19:30-21:00', 'booking draft should expose selected slot')
  assertEqual(draft.summaryCards[2]?.value, '10 人', 'booking draft should expose team size')
  assertEqual(draft.courtLine, '星环训练中心 / 浦东新区 · 张江', 'booking draft should expose court line')
  assertEqual(draft.priceLine, '预计费用 ￥260 / 1.5 小时', 'booking draft should expose booking price')
  assertEqual(draft.contactLine, '联系人：王教练', 'booking draft should expose contact line')

  console.log('Basketball court page tests passed.')
}

run()
