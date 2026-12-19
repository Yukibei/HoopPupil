<template>
  <el-dialog v-model="visible" title="申请退款" width="520px" destroy-on-close @closed="resetForm">
    <div class="refund-card">
      <el-descriptions :column="1" border size="small">
        <el-descriptions-item label="球鞋">{{ trade?.shoeName || '-' }}</el-descriptions-item>
        <el-descriptions-item label="交易ID">{{ trade?.tradeId || '-' }}</el-descriptions-item>
        <el-descriptions-item label="订单号">{{ trade?.orderNo || '-' }}</el-descriptions-item>
        <el-descriptions-item label="退款金额">¥{{ trade?.price ?? '-' }}</el-descriptions-item>
      </el-descriptions>

      <el-alert
        :closable="false"
        show-icon
        type="warning"
        title="当前版本仅支持已付款未发货订单退款，提交后需卖家审核。"
      />

      <el-form :model="form" label-width="80px">
        <el-form-item label="退款原因">
          <el-input
            v-model="form.reason"
            type="textarea"
            :rows="4"
            maxlength="300"
            show-word-limit
            placeholder="请填写退款原因，例如尺码不合适、信息不符等"
          />
        </el-form-item>
      </el-form>
    </div>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" :disabled="!trade?.tradeId" @click="submitRefund">
        提交申请
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, getCurrentInstance, reactive, ref } from 'vue'
import { applyRefund } from '@/api/market/trade'

const { proxy } = getCurrentInstance()

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  trade: { type: Object, default: null }
})

const emit = defineEmits(['update:modelValue', 'success'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const submitting = ref(false)
const form = reactive({
  reason: ''
})

function submitRefund() {
  if (!props.trade?.tradeId) return
  submitting.value = true
  applyRefund({
    tradeId: props.trade.tradeId,
    reason: form.reason?.trim() || ''
  }).then(() => {
    proxy.$modal.msgSuccess('退款申请已提交')
    emit('success')
    visible.value = false
  }).finally(() => {
    submitting.value = false
  })
}

function resetForm() {
  form.reason = ''
}
</script>

<style scoped>
.refund-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
</style>
