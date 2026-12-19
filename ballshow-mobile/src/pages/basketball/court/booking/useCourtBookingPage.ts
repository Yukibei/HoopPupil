import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import {
  createBasketballBooking,
  getBasketballBookingAvailability,
  listBasketballBookings,
  listBasketballCourts,
  type BasketballBookingItem,
  type BasketballCourtItem
} from '../../../../api/basketballVenue.js'
import { resolveErrorMessage, formatDateTime } from '../../../../utils/format.js'
import { resolveDisplayImageUrl } from '../../../../utils/media/display.js'
import { BASKETBALL_PAGE_ROUTES } from '../../../../utils/pageRoutes.js'

interface CourtBookingQuery {
  courtId?: string
  dateKey?: string
}

interface BookingDateOption {
  key: string
  label: string
  weekday: string
  dayText: string
}

interface CourtOption {
  courtId: number
  courtName: string
  address: string
  coverImage: string
  priceLine: string
  timeLine: string
  capacityLine: string
  description: string
  phone: string
}

type SlotStatus = 'available' | 'hot' | 'few' | 'closed'

interface SlotOption {
  slotId: string
  startTime: string
  endTime: string
  available: number
  total: number
  priceLine: string
  status: SlotStatus
  statusLabel: string
}

interface BookingReceipt {
  bookingId: string
  courtName: string
  dateLabel: string
  slotLine: string
  priceLine: string
  createdText: string
  statusLabel: string
}

const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const

const padNumber = (value: number) => String(value).padStart(2, '0')

const formatDateKey = (date: Date) =>
  `${date.getFullYear()}-${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}`

const createDateOptions = (days = 7): BookingDateOption[] =>
  Array.from({ length: days }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() + index)

    return {
      key: formatDateKey(date),
      label: index === 0 ? `今天 ${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}` : index === 1 ? `明天 ${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}` : `${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}`,
      weekday: index === 0 ? '今天' : index === 1 ? '明天' : WEEKDAY_LABELS[date.getDay()],
      dayText: padNumber(date.getDate())
    }
  })

const toNumber = (value?: number | string | null) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

const normalizePreferredCourtId = (value?: string) =>
  typeof value === 'string' && /^\d+$/.test(value.trim()) ? Number(value) : null

const splitSlotTime = (value?: string) => {
  const [startTime = '', endTime = ''] = String(value || '').split('-')
  return { startTime, endTime }
}

const resolveSlotStatus = (available: number, total: number): SlotStatus => {
  if (available <= 0) {
    return 'closed'
  }

  if (available === 1) {
    return 'few'
  }

  if (total > 0 && available < total) {
    return 'hot'
  }

  return 'available'
}

const resolveSlotStatusLabel = (status: SlotStatus, available: number, total: number) => {
  if (status === 'closed') {
    return '已约满'
  }

  if (status === 'few') {
    return `余 ${available} 片`
  }

  if (status === 'hot') {
    return `余 ${available}/${total}`
  }

  return `可约 ${available}/${total}`
}

const normalizeCourtOption = (item: BasketballCourtItem): CourtOption => {
  const courtCount = toNumber(item.courtCount)
  const price = toNumber(item.price)

  return {
    courtId: toNumber(item.courtId),
    courtName: item.courtName || '未命名球馆',
    address: item.address || '地址待补充',
    coverImage: resolveDisplayImageUrl(item.coverImg),
    priceLine: `￥${price || 0}/小时`,
    timeLine: `${item.openTime || '08:00'} - ${item.closeTime || '22:00'}`,
    capacityLine: `${courtCount || 0} 片场地`,
    description: item.description || '支持训练、拼场与赛事预约',
    phone: item.phone || '电话待补充'
  }
}

const buildBookingRemark = (contactName: string, teamSize: number, remark: string) =>
  [`联系人：${contactName.trim()}`, `人数：${teamSize}`, remark.trim() ? `备注：${remark.trim()}` : '']
    .filter(Boolean)
    .join('｜')

