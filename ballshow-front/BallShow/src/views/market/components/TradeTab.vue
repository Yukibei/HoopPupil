<template>
  <div>
    <div class="trade-toolbar">
      <el-button class="refund-records-btn" plain @click="refundRecordsVisible = true">退款记录</el-button>
    </div>

    <el-table v-loading="loading" :data="tradeList" border stripe class="market-table">
      <el-table-column label="交易ID" prop="tradeId" width="80" />
      <el-table-column label="球鞋" prop="shoeName" min-width="140" show-overflow-tooltip />
      <el-table-column label="角色" width="80">
        <template #default="{ row }">
          <el-tag :type="isBuyer(row) ? 'primary' : 'success'" size="small">
            {{ isBuyer(row) ? '买家' : '卖家' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="金额" width="100">
        <template #default="{ row }">{{ row.price }} 元</template>
      </el-table-column>
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="支付渠道" width="110">
        <template #default="{ row }">{{ payChannelLabel(row.payChannel) }}</template>
      </el-table-column>
      <el-table-column label="支付时间" prop="payTime" width="160" />
      <el-table-column label="物流单号" prop="shipNo" width="150" show-overflow-tooltip />
      <el-table-column label="时间" prop="createTime" width="160" />
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <div class="trade-op-btns">
            <el-tooltip v-if="isBuyer(row) && tradeStatus(row) === '0'" content="付款" placement="top" :show-after="200">
              <el-button class="trade-op-icon-btn pay" @click="handleAction(row, 'pay')">
                <el-icon><Wallet /></el-icon>
              </el-button>
            </el-tooltip>
            <el-tooltip v-if="isBuyer(row) && tradeStatus(row) === '0'" content="取消" placement="top" :show-after="200">
              <el-button class="trade-op-icon-btn cancel" @click="handleAction(row, 'cancel')">
                <el-icon><CloseBold /></el-icon>
              </el-button>
            </el-tooltip>
            <el-tooltip v-if="isSeller(row) && tradeStatus(row) === '1'" content="发货" placement="top" :show-after="200">
              <el-button class="trade-op-icon-btn ship" @click="handleAction(row, 'ship')">
                <el-icon><Van /></el-icon>
              </el-button>
            </el-tooltip>
            <el-tooltip v-if="isBuyer(row) && tradeStatus(row) === '1'" content="申请退款" placement="top" :show-after="200">
              <el-button class="trade-op-icon-btn refund" @click="openRefund(row)">
                <el-icon><RefreshLeft /></el-icon>
              </el-button>
            </el-tooltip>
            <el-tooltip v-if="isBuyer(row) && tradeStatus(row) === '2'" content="确认收货" placement="top" :show-after="200">
              <el-button class="trade-op-icon-btn confirm" @click="handleAction(row, 'confirm')">
                <el-icon><CircleCheck /></el-icon>
              </el-button>
            </el-tooltip>
            <el-tooltip v-if="isBuyer(row) && tradeStatus(row) === '3'" content="评价" placement="top" :show-after="200">
              <el-button class="trade-op-icon-btn review" @click="openReview(row)">
                <el-icon><Star /></el-icon>
              </el-button>
            </el-tooltip>
          </div>
          <span v-if="!hasAction(row)" class="no-action-text">-</span>
        </template>
      </el-table-column>
    </el-table>
    <StoreOrdersTable />
    <pagination
      class="market-pagination"
      v-show="total > 0"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="fetchTrades"
    />

    <!-- 评价弹窗 -->
    <el-dialog v-model="reviewVisible" title="评价交易" width="480px" destroy-on-close>
      <el-form :model="reviewForm" label-width="70px">
        <el-form-item label="评分">
          <el-rate v-model="reviewForm.rating" :colors="['#99A9BF', '#F7BA2A', '#FF9900']" />
        </el-form-item>
        <el-form-item label="评价">
          <el-input v-model="reviewForm.content" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="说说你的感受..." />
        </el-form-item>
        <el-form-item label="图片">
          <el-upload
            :action="uploadUrl"
            :headers="uploadHeaders"
            list-type="picture-card"
            :file-list="reviewImageList"
            :on-success="handleReviewImgSuccess"
            :on-remove="handleReviewImgRemove"
            accept="image/*"
            :limit="3"
          >
            <el-icon><Plus /></el-icon>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reviewVisible = false">取消</el-button>
        <el-button type="primary" :loading="reviewSubmitting" @click="submitReview">提交评价</el-button>
      </template>
    </el-dialog>

    <PaymentDialog v-model="paymentVisible" :trade="paymentTrade" @success="handlePaymentSuccess" />
    <RefundDialog v-model="refundVisible" :trade="refundTrade" @success="handleRefundSuccess" />
    <RefundRecordsDialog v-model="refundRecordsVisible" @updated="handleRefundAuditUpdated" />
  </div>
</template>

<script setup>
import { getCurrentInstance, ref, reactive, computed } from 'vue'
import { Plus, Wallet, CloseBold, Van, CircleCheck, Star, RefreshLeft } from '@element-plus/icons-vue'
import { listTrade, updateTradeStatus, addReview } from '@/api/market/shoe'
import PaymentDialog from './PaymentDialog.vue'
import RefundDialog from './RefundDialog.vue'
import RefundRecordsDialog from './RefundRecordsDialog.vue'
import StoreOrdersTable from './StoreOrdersTable.vue'
import { getToken } from '@/utils/auth'
import useUserStore from '@/store/modules/user'
import { TRADE_STATUS_MAP, TRADE_STATUS_TYPE } from '../constants'

const { proxy } = getCurrentInstance()
const userStore = useUserStore()
const currentUserId = computed(() => userStore.id ?? userStore.userId ?? '')

const uploadUrl = import.meta.env.VITE_APP_BASE_API + '/common/upload'
const uploadHeaders = computed(() => ({ Authorization: 'Bearer ' + getToken() }))

function statusText(s) { return TRADE_STATUS_MAP[s] || '未知' }
function statusType(s) { return TRADE_STATUS_TYPE[s] || 'info' }
function payChannelLabel(channel) {
  if (channel === 'alipay') return '支付宝'
  if (channel === 'transfer') return '转账'
  if (channel === 'mock') return '模拟'
  return '-'
}

function normalizeId(v) { return String(v ?? '') }
function tradeStatus(row) { return String(row?.status ?? '') }

function isBuyer(row) { return normalizeId(row?.buyerId) === normalizeId(currentUserId.value) }
function isSeller(row) { return normalizeId(row?.sellerId) === normalizeId(currentUserId.value) }

function hasAction(row) {
  const s = tradeStatus(row)
  if (isBuyer(row) && (s === '0' || s === '1' || s === '2' || s === '3')) return true
  if (isSeller(row) && s === '1') return true
  return false
}

const loading = ref(false)
const tradeList = ref([])
const total = ref(0)
const queryParams = reactive({ pageNum: 1, pageSize: 10 })

function fetchTrades() {
  loading.value = true
  listTrade(queryParams).then((res) => {
    tradeList.value = res.rows || []
    total.value = res.total || 0
  }).finally(() => { loading.value = false })
}


const ACTION_LABEL = { pay: '付款', ship: '发货', confirm: '确认收货', cancel: '取消交易' }
const paymentVisible = ref(false)
const paymentTrade = ref(null)
const refundVisible = ref(false)
const refundTrade = ref(null)
const refundRecordsVisible = ref(false)

function handleAction(row, action) {
  if (action === 'pay') {
    paymentTrade.value = { ...row }
    paymentVisible.value = true
    return
  }
  if (action === 'ship') {
    proxy.$modal.prompt('请输入物流单号').then(({ value }) => {
      const shipNo = value?.trim()
      if (!shipNo) {
        proxy.$modal.msgWarning('物流单号不能为空')
        return Promise.reject(new Error('empty ship no'))
      }
      return updateTradeStatus({ tradeId: row.tradeId, action, shipNo })
    }).then(() => {
      proxy.$modal.msgSuccess('操作成功')
      fetchTrades()
    }).catch(() => {})
    return
  }
  proxy.$modal.confirm(`确认${ACTION_LABEL[action]}？`).then(() => {
    return updateTradeStatus({ tradeId: row.tradeId, action })
  }).then(() => {
    proxy.$modal.msgSuccess('操作成功')
    fetchTrades()
  }).catch(() => {})
}

const reviewVisible = ref(false)
const reviewSubmitting = ref(false)
const reviewImageList = ref([])
const reviewForm = reactive({ tradeId: null, rating: 5, content: '', images: '' })

function openReview(row) {
  reviewForm.tradeId = row.tradeId
  reviewForm.rating = 5
  reviewForm.content = ''
  reviewForm.images = ''
  reviewImageList.value = []
  reviewVisible.value = true
}

function handleReviewImgSuccess(res) {
  if (res.code === 200) {
    const urls = reviewForm.images ? reviewForm.images.split(',').filter(Boolean) : []
    urls.push(res.url)
    reviewForm.images = urls.join(',')
  }
}

function handleReviewImgRemove(file) {
  const urls = reviewForm.images ? reviewForm.images.split(',').filter(Boolean) : []
  const removeUrl = file.url || file.response?.url
  reviewForm.images = urls.filter(u => u !== removeUrl).join(',')
}

function submitReview() {
  reviewSubmitting.value = true
  addReview(reviewForm).then(() => {
    proxy.$modal.msgSuccess('评价成功')
    reviewVisible.value = false
    fetchTrades()
  }).catch(() => {
    proxy.$modal.msgError('评价失败')
  }).finally(() => { reviewSubmitting.value = false })
}

function handlePaymentSuccess() {
  fetchTrades()
}

function openRefund(row) {
  refundTrade.value = { ...row }
  refundVisible.value = true
}

function handleRefundSuccess() {
  fetchTrades()
  refundRecordsVisible.value = true
}

function handleRefundAuditUpdated() {
  fetchTrades()
}

defineExpose({ fetchTrades })
</script>

<style scoped>
.trade-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 12px;
}

.refund-records-btn {
  height: 40px;
  padding: 0 20px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--bs-primary) 28%, var(--bs-border));
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(244, 247, 252, 0.96));
  color: var(--bs-text-primary);
  font-weight: 700;
  letter-spacing: 0.03em;
  box-shadow:
    0 12px 24px rgba(15, 23, 42, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.88);
  transition:
    transform 0.22s ease,
    box-shadow 0.22s ease,
    border-color 0.22s ease,
    color 0.22s ease,
    background 0.22s ease;
}

