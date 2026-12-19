<template>
  <div class="recharge-container">
    <!-- 余额卡片 -->
    <div class="balance-card">
      <div class="balance-label">当前积分</div>
      <div class="balance-amount">{{ balance }}</div>
      <div class="balance-actions">
        <el-button type="primary" @click="showRechargeDialog = true">充值积分</el-button>
      </div>
    </div>

    <!-- 充值档位选择 -->
    <el-dialog v-model="showRechargeDialog" title="充值积分" width="500px" :close-on-click-modal="false">
      <div class="recharge-dialog">
        <!-- 档位选择 -->
        <div v-if="!currentRecharge" class="config-list">
          <div
            v-for="config in configList"
            :key="config.configId"
            class="config-item"
            :class="{ selected: selectedConfigId === config.configId }"
            @click="selectConfig(config)"
          >
            <div class="config-amount">¥{{ config.amount }}</div>
            <div class="config-bonus" v-if="config.bonus > 0">送{{ config.bonus }}积分</div>
            <div class="config-credits">{{ config.amount + config.bonus }}积分</div>
          </div>
        </div>

        <!-- 支付信息 -->
        <div v-else class="payment-info">
          <div class="recharge-summary">
            <div>充值金额: <span class="highlight">¥{{ currentRecharge.amount }}</span></div>
            <div>到账积分: <span class="highlight">{{ currentRecharge.credits }}</span></div>
          </div>

          <el-divider>请扫码支付</el-divider>

          <div class="qrcode-section">
            <div class="qrcode-list">
              <div
                v-for="qr in qrcodeList"
                :key="qr.qrcodeId"
                class="qrcode-item"
                :class="{ selected: selectedQrcodeId === qr.qrcodeId }"
                @click="selectQrcode(qr)"
              >
                <img :src="qr.qrcodeUrl" :alt="qr.qrcodeName" />
                <div class="qrcode-name">{{ qr.qrcodeName || qr.qrcodeType }}</div>
              </div>
            </div>

            <div class="remark-code">
              <div class="remark-label">转账时备注:</div>
              <div class="remark-value">{{ currentRecharge.remarkCode }}</div>
              <el-button type="text" @click="copyRemarkCode">复制</el-button>
            </div>

            <el-alert type="warning" :closable="false" show-icon>
              请使用{{ selectedQrcode?.qrcodeType === 'alipay' ? '支付宝' : '微信' }}转账，
              转账时务必填写备注码 <strong>{{ currentRecharge.remarkCode }}</strong>，
              否则无法自动到账
            </el-alert>
          </div>

          <el-divider>支付完成后</el-divider>

          <div class="confirm-section">
            <el-button type="success" @click="showConfirmDialog = true">我已完成支付</el-button>
            <el-button @click="cancelRecharge">取消</el-button>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 确认转账弹窗 -->
    <el-dialog v-model="showConfirmDialog" title="确认转账" width="400px">
      <el-form :model="confirmForm" label-width="100px">
        <el-form-item label="转账时间">
          <el-date-picker
            v-model="confirmForm.transferTime"
            type="datetime"
            placeholder="选择转账时间"
            value-format="yyyy-MM-dd HH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="支付渠道">
          <el-select v-model="confirmForm.payChannel" placeholder="请选择">
            <el-option label="微信" value="wechat" />
            <el-option label="支付宝" value="alipay" />
          </el-select>
        </el-form-item>
        <el-form-item label="支付凭证">
          <el-upload
            ref="upload"
            :auto-upload="false"
            :limit="1"
            :on-change="handleFileChange"
            accept="image/*"
            list-type="picture"
          >
            <el-button size="small" type="primary">上传凭证截图</el-button>
            <div slot="tip" class="el-upload__tip">请上传支付成功截图，便于核实</div>
          </el-upload>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="showConfirmDialog = false">取消</el-button>
        <el-button type="primary" @click="submitConfirm" :loading="confirmLoading">提交</el-button>
      </div>
    </el-dialog>

    <!-- 充值记录 -->
    <div class="recharge-history">
      <h3>充值记录</h3>
      <el-table :data="rechargeList" v-loading="historyLoading">
        <el-table-column prop="rechargeNo" label="订单号" width="180" />
        <el-table-column prop="amount" label="金额" width="100">
          <template #default="{ row }">
            ¥{{ row.amount }}
          </template>
        </el-table-column>
        <el-table-column prop="credits" label="积分" width="100" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.status === 0" type="warning">待审核</el-tag>
            <el-tag v-else-if="row.status === 1" type="success">已通过</el-tag>
            <el-tag v-else type="danger">已拒绝</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="申请时间" width="180" />
        <el-table-column prop="auditTime" label="审核时间" width="180" />
      </el-table>
    </div>
  </div>
</template>

<script>
import {
  getRechargeConfig,
  createRecharge,
  getPaymentInfo,
  confirmTransfer,
  getRechargeList
} from '@/api/payment/recharge'
import { getToken } from '@/utils/auth'
import { balance as getBalance } from '@/api/payment/credit'

