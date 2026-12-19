import { computed, ref } from 'vue'
import { listMarketShoes } from '../../api/market'
import { resolveErrorMessage } from '../../utils/format'
import {
  marketBrandOptions,
  marketConditionOptions,
  normalizeMarketShoe,
  type NormalizedMarketShoe
} from '../../utils/market'

const PAGE_SIZE = 10

const mergeShoes = (
  currentShoes: NormalizedMarketShoe[],
  nextShoes: NormalizedMarketShoe[]
) => {
  const shoeMap = currentShoes.reduce<Record<string, NormalizedMarketShoe>>((map, shoe) => {
    map[shoe.shoeId] = shoe
    return map
  }, {})

  nextShoes.forEach((shoe) => {
    shoeMap[shoe.shoeId] = shoe
  })

  return Object.values(shoeMap)
}

export const useMarketPage = () => {
  const keyword = ref('')
  const selectedBrand = ref('all')
  const selectedCondition = ref('all')
  const loading = ref(false)
  const loadingMore = ref(false)
  const errorMessage = ref('')
  const shoes = ref<NormalizedMarketShoe[]>([])
  const total = ref(0)
  const pageNum = ref(1)

  const hasMore = computed(() => shoes.value.length < total.value)
  const summaryCards = computed(() => [
    { key: 'count', label: '在售商品', value: String(total.value) },
    {
      key: 'brand',
      label: '当前品牌',
      value: marketBrandOptions.find((item) => item.value === selectedBrand.value)?.label || '全部品牌'
    },
    {
      key: 'condition',
      label: '当前成色',
      value: marketConditionOptions.find((item) => item.value === selectedCondition.value)?.label || '全部成色'
    }
  ])

  const clearState = () => {
    errorMessage.value = ''
    shoes.value = []
    total.value = 0
    pageNum.value = 1
  }

  const loadShoeList = async (reset = false) => {
    if (!reset && (!hasMore.value || loadingMore.value)) {
      return
    }

    const nextPage = reset ? 1 : pageNum.value + 1
    errorMessage.value = ''

    if (reset) {
      loading.value = true
    } else {
      loadingMore.value = true
    }

    try {
      const response = await listMarketShoes({
        pageNum: nextPage,
        pageSize: PAGE_SIZE,
        shoeName: keyword.value.trim() || undefined,
        brand: selectedBrand.value === 'all' ? undefined : selectedBrand.value,
        condition: selectedCondition.value === 'all' ? undefined : selectedCondition.value,
        status: '0'
      })

      const normalizedShoes = (response.rows || []).map(normalizeMarketShoe)
      pageNum.value = nextPage
      total.value = Number(response.total || 0)
      shoes.value = reset ? normalizedShoes : mergeShoes(shoes.value, normalizedShoes)
    } catch (error) {
      errorMessage.value = resolveErrorMessage(error, '球鞋列表加载失败')
      if (reset) {
        clearState()
      }
    } finally {
      loading.value = false
      loadingMore.value = false
    }
  }

  const refreshPage = async () => {
    await loadShoeList(true)
  }

  const applySearch = async () => {
    await loadShoeList(true)
  }

  const resetFilters = async () => {
    keyword.value = ''
    selectedBrand.value = 'all'
    selectedCondition.value = 'all'
    await loadShoeList(true)
  }

  const selectBrand = async (brand: string) => {
    if (selectedBrand.value === brand) {
      return
    }

    selectedBrand.value = brand
    await loadShoeList(true)
  }

  const selectCondition = async (condition: string) => {
    if (selectedCondition.value === condition) {
      return
    }

    selectedCondition.value = condition
    await loadShoeList(true)
  }

  return {
    keyword,
    selectedBrand,
    selectedCondition,
    loading,
    loadingMore,
    errorMessage,
    shoes,
    hasMore,
    summaryCards,
    brandOptions: marketBrandOptions,
    conditionOptions: marketConditionOptions,
    refreshPage,
    applySearch,
    resetFilters,
    selectBrand,
    selectCondition,
    loadMore: () => loadShoeList(false),
    clearState
  }
}