.refund-records-btn:hover {
  transform: translateY(-1px);
  color: var(--bs-primary);
  border-color: color-mix(in srgb, var(--bs-primary) 52%, var(--bs-border));
  background: linear-gradient(180deg, rgba(255, 255, 255, 1), rgba(238, 244, 255, 0.98));
  box-shadow:
    0 16px 28px rgba(var(--bs-primary-rgb, 22, 119, 255), 0.14),
    0 0 0 3px rgba(var(--bs-primary-rgb, 22, 119, 255), 0.08);
}

.refund-records-btn:active {
  transform: translateY(0);
}

.market-table :deep(.el-table__header th) {
  font-weight: 600;
  color: var(--bs-text-secondary);
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 10%, transparent), color-mix(in srgb, var(--bs-bg-darker) 90%, transparent));
}

.market-table :deep(.el-table__header th),
.market-table :deep(.el-table__body td) {
  padding: 12px 14px;
}

.market-table :deep(.el-table__body tr:nth-child(2n) > td) {
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 72%, transparent);
}

.market-table :deep(.el-table__row:hover > td) {
  background: color-mix(in srgb, var(--bs-primary) 8%, var(--bs-bg-dark-hover)) !important;
}

.market-table :deep(.el-tag) {
  border-radius: 999px;
  border: none;
  font-weight: 600;
  padding: 0 10px;
}

