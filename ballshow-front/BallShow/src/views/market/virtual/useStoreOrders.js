import { ref } from 'vue'
import { createStoreOrder, getStoreOrderToken, listStoreOrders, payStoreOrder } from '@/api/market/store'

export function useStoreOrders(modal) {
  const bagCount = ref(0)
  const bagOpen = ref(false)
  const storeOrders = ref([])
  const paymentOrder = ref(null)
  const paymentVisible = ref(false)
  const payingOrder = ref(false)
  const submittingOrder = ref(false)

  async function refreshStoreOrders() {
    const response = await listStoreOrders({ pageNum: 1, pageSize: 30 })
    storeOrders.value = response.rows || []
    bagCount.value = storeOrders.value.filter(order => order.orderStatus === 0 || order.orderStatus === 1)
      .reduce((count, order) => count + Number(order.quantity || 0), 0)
  }

  async function createOrder(product, size, quantity) {
    if (submittingOrder.value) return null
    submittingOrder.value = true
    try {
      const { value } = await modal.prompt('请填写收货姓名、联系电话和详细地址', '确认收货信息', {
        placeholder: '姓名，手机号，省市区及详细地址',
        inputValidator: value => String(value || '').trim().length >= 10 || '请填写完整的收货姓名、电话和地址'
      })
      const tokenResponse = await getStoreOrderToken()
      const response = await createStoreOrder({
        productCode: `LT-${product.type}-${product.index}`,
        size,
        quantity,
        address: value.trim()
      }, tokenResponse.token)
      if (!response.data?.orderNo) throw new Error('服务端未返回订单号')
      await refreshStoreOrders()
      return response.data
    } finally {
      submittingOrder.value = false
    }
  }

  async function toggleBag() {
    try {
      await refreshStoreOrders()
      bagOpen.value = !bagOpen.value
    } catch (error) {
      modal.msgError(error?.message || '订单加载失败')
    }
  }

  function payOrder(order) {
    paymentOrder.value = order
    paymentVisible.value = true
  }

  async function confirmPay() {
    if (!paymentOrder.value || payingOrder.value) return
    payingOrder.value = true
    try {
      const response = await payStoreOrder(paymentOrder.value.orderNo)
      paymentOrder.value = response.data
      await refreshStoreOrders()
      modal.msgSuccess('订单支付成功')
    } catch (error) {
      modal.msgError(error?.message || '支付失败')
    } finally {
      payingOrder.value = false
    }
  }

  return {
    bagCount, bagOpen, storeOrders, paymentOrder, paymentVisible, payingOrder, submittingOrder,
    refreshStoreOrders, createOrder, toggleBag, payOrder, confirmPay
  }
}