const normalizeReceipt = (
  booking: BasketballBookingItem,
  dateOptions: BookingDateOption[],
  slot: SlotOption | null,
  court: CourtOption | undefined
): BookingReceipt => ({
  bookingId: String(booking.bookingId || ''),
  courtName: booking.courtName || court?.courtName || '当前球馆',
  dateLabel: dateOptions.find((item) => item.key === booking.bookingDate)?.label || String(booking.bookingDate || ''),
  slotLine: `${booking.startTime || '--:--'}-${booking.endTime || '--:--'}`,
  priceLine: slot?.priceLine || court?.priceLine || '￥0/小时',
  createdText: formatDateTime(booking.createTime, '刚刚提交'),
  statusLabel: booking.status === '1' ? '已确认' : booking.status === '2' ? '已取消' : booking.status === '3' ? '已完成' : '待确认'
})

export const useCourtBookingPage = () => {
  const routeCourtId = ref('')
  const loading = ref(false)
  const loadingSlots = ref(false)
  const submitting = ref(false)
  const errorMessage = ref('')
  const courtOptions = ref<CourtOption[]>([])
  const dateOptions = ref<BookingDateOption[]>(createDateOptions())
  const selectedCourtId = ref(0)
  const selectedDateKey = ref(dateOptions.value[0]?.key || '')
  const selectedSlotId = ref('')
  const slotOptions = ref<SlotOption[]>([])
  const teamSize = ref(10)
  const contactName = ref('')
  const remark = ref('')
  const bookingReceipt = ref<BookingReceipt | null>(null)

  const court = computed(() => courtOptions.value.find((item) => item.courtId === selectedCourtId.value))
  const selectedSlot = computed(() => slotOptions.value.find((item) => item.slotId === selectedSlotId.value) || null)
  const currentMonthLabel = computed(() => `${selectedDateKey.value.slice(5, 7) || padNumber(new Date().getMonth() + 1)}月`)
  const canSubmit = computed(() =>
    Boolean(court.value && selectedSlot.value && contactName.value.trim() && Number(teamSize.value) > 0)
  )

  const syncBookingReceipt = async () => {
    if (!selectedCourtId.value || !selectedSlot.value || !selectedDateKey.value) {
      bookingReceipt.value = null
      return
    }

    try {
      const response = await listBasketballBookings({
        pageNum: 1,
        pageSize: 50,
        courtId: selectedCourtId.value
      })

      const matched = response.rows.find(
        (item) =>
          String(item.bookingDate || '') === selectedDateKey.value &&
          String(item.startTime || '') === selectedSlot.value?.startTime &&
          String(item.endTime || '') === selectedSlot.value?.endTime &&
          String(item.status || '') !== '2'
      )

      bookingReceipt.value = matched ? normalizeReceipt(matched, dateOptions.value, selectedSlot.value, court.value) : null
    } catch {
      bookingReceipt.value = null
    }
  }

  const loadSlots = async (preserveSelection = false) => {
    if (!selectedCourtId.value || !selectedDateKey.value) {
      slotOptions.value = []
      selectedSlotId.value = ''
      bookingReceipt.value = null
      return
    }

    loadingSlots.value = true

    try {
      const response = await getBasketballBookingAvailability({
        courtId: selectedCourtId.value,
        date: selectedDateKey.value
      })

      const nextSlots = (response.data.slots || []).map((item) => {
        const { startTime, endTime } = splitSlotTime(item.time)
        const available = toNumber(item.available)
        const total = toNumber(item.total)
        const status = resolveSlotStatus(available, total)

        return {
          slotId: `${startTime}-${endTime}`,
          startTime,
          endTime,
          available,
          total,
          priceLine: court.value?.priceLine || '￥0/小时',
          status,
          statusLabel: resolveSlotStatusLabel(status, available, total)
        }
      })

      slotOptions.value = nextSlots
      const nextSelected =
        nextSlots.find((item) => item.slotId === selectedSlotId.value && (preserveSelection || item.status !== 'closed'))?.slotId ||
        nextSlots.find((item) => item.status !== 'closed')?.slotId ||
        nextSlots[0]?.slotId ||
        ''

      selectedSlotId.value = nextSelected
      await syncBookingReceipt()
      errorMessage.value = ''
    } catch (error) {
      slotOptions.value = []
      selectedSlotId.value = ''
      bookingReceipt.value = null
      errorMessage.value = resolveErrorMessage(error, '实时库存同步失败，请稍后重试')
      uni.showToast({ title: errorMessage.value, icon: 'none' })
    } finally {
      loadingSlots.value = false
    }
  }

  const loadCourts = async (preferredCourtId: number | null) => {
    loading.value = true

    try {
      const response = await listBasketballCourts({
        pageNum: 1,
        pageSize: 20,
        status: '0'
      })

      const nextCourts = response.rows.map(normalizeCourtOption).filter((item) => item.courtId > 0)

      if (!nextCourts.length) {
        throw new Error('当前暂无可预约球馆')
      }

      courtOptions.value = nextCourts
      selectedCourtId.value =
        nextCourts.find((item) => item.courtId === preferredCourtId)?.courtId || nextCourts[0].courtId
      errorMessage.value = ''
      await loadSlots()
    } catch (error) {
      courtOptions.value = []
      selectedCourtId.value = 0
      slotOptions.value = []
      selectedSlotId.value = ''
      bookingReceipt.value = null
      errorMessage.value = resolveErrorMessage(error, '球馆信息加载失败，请稍后重试')
    } finally {
      loading.value = false
    }
  }

  const selectCourt = async (courtId: number) => {
    if (!courtId || courtId === selectedCourtId.value) {
      return
    }

    selectedCourtId.value = courtId
    selectedSlotId.value = ''
    bookingReceipt.value = null
    await loadSlots()
  }

  const selectDate = async (dateKey: string) => {
    if (!dateKey || dateKey === selectedDateKey.value) {
      return
    }

    selectedDateKey.value = dateKey
    selectedSlotId.value = ''
    bookingReceipt.value = null
    await loadSlots()
  }

  const selectSlot = async (slotId: string) => {
    const targetSlot = slotOptions.value.find((item) => item.slotId === slotId)

    if (!targetSlot || targetSlot.status === 'closed') {
      return
    }

    selectedSlotId.value = slotId
    await syncBookingReceipt()
  }

  const submitBooking = async () => {
    if (!canSubmit.value || !selectedSlot.value) {
      uni.showToast({ title: '请先补全预约信息', icon: 'none' })
      return
    }

    submitting.value = true

    try {
      await createBasketballBooking({
        courtId: selectedCourtId.value,
        bookingDate: selectedDateKey.value,
        startTime: selectedSlot.value.startTime,
        endTime: selectedSlot.value.endTime,
        remark: buildBookingRemark(contactName.value, Number(teamSize.value) || 0, remark.value)
      })

      await loadSlots(true)
      uni.showToast({ title: '预约已提交', icon: 'success' })
    } catch (error) {
      uni.showToast({ title: resolveErrorMessage(error, '预约提交失败'), icon: 'none' })
    } finally {
      submitting.value = false
    }
  }

  const openCourtDetail = () => {
    if (getCurrentPages().length > 1) {
      uni.navigateBack({ delta: 1 })
      return
    }

    uni.reLaunch({ url: BASKETBALL_PAGE_ROUTES.courtList })
  }

  onLoad((query) => {
    const nextQuery = query as CourtBookingQuery
    routeCourtId.value = String(nextQuery.courtId || '')
    selectedDateKey.value =
      dateOptions.value.find((item) => item.key === String(nextQuery.dateKey || ''))?.key || dateOptions.value[0]?.key || ''

    void loadCourts(normalizePreferredCourtId(routeCourtId.value))
  })

  return {
    loading,
    loadingSlots,
    submitting,
    errorMessage,
    selectedCourtId,
    selectedDateKey,
    selectedSlotId,
    teamSize,
    contactName,
    remark,
    bookingReceipt,
    court,
    courtOptions,
    dateOptions,
    slotOptions,
    selectedSlot,
    currentMonthLabel,
    canSubmit,
    selectCourt,
    selectDate,
    selectSlot,
    submitBooking,
    openCourtDetail
  }
}
