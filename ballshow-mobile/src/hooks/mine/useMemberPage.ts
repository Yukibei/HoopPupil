import { computed, ref } from 'vue'
import { getVipStatus, listVipPlans, subscribeVipPlan, type VipPlan, type VipStatusResponse } from '../../api/account'
import { useAuthStore } from '../../store/auth'
import { resolveErrorMessage } from '../../utils/format'

type MemberPayChannel = 'mock' | 'alipay' | 'transfer'

export const useMemberPage = () => {
  const authStore = useAuthStore()
  const loading = ref(false)
  const opening = ref('')
  const errorMessage = ref('')
  const status = ref<VipStatusResponse | null>(null)
  const plans = ref<VipPlan[]>([])

  const isLoggedIn = computed(() => authStore.isLoggedIn)
  const activeVipLabel = computed(() => status.value?.vipTitle || '普通用户')

  const loadMemberPage = async () => {
    if (!isLoggedIn.value) {
      status.value = null
      plans.value = []
      errorMessage.value = ''
      return
    }

    loading.value = true
    errorMessage.value = ''

    try {
      const [statusResponse, plansResponse] = await Promise.all([getVipStatus(), listVipPlans()])
      status.value = statusResponse
      plans.value = plansResponse.data || []
    } catch (error) {
      status.value = null
      plans.value = []
      errorMessage.value = resolveErrorMessage(error, '会员中心加载失败')
    } finally {
      loading.value = false
    }
  }

  const openVipPlan = async (planCode: string, payChannel: MemberPayChannel = 'mock') => {
    if (!isLoggedIn.value || opening.value) {
      return false
    }

    opening.value = planCode

    try {
      const response = await subscribeVipPlan({
        planCode,
        payChannel
      })

      if (response.data?.status) {
        status.value = {
          code: 200,
          msg: response.data.message,
          ...response.data.status
        }
      } else {
        await loadMemberPage()
      }

      await authStore.fetchProfile().catch(() => undefined)

      uni.showToast({
        title: response.data?.paid ? '会员开通成功' : response.data?.message || '会员开通已提交',
        icon: response.data?.paid ? 'success' : 'none'
      })
      return true
    } catch (error) {
      uni.showToast({
        title: resolveErrorMessage(error, '会员开通失败'),
        icon: 'none'
      })
      return false
    } finally {
      opening.value = ''
    }
  }

  return {
    loading,
    opening,
    errorMessage,
    status,
    plans,
    isLoggedIn,
    activeVipLabel,
    loadMemberPage,
    openVipPlan
  }
}
