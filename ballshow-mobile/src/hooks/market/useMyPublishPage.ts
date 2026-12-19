import { computed, ref } from 'vue'
import { listMarketShoes, toggleMarketShoeStatus } from '../../api/market'
import { useAuthStore } from '../../store/auth'
import { confirmAction, resolveErrorMessage } from '../../utils/format'
import {
  marketPublishStatusOptions,
  normalizeMarketShoe,
  type NormalizedMarketShoe
} from '../../utils/market'

const PUBLISH_PAGE_SIZE = 50

export const useMyPublishPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const errorMessage = ref('')
  const actionShoeId = ref('')
  const selectedStatus = ref('all')
  const shoes = ref<NormalizedMarketShoe[]>([])

  const currentUserId = computed(() => String(authStore.profile?.userId ?? ''))
  const filteredShoes = computed(() =>
    selectedStatus.value === 'all'
      ? shoes.value
      : shoes.value.filter((item) => item.status === selectedStatus.value)
  )

  const summaryCards = computed(() => [
    { key: 'all', label: '全部发布', value: String(shoes.value.length) },
    {
      key: 'sale',
      label: '在售',
      value: String(shoes.value.filter((item) => item.status === '0').length)
    },
    {
      key: 'busy',
      label: '暂不可售',
      value: String(shoes.value.filter((item) => item.status === '1').length)
    },
    {
      key: 'sold',
      label: '已售',
      value: String(shoes.value.filter((item) => item.status === '2').length)
    }
  ])

  const loadPublishedShoes = async () => {
    if (!currentUserId.value) {
      shoes.value = []
      errorMessage.value = '当前未获取到用户信息'
      return
    }

    loading.value = true
    errorMessage.value = ''

    try {
      const response = await listMarketShoes({
        pageNum: 1,
        pageSize: PUBLISH_PAGE_SIZE,
        sellerId: currentUserId.value
      })

      shoes.value = (response.rows || []).map(normalizeMarketShoe)
    } catch (error) {
      shoes.value = []
      errorMessage.value = resolveErrorMessage(error, '我的发布加载失败')
    } finally {
      loading.value = false
    }
  }

  const selectStatus = (status: string) => {
    selectedStatus.value = status
  }

  const toggleShoeStatus = async (shoe: NormalizedMarketShoe) => {
    if (actionShoeId.value || shoe.status === '2') {
      return
    }

    const nextStatus = shoe.status === '0' ? '1' : '0'
    const confirmed = await confirmAction(nextStatus === '1' ? '确认下架这双球鞋？' : '确认重新上架这双球鞋？')
    if (!confirmed) {
      return
    }

    actionShoeId.value = shoe.shoeId

    try {
      await toggleMarketShoeStatus(shoe.shoeId, nextStatus as '0' | '1')
      uni.showToast({
        title: nextStatus === '1' ? '已下架' : '已重新上架',
        icon: 'success'
      })
      await loadPublishedShoes()
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '球鞋状态更新失败'),
        icon: 'none'
      })
    } finally {
      actionShoeId.value = ''
    }
  }

  return {
    loading,
    errorMessage,
    actionShoeId,
    selectedStatus,
    filteredShoes,
    summaryCards,
    statusOptions: marketPublishStatusOptions,
    loadPublishedShoes,
    selectStatus,
    toggleShoeStatus
  }
}
