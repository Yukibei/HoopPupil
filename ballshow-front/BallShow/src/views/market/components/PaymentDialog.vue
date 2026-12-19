<template>
  <el-dialog v-model="visible" title="支付订单" width="560px" destroy-on-close @open="onOpen" @closed="stopTimers">
    <div class="payment-card">
      <div class="payment-head">
        <div>
          <div class="payment-title">{{ trade?.shoeName || '球鞋订单' }}</div>
          <div class="payment-subtitle">订单号：{{ statusInfo.orderNo || trade?.orderNo || '-' }}</div>
        </div>
        <div class="payment-price">¥{{ statusInfo.amount ?? trade?.price ?? '-' }}</div>
      </div>

      <el-descriptions :column="1" border size="small" class="payment-desc">
        <el-descriptions-item label="当前状态">
          <el-tag :type="statusInfo.paid ? 'success' : 'warning'">
            {{ statusInfo.paid ? '已支付' : '待支付' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="支付渠道">
          {{ channelLabel(statusInfo.payChannel || payChannel) }}
        </el-descriptions-item>
        <el-descriptions-item label="支付截止">
          {{ countdownText }}
        </el-descriptions-item>
        <el-descriptions-item v-if="statusInfo.payTime" label="支付时间">
          {{ statusInfo.payTime }}
        </el-descriptions-item>
      </el-descriptions>

      <div class="channel-panel">
        <div class="panel-label">选择支付方式</div>
        <el-radio-group v-model="payChannel">
          <el-radio-button label="mock">模拟支付</el-radio-button>
          <el-radio-button label="alipay">支付宝联调</el-radio-button>
          <el-radio-button label="transfer">线下转账</el-radio-button>
        </el-radio-group>
      </div>

      <el-alert
        :closable="false"
        type="info"
        :title="channelHint"
        show-icon
        class="payment-alert"
      />
    </div>

    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
      <el-button @click="fetchStatus" :disabled="!trade?.tradeId">刷新状态</el-button>
      <el-button
        type="primary"
        :loading="submitting"
        :disabled="!trade?.tradeId || statusInfo.paid"
        @click="submitPayment"
      >
        {{ statusInfo.paid ? '已完成支付' : '发起支付' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, getCurrentInstance, onBeforeUnmount, ref, watch } from 'vue'
import { preparePayment, queryPayStatus } from '@/api/market/trade'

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

const payChannel = ref('mock')
const statusInfo = ref({})
const submitting = ref(false)
const countdownText = ref('--')
const successNotified = ref(false)

let pollTimer = null
let countdownTimer = null

const channelHint = computed(() => {
  if (payChannel.value === 'mock') {
    return '开发联调用模拟支付，会直接走订单与交易的真实回写逻辑。'
  }
  if (payChannel.value === 'alipay') {
    return '当前版本已打通订单桥接和回调处理，支付宝网关仍需按环境继续接入。'
  }
  return '转账模式用于 C2C 线下转账场景，本轮先打通订单状态链路。'
})

watch(() => props.trade, (val) => {
  if (val?.payChannel) {
    payChannel.value = val.payChannel
  }
}, { immediate: true })

watch(visible, (val) => {
  if (val) {
    onOpen()
  } else {
    stopTimers()
  }
})

onBeforeUnmount(() => stopTimers())

function onOpen() {
  successNotified.value = false
  payChannel.value = props.trade?.payChannel || 'mock'
  statusInfo.value = {}
  fetchStatus()
  startCountdown()
}

function submitPayment() {
  if (!props.trade?.tradeId) return
  submitting.value = true
  preparePayment({ tradeId: props.trade.tradeId, payChannel: payChannel.value }).then((res) => {
    statusInfo.value = res.data || {}
    if (statusInfo.value.paid) {
      handleSuccess()
    } else {
      proxy.$modal.msgSuccess(statusInfo.value.message || '支付请求已提交')
      startPolling()
    }
  }).finally(() => {
    submitting.value = false
  })
}

function fetchStatus() {
  if (!props.trade?.tradeId) return
  queryPayStatus(props.trade.tradeId).then((res) => {
    statusInfo.value = res.data || {}
    if (statusInfo.value.paid) {
      handleSuccess(false)
    }
  }).catch(() => {})
}

function handleSuccess(showToast = true) {
  stopPolling()
  if (successNotified.value) return
  successNotified.value = true
  if (showToast) {
    proxy.$modal.msgSuccess('支付成功')
  }
  emit('success', statusInfo.value)
  visible.value = false
}

function startPolling() {
  stopPolling()
  pollTimer = window.setInterval(() => {
    fetchStatus()
  }, 5000)
}

function stopPolling() {
  if (pollTimer) {
    window.clearInterval(pollTimer)
    pollTimer = null
  }
}

function startCountdown() {
  updateCountdown()
  if (countdownTimer) {
    window.clearInterval(countdownTimer)
  }
  countdownTimer = window.setInterval(updateCountdown, 1000)
}

function stopTimers() {
  stopPolling()
  if (countdownTimer) {
    window.clearInterval(countdownTimer)
    countdownTimer = null
  }
}

function updateCountdown() {
  const expireValue = statusInfo.value.expireTime || props.trade?.expireTime
  if (!expireValue) {
    countdownText.value = '--'
    return
  }
  const expireTime = new Date(String(expireValue).replace(/-/g, '/')).getTime()
  const diff = expireTime - Date.now()
  if (Number.isNaN(expireTime)) {
    countdownText.value = String(expireValue)
    return
  }
  if (diff <= 0) {
    countdownText.value = '已超时'
    stopPolling()
    return
  }
  const totalSeconds = Math.floor(diff / 1000)
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  countdownText.value = `${minutes}:${seconds}`
}

function channelLabel(channel) {
  if (channel === 'alipay') return '支付宝'
  if (channel === 'transfer') return '线下转账'
  return '模拟支付'
}
</script>

<style scoped>
.payment-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.payment-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 18px;
  border-radius: 14px;
  border: 1px solid var(--bs-border);
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 12%, transparent), var(--bs-bg-dark));
}

.payment-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--bs-text-primary);
}

.payment-subtitle {
  margin-top: 6px;
  font-size: 12px;
  color: var(--bs-text-tertiary);
}

.payment-price {
  font-size: 28px;
  font-weight: 800;
  color: var(--bs-primary);
}

.payment-desc {
  border-radius: 14px;
  overflow: hidden;
}

.channel-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.panel-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--bs-text-secondary);
}

.payment-alert {
  margin-top: 4px;
}
</style>