.trade-op-btns {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.trade-op-icon-btn {
  width: 30px;
  height: 30px;
  padding: 0;
  border-radius: 999px;
  border: 1px solid var(--bs-border);
  background: color-mix(in srgb, var(--bs-bg-dark) 80%, transparent);
  color: var(--bs-text-secondary);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease, color 0.18s ease;
}

.trade-op-icon-btn:hover {
  transform: translateY(-1px);
}

.trade-op-icon-btn :deep(.el-icon) {
  font-size: 14px;
}

.trade-op-icon-btn.pay:hover,
.trade-op-icon-btn.ship:hover {
  color: var(--bs-primary);
  border-color: color-mix(in srgb, var(--bs-primary) 60%, var(--bs-border));
  box-shadow: 0 8px 16px rgba(var(--bs-primary-rgb, 22, 119, 255), 0.22);
}

.trade-op-icon-btn.confirm:hover {
  color: #10b981;
  border-color: rgba(16, 185, 129, 0.55);
  box-shadow: 0 8px 16px rgba(16, 185, 129, 0.22);
}

.trade-op-icon-btn.refund:hover {
  color: #f97316;
  border-color: rgba(249, 115, 22, 0.55);
  box-shadow: 0 8px 16px rgba(249, 115, 22, 0.22);
}

.trade-op-icon-btn.review:hover {
  color: #f59e0b;
  border-color: rgba(245, 158, 11, 0.6);
  box-shadow: 0 8px 16px rgba(245, 158, 11, 0.24);
}

.trade-op-icon-btn.cancel:hover {
  color: #ef4444;
  border-color: rgba(239, 68, 68, 0.6);
  box-shadow: 0 8px 16px rgba(239, 68, 68, 0.24);
}

.market-pagination {
  margin-top: 16px;
}

.market-pagination :deep(.el-pagination .btn-prev),
.market-pagination :deep(.el-pagination .btn-next),
.market-pagination :deep(.el-pagination .el-pager li) {
  min-width: 32px;
  height: 32px;
  border-radius: 10px;
  border: 1px solid var(--bs-border);
  background: var(--bs-bg-dark);
  color: var(--bs-text-secondary);
  transition: all var(--bs-transition-base);
}

.market-pagination :deep(.el-pagination .el-pager li.is-active) {
  color: #fff;
  border-color: transparent;
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  box-shadow: var(--bs-shadow-glow-primary);
}

.no-action-text {
  color: var(--bs-text-tertiary, #8b949e);
  font-size: 12px;
}
</style>

<style lang="scss">
html.dark,
html.theme-dark,
body.dark,
body.theme-dark,
.dark,
.theme-dark {
  .refund-records-btn {
    border-color: rgba(255, 255, 255, 0.14);
    background: linear-gradient(180deg, rgba(20, 26, 40, 0.98), rgba(13, 18, 30, 0.98));
    color: #f8fafc;
    box-shadow:
      0 12px 24px rgba(0, 0, 0, 0.24),
      inset 0 1px 0 rgba(255, 255, 255, 0.08);
  }

  .refund-records-btn:hover {
    color: #fecaca;
    border-color: rgba(248, 113, 113, 0.42);
    background: linear-gradient(180deg, rgba(34, 16, 18, 0.98), rgba(28, 12, 15, 0.98));
    box-shadow:
      0 16px 28px rgba(239, 68, 68, 0.2),
      0 0 0 3px rgba(239, 68, 68, 0.08);
  }
}
</style>
