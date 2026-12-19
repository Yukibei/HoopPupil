import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import {
  getBasketballCourtById,
  getBasketballCourtDatePlan,
  listBasketballCourtDateOptions
} from '../court-directory.js'

interface CourtDetailQuery {
  courtId?: string
}

export const useCourtDetailPage = () => {
  const courtId = ref('')
  const selectedDateKey = ref('')
  const errorMessage = ref('')

  const court = computed(() => getBasketballCourtById(courtId.value))
  const dateOptions = computed(() => listBasketballCourtDateOptions(courtId.value))
  const datePlan = computed(() => getBasketballCourtDatePlan(courtId.value, selectedDateKey.value))
  const summaryCards = computed(() =>
    court.value
      ? [
          { label: '起订价格', value: `￥${court.value.priceFrom}` },
          { label: '营业时间', value: court.value.openHours },
          { label: '综合评分', value: court.value.ratingText }
        ]
      : []
  )

  const initialize = (query: CourtDetailQuery = {}) => {
    courtId.value = String(query.courtId || '')
    if (!court.value) {
      errorMessage.value = '未找到对应球场'
      return
    }

    selectedDateKey.value = dateOptions.value[0]?.key || ''
    errorMessage.value = ''
  }

  const selectDate = (dateKey: string) => {
    selectedDateKey.value = dateKey
  }

  onLoad((query) => {
    initialize(query as CourtDetailQuery)
  })

  return {
    courtId,
    selectedDateKey,
    errorMessage,
    court,
    dateOptions,
    datePlan,
    summaryCards,
    selectDate
  }
}
