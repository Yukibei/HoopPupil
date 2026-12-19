import { formatDateTime } from '../../../../utils/format'

export interface CourtBookingRecord {
  bookingId: string
  courtId: string
  dateKey: string
  dateLabel: string
  slotId: string
  slotLine: string
  courtLine: string
  priceLine: string
  contactName: string
  teamSize: number
  remark: string
  createdAt: string
  createdText: string
  statusLabel: string
}

interface SaveCourtBookingRecordPayload {
  courtId: string
  dateKey: string
  dateLabel: string
  slotId: string
  slotLine: string
  courtLine: string
  priceLine: string
  contactName: string
  teamSize: number
  remark: string
}

const STORAGE_KEY = 'BallShow-Mobile-Court-Bookings'

const readCourtBookings = (): CourtBookingRecord[] => {
  const stored = uni.getStorageSync(STORAGE_KEY) as CourtBookingRecord[] | undefined
  return Array.isArray(stored) ? stored : []
}

const writeCourtBookings = (records: CourtBookingRecord[]) => {
  uni.setStorageSync(STORAGE_KEY, records)
}

const createBookingId = () => `BK${Date.now().toString().slice(-10)}`

export const findCourtBookingRecord = (payload: {
  courtId: string
  dateKey: string
  slotId: string
}): CourtBookingRecord | null =>
  readCourtBookings().find(
    (item) =>
      item.courtId === payload.courtId &&
      item.dateKey === payload.dateKey &&
      item.slotId === payload.slotId
  ) || null

export const saveCourtBookingRecord = (payload: SaveCourtBookingRecordPayload): CourtBookingRecord => {
  const record: CourtBookingRecord = {
    bookingId: createBookingId(),
    courtId: payload.courtId,
    dateKey: payload.dateKey,
    dateLabel: payload.dateLabel,
    slotId: payload.slotId,
    slotLine: payload.slotLine,
    courtLine: payload.courtLine,
    priceLine: payload.priceLine,
    contactName: payload.contactName,
    teamSize: payload.teamSize,
    remark: payload.remark,
    createdAt: new Date().toISOString(),
    createdText: formatDateTime(new Date().toISOString()),
    statusLabel: '已登记'
  }

  writeCourtBookings([record, ...readCourtBookings()].slice(0, 20))
  return record
}
