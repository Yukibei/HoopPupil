import { getCurrentInstance, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { cancelBooking, listBooking, listCourt } from '@/api/basketball/venue/court'

const STATUS_MAP = {
  '0': '待确认',
  '1': '已确认',
  '2': '已取消',
  '3': '已完成'
}

const STATUS_TYPE = {
  '0': 'warning',
  '1': 'success',
  '2': 'info',
  '3': ''
}

export function useCourtPageState() {
  const { proxy } = getCurrentInstance()
  const route = useRoute()
  const router = useRouter()

  const activeTab = ref('courts')
  const drawerVisible = ref(false)
  const currentCourt = ref(null)
  const reviewVisible = ref(false)
  const reviewCourt = ref(null)
  const tabOptions = [
    { label: '球场列表', value: 'courts' },
    { label: '我的预约', value: 'bookings' }
  ]

  const courtLoading = ref(false)
  const courtList = ref([])
  const courtTotal = ref(0)
  const courtQuery = reactive({
    pageNum: 1,
    pageSize: 6,
    courtName: '',
    address: '',
    minPrice: undefined,
    maxPrice: undefined,
    bookingDate: ''
  })

  const bookingLoading = ref(false)
  const bookingList = ref([])
  const bookingTotal = ref(0)
  const bookingQuery = reactive({
    pageNum: 1,
    pageSize: 8,
    status: undefined
  })

  function fetchCourts() {
    if (courtQuery.minPrice != null && courtQuery.maxPrice != null && Number(courtQuery.minPrice) > Number(courtQuery.maxPrice)) {
      proxy.$modal.msgError('最低价格不能高于最高价格')
      return
    }
    courtLoading.value = true
    listCourt(courtQuery)
      .then((res) => {
        courtList.value = res.rows || []
        courtTotal.value = res.total || 0
      })
      .catch(() => {
        proxy.$modal.msgError('加载球场列表失败')
      })
      .finally(() => {
        courtLoading.value = false
      })
  }

  function resetCourtQuery() {
    Object.assign(courtQuery, { pageNum: 1, courtName: '', address: '', minPrice: undefined, maxPrice: undefined, bookingDate: '' })
    fetchCourts()
  }

  function openManagePage() {
    router.push('/basketball/court-manage')
  }

  function openCourtDetail(court) {
    currentCourt.value = court
    drawerVisible.value = true
  }

  function openReviewDialog(court = null) {
    reviewCourt.value = court
    reviewVisible.value = true
  }

  function fetchBookings() {
    bookingLoading.value = true
    listBooking(bookingQuery)
      .then((res) => {
        bookingList.value = res.rows || []
        bookingTotal.value = res.total || 0
      })
      .catch(() => {
        proxy.$modal.msgError('加载预约列表失败')
      })
      .finally(() => {
        bookingLoading.value = false
      })
  }

  function resetBookingQuery() {
    bookingQuery.pageNum = 1
    bookingQuery.status = undefined
    fetchBookings()
  }

  function bookingStatusText(status) {
    return STATUS_MAP[status] || '未知'
  }

  function bookingStatusType(status) {
    return STATUS_TYPE[status] || 'info'
  }

  function handleCancel(row) {
    proxy.$modal.confirm(`确认取消预约 #${row.bookingId} 吗?`)
      .then(() => cancelBooking(row.bookingId))
      .then(() => {
        proxy.$modal.msgSuccess('取消成功')
        fetchBookings()
      })
      .catch(() => {})
  }

  function onBooked() {
    if (activeTab.value === 'bookings') {
      fetchBookings()
    }
  }

  watch(activeTab, (value) => {
    if (value === 'courts') {
      fetchCourts()
      return
    }
    fetchBookings()
  }, { immediate: true })

  watch(() => route.query.panel, (panel) => {
    if (panel === 'review') {
      openReviewDialog()
    }
  }, { immediate: true })

  watch(reviewVisible, (visible) => {
    if (visible || route.query.panel !== 'review') {
      return
    }
    const nextQuery = { ...route.query }
    delete nextQuery.panel
    router.replace({ query: nextQuery })
  })

  return {
    activeTab,
    bookingList,
    bookingLoading,
    bookingQuery,
    bookingStatusText,
    bookingStatusType,
    bookingTotal,
    courtList,
    courtLoading,
    courtQuery,
    courtTotal,
    currentCourt,
    drawerVisible,
    fetchBookings,
    fetchCourts,
    handleCancel,
    onBooked,
    openCourtDetail,
    openManagePage,
    openReviewDialog,
    resetBookingQuery,
    resetCourtQuery,
    reviewCourt,
    reviewVisible,
    tabOptions
  }
}
