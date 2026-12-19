import { computed, ref } from 'vue'
import {
  applyTradeRefund,
  auditTradeRefund,
  listTradeRefunds
} from '../../api/market'
import { useAuthStore } from '../../store/auth'
import { confirmAction, resolveErrorMessage } from '../../utils/format'
import {
  marketRefundStatusOptions,
  normalizeMarketRefund,
  type NormalizedMarketRefund
} from '../../utils/market'

const REFUND_PAGE_SIZE = 50

export const useRefundPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const submitting = ref(false)
  const actionRefundId = ref('')
  const errorMessage = ref('')
  const selectedStatus = ref('all')
  const currentTradeId = ref('')
  const currentShoeName = ref('')
  const refundReason = ref('')
  const refunds = ref<NormalizedMarketRefund[]>([])

  const currentUserId = computed(() => String(authStore.profile?.userId ?? ''))
  const hasApplyContext = computed(() => currentTradeId.value.length > 0)
  const filteredRefunds = computed(() =>
    selectedStatus.value === 'all'
      ? refunds.value
      : refunds.value.filter((item) => item.status === selectedStatus.value)
  )
  const summaryCards = computed(() => [
    { key: 'all', label: '退款记录', value: String(refunds.value.length) },
    {
      key: 'pending',
      label: '待审核',
      value: String(refunds.value.filter((item) => item.status === '0').length)
    },
    {
      key: 'processing',
      label: '处理中',
      value: String(refunds.value.filter((item) => item.status === '1').length)
    },
    {
      key: 'done',
      label: '已退款',
      value: String(refunds.value.filter((item) => item.status === '3').length)
    }
  ])

  const setApplyContext = (tradeId: string, shoeName: string) => {
    currentTradeId.value = tradeId.trim()
    currentShoeName.value = shoeName.trim()
  }

  const selectStatus = (status: string) => {
    selectedStatus.value = status
  }

  const loadRefundList = async () => {
    loading.value = true
    errorMessage.value = ''

    try {
      const response = await listTradeRefunds({
        pageNum: 1,
        pageSize: REFUND_PAGE_SIZE
      })

      refunds.value = (response.rows || []).map((item) =>
        normalizeMarketRefund(item, currentUserId.value)
      )
    } catch (error) {
      refunds.value = []
      errorMessage.value = resolveErrorMessage(error, '退款列表加载失败')
    } finally {
      loading.value = false
    }
  }

  const submitRefund = async () => {
    if (submitting.value) {
      return
    }

    if (!currentTradeId.value) {
      uni.showToast({
        title: '缺少交易信息，无法申请退款',
        icon: 'none'
      })
      return
    }

    if (!refundReason.value.trim()) {
      uni.showToast({
        title: '请填写退款原因',
        icon: 'none'
      })
      return
    }

    submitting.value = true

    try {
      await applyTradeRefund({
        tradeId: currentTradeId.value,
        reason: refundReason.value.trim()
      })

      refundReason.value = ''
      uni.showToast({
        title: '退款申请已提交',
        icon: 'success'
      })
      await loadRefundList()
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '退款申请失败'),
        icon: 'none'
      })
    } finally {
      submitting.value = false
    }
  }

  const auditRefund = async (refund: NormalizedMarketRefund, action: 'approve' | 'reject') => {
    if (actionRefundId.value || !refund.canAudit) {
      return
    }

    const confirmed = await confirmAction(
      action === 'approve' ? '确认通过该退款申请？' : '确认拒绝该退款申请？'
    )
    if (!confirmed) {
      return
    }

    actionRefundId.value = refund.refundId

    try {
      await auditTradeRefund({
        refundId: refund.refundId,
        action,
        auditRemark: action === 'approve' ? '移动端卖家审核通过' : '移动端卖家审核拒绝'
      })

      uni.showToast({
        title: action === 'approve' ? '已通过退款' : '已拒绝退款',
        icon: 'success'
      })
      await loadRefundList()
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '退款审核失败'),
        icon: 'none'
      })
    } finally {
      actionRefundId.value = ''
    }
  }

  return {
    loading,
    submitting,
    actionRefundId,
    errorMessage,
    selectedStatus,
    currentTradeId,
    currentShoeName,
    refundReason,
    hasApplyContext,
    filteredRefunds,
    summaryCards,
    statusOptions: marketRefundStatusOptions,
    setApplyContext,
    selectStatus,
    loadRefundList,
    submitRefund,
    auditRefund
  }
}