export default {
  name: 'Recharge',
  data() {
    return {
      balance: 0,
      configList: [],
      rechargeList: [],
      showRechargeDialog: false,
      showConfirmDialog: false,
      selectedConfigId: null,
      selectedQrcodeId: null,
      currentRecharge: null,
      qrcodeList: [],
      selectedQrcode: null,
      confirmLoading: false,
      historyLoading: false,
      confirmForm: {
        transferTime: '',
        payChannel: '',
        screenshot: null
      }
    }
  },
  created() {
    this.loadBalance()
    this.loadConfig()
    this.loadHistory()
  },
  methods: {
    async loadBalance() {
      try {
        const { data } = await getBalance()
        this.balance = data?.balance || 0
      } catch (e) {
        this.balance = 0
      }
    },
    async loadConfig() {
      const { data } = await getRechargeConfig()
      this.configList = data || []
    },
    async loadHistory() {
      this.historyLoading = true
      try {
        const { data } = await getRechargeList()
        this.rechargeList = data || []
      } finally {
        this.historyLoading = false
      }
    },
    async selectConfig(config) {
      this.selectedConfigId = config.configId

      // 创建充值申请
      const { data } = await createRecharge(config.configId)
      this.currentRecharge = data
      this.qrcodeList = data.qrcodeList || []
      if (this.qrcodeList.length > 0) {
        this.selectQrcode(this.qrcodeList[0])
      }
    },
    selectQrcode(qr) {
      this.selectedQrcodeId = qr.qrcodeId
      this.selectedQrcode = qr
    },
    copyRemarkCode() {
      if (this.currentRecharge?.remarkCode) {
        this.$copyText(this.currentRecharge.remarkCode)
        this.$message.success('备注码已复制')
      }
    },
    handleFileChange(file) {
      this.confirmForm.screenshot = file.raw
    },
    async submitConfirm() {
      if (!this.confirmForm.transferTime) {
        this.$message.warning('请选择转账时间')
        return
      }
      if (!this.confirmForm.payChannel) {
        this.$message.warning('请选择支付渠道')
        return
      }

      this.confirmLoading = true
      try {
        const formData = new FormData()
        formData.append('rechargeId', this.currentRecharge.rechargeId)
        formData.append('transferTime', this.confirmForm.transferTime)
        formData.append('payChannel', this.confirmForm.payChannel)
        if (this.confirmForm.screenshot) {
          formData.append('screenshot', this.confirmForm.screenshot)
        }

        await confirmTransfer(formData)

        this.$message.success('已提交转账信息，请等待审核')
        this.showConfirmDialog = false
        this.showRechargeDialog = false
        this.resetRecharge()
        this.loadHistory()
        this.loadBalance()
      } finally {
        this.confirmLoading = false
      }
    },
    cancelRecharge() {
      this.resetRecharge()
    },
    resetRecharge() {
      this.selectedConfigId = null
      this.selectedQrcodeId = null
      this.currentRecharge = null
      this.qrcodeList = []
      this.selectedQrcode = null
      this.confirmForm = {
        transferTime: '',
        payChannel: '',
        screenshot: null
      }
    }
  }
}
</script>

<style scoped>
.recharge-container {
  padding: 20px;
}

.balance-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 30px;
  border-radius: 12px;
  text-align: center;
  margin-bottom: 30px;
}

.balance-label {
  font-size: 14px;
  opacity: 0.9;
}

.balance-amount {
  font-size: 48px;
  font-weight: bold;
  margin: 10px 0;
}

.recharge-dialog {
  padding: 10px 0;
}

.config-list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
}

.config-item {
  border: 2px solid #e4e7ed;
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
}

.config-item:hover {
  border-color: #409eff;
}

.config-item.selected {
  border-color: #409eff;
  background: #ecf5ff;
}

.config-amount {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}

.config-bonus {
  color: #f56c6c;
  font-size: 12px;
  margin: 5px 0;
}

.config-credits {
  color: #909399;
  font-size: 12px;
}

.payment-info {
  padding: 10px 0;
}

.recharge-summary {
  display: flex;
  justify-content: space-around;
  font-size: 16px;
  margin-bottom: 20px;
}

.highlight {
  color: #409eff;
  font-weight: bold;
}

.qrcode-section {
  text-align: center;
}

.qrcode-list {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-bottom: 20px;
}

.qrcode-item {
  cursor: pointer;
  border: 3px solid transparent;
  border-radius: 8px;
  padding: 10px;
}

.qrcode-item.selected {
  border-color: #409eff;
}

.qrcode-item img {
  width: 120px;
  height: 120px;
  object-fit: contain;
}

.qrcode-name {
  margin-top: 5px;
  font-size: 12px;
}

.remark-code {
  background: #f5f7fa;
  padding: 15px;
  border-radius: 8px;
  margin: 20px 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.remark-label {
  color: #606266;
}

.remark-value {
  font-size: 24px;
  font-weight: bold;
  color: #409eff;
  letter-spacing: 2px;
}

.confirm-section {
  text-align: center;
  margin-top: 20px;
}

.recharge-history {
  margin-top: 30px;
}

.recharge-history h3 {
  margin-bottom: 15px;
}
</style>

<!-- 暗黑模式覆盖（不影响亮色样式） -->
<style lang="scss">
html.dark,
html.theme-dark {
  .recharge-container {
    color: var(--bs-text-primary);
  }
  .config-item {
    border-color: var(--bs-border) !important;
    background: var(--bs-bg-dark) !important;
  }
  .config-item:hover {
    border-color: var(--bs-primary) !important;
  }
  .config-item.selected {
    border-color: var(--bs-primary) !important;
    background: rgba(255, 77, 77, 0.08) !important;
  }
  .config-amount {
    color: var(--bs-text-primary) !important;
  }
  .config-credits {
    color: var(--bs-text-tertiary) !important;
  }
  .remark-code {
    background: var(--bs-bg-dark-hover) !important;
  }
  .remark-label {
    color: var(--bs-text-secondary) !important;
  }
  .remark-value {
    color: var(--bs-primary) !important;
  }
  .highlight {
    color: var(--bs-primary) !important;
  }
  .qrcode-item.selected {
    border-color: var(--bs-primary) !important;
  }
  .recharge-history h3 {
    color: var(--bs-text-primary) !important;
  }
}
</style>
