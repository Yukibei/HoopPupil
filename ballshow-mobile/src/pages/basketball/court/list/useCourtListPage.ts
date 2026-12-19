import { computed, ref } from 'vue'
import { listBasketballCourtCards, listBasketballCourtDistricts } from '../court-directory.js'
import type { BasketballCourtSurfaceType } from '../court-types.js'

export const useCourtListPage = () => {
  const keyword = ref('')
  const selectedDistrict = ref<'all' | string>('all')
  const selectedSurface = ref<'all' | BasketballCourtSurfaceType>('all')
  const availableOnly = ref(true)

  const districtOptions = ['all', ...listBasketballCourtDistricts()]
  const surfaceOptions: Array<'all' | BasketballCourtSurfaceType> = ['all', 'indoor', 'outdoor']

  const courts = computed(() =>
    listBasketballCourtCards({
      keyword: keyword.value,
      district: selectedDistrict.value,
      surfaceType: selectedSurface.value,
      availableOnly: availableOnly.value
    })
  )

  const summaryCards = computed(() => {
    const total = courts.value.length
    const availableCount = courts.value.filter((item) => item.availableSlotCount > 0).length
    const indoorCount = courts.value.filter((item) => item.tagList.includes('室内全场') || item.tagList.includes('室内半场')).length

    return [
      { label: '可浏览场馆', value: String(total) },
      { label: '当前可约', value: String(availableCount) },
      { label: '室内优先', value: String(indoorCount) }
    ]
  })

  const setDistrict = (district: string) => {
    selectedDistrict.value = district as 'all' | string
  }

  const setSurface = (surface: 'all' | BasketballCourtSurfaceType) => {
    selectedSurface.value = surface
  }

  const toggleAvailableOnly = () => {
    availableOnly.value = !availableOnly.value
  }

  return {
    keyword,
    selectedDistrict,
    selectedSurface,
    availableOnly,
    districtOptions,
    surfaceOptions,
    courts,
    summaryCards,
    setDistrict,
    setSurface,
    toggleAvailableOnly
  }
}
