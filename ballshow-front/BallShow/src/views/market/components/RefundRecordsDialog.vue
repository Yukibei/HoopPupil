<template>
  <el-dialog
    v-model="visible"
    class="refund-records-dialog"
    header-class="refund-records-dialog__header"
    title="退款记录"
    width="min(1320px, calc(100vw - 20px))"
    destroy-on-close
    @open="fetchRefunds"
  >
    <el-table v-loading="loading" :data="refundList" border stripe class="refund-records-table">
      <el-table-column label="退款ID" prop="refundId" width="102" />
      <el-table-column label="球鞋" prop="shoeName" min-width="160" show-overflow-tooltip />
      <el-table-column label="金额" width="96">
        <template #default="{ row }">¥{{ row.amount }}</template>
      </el-table-column>
      <el-table-column label="状态" width="96">
        <template #default="{ row }">
          <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="退款原因" prop="reason" min-width="190" show-overflow-tooltip />
      <el-table-column label="审核备注" prop="auditRemark" min-width="190" show-overflow-tooltip />
      <el-table-column label="申请时间" prop="createTime" width="150" />
      <el-table-column label="完成时间" prop="refundTime" width="150" />
      <el-table-column label="操作" width="134">
        <template #default="{ row }">
          <div v-if="canAudit(row)" class="refund-actions">
              <el-button class="refund-audit-btn refund-audit-btn--approve" link type="primary" @click="handleAudit(row, 'approve')">同意</el-button>
              <el-button class="refund-audit-btn refund-audit-btn--reject" link type="danger" @click="handleAudit(row, 'reject')">驳回</el-button>
          </div>
          <span v-else>-</span>
        </template>
      </el-table-column>
    </el-table>

    <template #footer>
      <div class="refund-records-footer">
        <el-button class="refund-refresh-btn" @click="fetchRefunds" aria-label="刷新退款记录">
          <el-icon><Refresh /></el-icon>
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, getCurrentInstance, ref } from 'vue'
import { Refresh } from '@element-plus/icons-vue'
import { auditRefund, listRefunds } from '@/api/market/trade'
import useUserStore from '@/store/modules/user'

const { proxy } = getCurrentInstance()
const userStore = useUserStore()

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  tradeId: { type: [Number, String], default: null }
})

