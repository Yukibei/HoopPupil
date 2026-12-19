<template>
  <section class="store-orders">
    <h3>商城订单</h3>
    <el-table v-loading="loading" :data="orders" border stripe class="market-table">
      <el-table-column label="订单号" prop="orderNo" min-width="190" show-overflow-tooltip />
      <el-table-column label="商品" prop="productName" min-width="170" show-overflow-tooltip />
      <el-table-column label="尺码" width="90"><template #default="{ row }">{{ row.size || '均码' }}</template></el-table-column>
      <el-table-column label="数量" prop="quantity" width="80" />
      <el-table-column label="金额" width="100"><template #default="{ row }">¥{{ row.amount }}</template></el-table-column>
      <el-table-column label="订单状态" width="100">
        <template #default="{ row }">
          <el-tag :type="orderStatus(row) === 1 ? 'success' : orderStatus(row) === 0 ? 'warning' : 'info'">
            {{ statusLabel(row) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="收货地址" prop="address" min-width="200" show-overflow-tooltip />
      <el-table-column label="创建时间" prop="createTime" width="160" />
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <el-button v-if="orderStatus(row) === 0" link type="primary"
            :loading="payingOrderNo === row.orderNo" @click="pay(row)">模拟支付</el-button>
          <span v-else>-</span>
        </template>
      </el-table-column>
    </el-table>
  </section>
</template>

<script setup>
import { getCurrentInstance, onMounted, ref } from 'vue'
import { listStoreOrders, payStoreOrder } from '@/api/market/store'

const { proxy } = getCurrentInstance()
const loading = ref(false)
const orders = ref([])
const payingOrderNo = ref('')

function orderStatus(order) {
  return order.orderStatus ?? order.status
}

function statusLabel(order) {
  return ['待支付', '已支付', '已关闭', '已退款'][orderStatus(order)] || '未知'
}

async function refresh() {
  loading.value = true
  try {
    const response = await listStoreOrders({ pageNum: 1, pageSize: 30 })
    orders.value = response.rows || []
  } catch (error) {
    proxy.$modal.msgError(error?.message || '商城订单加载失败')
  } finally {
    loading.value = false
  }
}

async function pay(order) {
  payingOrderNo.value = order.orderNo
  try {
    await payStoreOrder(order.orderNo)
    proxy.$modal.msgSuccess('订单支付成功')
    await refresh()
  } catch (error) {
    proxy.$modal.msgError(error?.message || '订单支付失败')
  } finally {
    payingOrderNo.value = ''
  }
}

onMounted(refresh)
</script>

<style scoped>
.store-orders { margin-top: 28px; }
.store-orders h3 { margin: 0 0 12px; color: #252a2e; font-size: 16px; font-weight: 600; }
</style>