const emit = defineEmits(['update:modelValue', 'updated'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const loading = ref(false)
const refundList = ref([])

function currentUserId() {
  return String(userStore.id ?? userStore.userId ?? '')
}

function canAudit(row) {
  return String(row?.sellerId ?? '') === currentUserId() && String(row?.status ?? '') === '0'
}

function statusText(status) {
  if (status === '0') return '待审核'
  if (status === '1') return '已同意'
  if (status === '2') return '已拒绝'
  if (status === '3') return '已退款'
  return '未知'
}

function statusType(status) {
  if (status === '0') return 'warning'
  if (status === '2') return 'danger'
  if (status === '3') return 'success'
  return 'info'
}

function fetchRefunds() {
  loading.value = true
  listRefunds({
    pageNum: 1,
    pageSize: 50,
    tradeId: props.tradeId || undefined
  }).then((res) => {
    refundList.value = res.rows || []
  }).finally(() => {
    loading.value = false
  })
}

function handleAudit(row, action) {
  const title = action === 'approve' ? '请输入同意备注（可选）' : '请输入驳回原因'
  proxy.$modal.prompt(title).then(({ value }) => {
    return auditRefund({
      refundId: row.refundId,
      action,
      auditRemark: value?.trim() || ''
    })
  }).then(() => {
    proxy.$modal.msgSuccess(action === 'approve' ? '退款已通过' : '退款已驳回')
    fetchRefunds()
    emit('updated')
  }).catch(() => {})
}
</script>

<style scoped>
.refund-records-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.refund-refresh-btn {
  width: 44px;
  min-width: 44px;
  height: 44px;
  padding: 0;
  border-radius: 999px;
  border: 1px solid rgba(239, 68, 68, 0.4);
  background: linear-gradient(180deg, rgba(26, 26, 30, 0.98), rgba(10, 10, 12, 0.98));
  color: #fecaca;
  box-shadow:
    0 14px 28px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
  transition:
    transform 0.22s ease,
    box-shadow 0.22s ease,
    border-color 0.22s ease,
    background 0.22s ease,
    color 0.22s ease;
}

.refund-refresh-btn:hover {
  transform: translateY(-1px);
  border-color: rgba(248, 113, 113, 0.5);
  background: linear-gradient(135deg, #ef4444, #b91c1c 56%, #7f1d1d);
  color: #fff;
  box-shadow:
    0 16px 30px rgba(239, 68, 68, 0.3),
    0 0 0 3px rgba(239, 68, 68, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.16);
}

.refund-refresh-btn :deep(.el-icon) {
  font-size: 18px;
}

.refund-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.refund-audit-btn {
  height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  font-weight: 700;
  text-decoration: none;
}

.refund-audit-btn--approve {
  color: #f8fafc;
  background: rgba(255, 255, 255, 0.08);
}

.refund-audit-btn--reject {
  color: #fecaca;
  background: rgba(127, 29, 29, 0.45);
}

:deep(.refund-records-dialog) {
  border-radius: 28px;
  overflow: hidden;
  background: linear-gradient(180deg, rgba(24, 24, 28, 0.98), rgba(8, 8, 10, 0.99));
  box-shadow: 0 28px 70px rgba(0, 0, 0, 0.38);
}

.refund-records-dialog :deep(.el-dialog__header) {
  margin-right: 0;
  padding: 24px 28px 10px;
  background: linear-gradient(180deg, rgba(24, 24, 28, 0.98), rgba(8, 8, 10, 0.99));
}

.refund-records-dialog :deep(.el-dialog__title) {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: #f8fafc;
}

.refund-records-dialog :deep(.el-dialog__body) {
  padding: 10px 28px 8px;
  background: linear-gradient(180deg, rgba(24, 24, 28, 0.98), rgba(8, 8, 10, 0.99));
}

.refund-records-dialog :deep(.el-dialog__footer) {
  padding: 12px 28px 28px;
  background: linear-gradient(180deg, rgba(24, 24, 28, 0.98), rgba(8, 8, 10, 0.99));
}

.refund-records-dialog :deep(.el-dialog__headerbtn) {
  top: 18px;
  right: 18px;
  width: 38px;
  height: 38px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(22, 22, 26, 0.98), rgba(10, 10, 12, 0.98));
  box-shadow:
    0 10px 20px rgba(0, 0, 0, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.refund-records-dialog :deep(.el-dialog__headerbtn:hover) {
  border-color: rgba(239, 68, 68, 0.4);
  background: linear-gradient(180deg, rgba(55, 18, 18, 0.98), rgba(32, 10, 10, 0.96));
}

.refund-records-dialog :deep(.el-dialog__close) {
  font-size: 18px;
  color: rgba(248, 250, 252, 0.78);
}

.refund-records-dialog :deep(.el-dialog__headerbtn:hover .el-dialog__close) {
  color: #ef4444;
}

.refund-records-table :deep(.el-table__header th) {
  font-weight: 700;
  color: rgba(248, 250, 252, 0.88);
  background: linear-gradient(135deg, rgba(69, 10, 10, 0.96), rgba(24, 24, 27, 0.94));
}

.refund-records-table :deep(.el-table__header th),
.refund-records-table :deep(.el-table__body td) {
  padding: 12px 14px;
}

.refund-records-table :deep(.el-table),
.refund-records-table :deep(.el-table__inner-wrapper),
.refund-records-table :deep(.el-table__header-wrapper),
.refund-records-table :deep(.el-table__body-wrapper),
.refund-records-table :deep(tr),
.refund-records-table :deep(td),
.refund-records-table :deep(th) {
  background: transparent;
}

.refund-records-table :deep(.el-table__cell .cell) {
  white-space: nowrap;
}

.refund-records-table :deep(.el-table__header th:first-child .cell),
.refund-records-table :deep(.el-table__body td:first-child .cell) {
  padding-left: 8px;
}

.refund-records-table :deep(.el-table__header th:last-child .cell),
.refund-records-table :deep(.el-table__body td:last-child .cell) {
  padding-right: 8px;
}

.refund-records-table :deep(.el-table__body td) {
  color: rgba(241, 245, 249, 0.9);
  border-bottom-color: rgba(255, 255, 255, 0.08);
  background: rgba(11, 11, 14, 0.9);
}

.refund-records-table :deep(.el-table__body tr:nth-child(2n) > td) {
  background: rgba(18, 18, 22, 0.94);
}

.refund-records-table :deep(.el-table__row:hover > td) {
  background: rgba(58, 19, 19, 0.96) !important;
}

.refund-records-table :deep(.el-tag) {
  border-radius: 999px;
  border: none;
  font-weight: 600;
  padding: 0 10px;
}
</style>

<style lang="scss">
.refund-records-dialog .el-dialog__headerbtn,
.refund-records-dialog__header .el-dialog__headerbtn {
  display: flex !important;
  align-items: center;
  justify-content: center;
  padding: 0 !important;
  width: 38px !important;
  height: 38px !important;
  box-sizing: border-box;
  overflow: hidden;
  border-radius: 50% !important;
  border: 1px solid rgba(255, 255, 255, 0.14) !important;
  background: linear-gradient(180deg, rgba(22, 22, 26, 0.98), rgba(10, 10, 12, 0.98)) !important;
  box-shadow:
    0 10px 20px rgba(0, 0, 0, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.08) !important;
}

.refund-records-dialog .el-dialog__headerbtn:hover,
.refund-records-dialog__header .el-dialog__headerbtn:hover {
  border-color: rgba(239, 68, 68, 0.4) !important;
  background: linear-gradient(180deg, rgba(55, 18, 18, 0.98), rgba(32, 10, 10, 0.96)) !important;
}

.refund-records-dialog .el-dialog__headerbtn .el-dialog__close,
.refund-records-dialog__header .el-dialog__headerbtn .el-dialog__close {
  line-height: 1;
}
</style>
