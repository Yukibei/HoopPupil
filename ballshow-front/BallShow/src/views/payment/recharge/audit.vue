<template>
  <div class="recharge-audit-container">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="8">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-value">{{ statistics.pendingCount }}</div>
            <div class="stat-label">待审核</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-value">¥{{ statistics.pendingAmount }}</div>
            <div class="stat-label">待审核金额</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover">
          <div class="stat-card">
            <el-button type="primary" icon="Plus" @click="showQrcodeDialog = true">管理收款码</el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 待审核列表 -->
    <el-card class="table-card">
      <div slot="header" class="clearfix">
        <span>待审核充值</span>
        <el-button style="float: right;" type="text" @click="loadPendingList">
          <i class="el-icon-refresh"></i> 刷新
        </el-button>
      </div>

      <el-table :data="pendingList" v-loading="loading">
        <el-table-column prop="rechargeNo" label="充值单号" width="180" />
        <el-table-column prop="userId" label="用户ID" width="100" />
        <el-table-column prop="amount" label="金额" width="100">
          <template #default="{ row }">
            ¥{{ row.amount }}
          </template>
        </el-table-column>
        <el-table-column prop="credits" label="积分" width="80" />
        <el-table-column prop="remarkCode" label="备注码" width="120" />
        <el-table-column prop="payChannel" label="渠道" width="80">
          <template #default="{ row }">
            {{ row.payChannel === 'wechat' ? '微信' : row.payChannel === 'alipay' ? '支付宝' : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="transferTime" label="转账时间" width="160" />
        <el-table-column prop="createTime" label="申请时间" width="160" />
        <el-table-column label="凭证" width="100">
          <template #default="{ row }">
            <el-button v-if="row.screenshot" type="text" @click="previewImage(row.screenshot)">
              查看
            </el-button>
            <span v-else class="text-muted">无</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="success" size="mini" @click="handleApprove(row)">通过</el-button>
            <el-button type="danger" size="mini" @click="handleReject(row)">拒绝</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="pendingList.length === 0 && !loading" description="暂无待审核"></el-empty>
    </el-card>

    <!-- 拒绝原因弹窗 -->
    <el-dialog title="拒绝原因" :visible.sync="showRejectDialog" width="400px">
      <el-input
        v-model="rejectReason"
        type="textarea"
        :rows="4"
        placeholder="请输入拒绝原因（选填）"
      />
      <div slot="footer">
        <el-button @click="showRejectDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmReject">确定拒绝</el-button>
      </div>
    </el-dialog>

    <!-- 凭证预览 -->
    <el-dialog :visible.sync="showImageDialog" title="支付凭证" width="600px">
      <img :src="previewUrl" style="width: 100%;" />
    </el-dialog>

    <!-- 收款码管理 -->
    <el-dialog title="收款码管理" :visible.sync="showQrcodeDialog" width="800px">
      <el-upload
        :action="uploadUrl"
        :headers="uploadHeaders"
        :on-success="handleUploadSuccess"
        :show-file-list="false"
        accept="image/*"
      >
        <el-button type="primary" size="small">上传新收款码</el-button>
      </el-upload>

      <el-table :data="qrcodeList" style="margin-top: 20px;">
        <el-table-column prop="qrcodeType" label="类型" width="100">
          <template #default="{ row }">
            {{ row.qrcodeType === 'wechat' ? '微信' : '支付宝' }}
          </template>
        </el-table-column>
        <el-table-column prop="qrcodeName" label="名称" />
        <el-table-column label="收款码" width="150">
          <template #default="{ row }">
            <img :src="row.qrcodeUrl" style="width: 100px; height: 100px;" @click="previewImage(row.qrcodeUrl)" />
          </template>
        </el-table-column>
        <el-table-column prop="isDefault" label="默认" width="80">
          <template #default="{ row }">
            <el-tag v-if="row.isDefault === 1" type="success">是</el-tag>
            <el-tag v-else type="info">否</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150">
          <template #default="{ row }">
            <el-button v-if="row.isDefault !== 1" type="text" size="small" @click="setDefault(row)">设默认</el-button>
            <el-button type="text" size="small" @click="deleteQrcode(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script>
import {
  getPendingRecharges,
  approveRecharge,
  rejectRecharge,
  getRechargeStatistics,
  getPaymentQrcodes,
  deletePaymentQrcode
} from '@/api/payment/recharge'
import { getToken } from '@/utils/auth'

export default {
  name: 'RechargeAudit',
  data() {
    return {
      pendingList: [],
      statistics: {},
      qrcodeList: [],
      loading: false,
      showRejectDialog: false,
      showImageDialog: false,
      showQrcodeDialog: false,
      previewUrl: '',
      rejectReason: '',
      currentRow: null,
      uploadUrl: process.env.VUE_APP_BASE_API + '/payment/recharge/qrcode/add',
      uploadHeaders: { Authorization: 'Bearer ' + getToken() }
    }
  },
  created() {
    this.loadPendingList()
    this.loadStatistics()
    this.loadQrcodes()
  },
  methods: {
    async loadPendingList() {
      this.loading = true
      try {
        const { data } = await getPendingRecharges()
        this.pendingList = data || []
      } finally {
        this.loading = false
      }
    },
    async loadStatistics() {
      const { data } = await getRechargeStatistics()
      this.statistics = data || { pendingCount: 0, pendingAmount: 0 }
    },
    async loadQrcodes() {
      const { data } = await getPaymentQrcodes()
      this.qrcodeList = data || []
    },
    async handleApprove(row) {
      try {
        await this.$confirm('确认通过该充值申请？积分将立即到账。', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })

        await approveRecharge(row.rechargeId)
        this.$message.success('审核通过')
        this.loadPendingList()
        this.loadStatistics()
      } catch (e) {
        if (e !== 'cancel') {
          this.$message.error('操作失败')
        }
      }
    },
    handleReject(row) {
      this.currentRow = row
      this.rejectReason = ''
      this.showRejectDialog = true
    },
    async confirmReject() {
      try {
        await rejectRecharge(this.currentRow.rechargeId, this.rejectReason)
        this.$message.success('已拒绝')
        this.showRejectDialog = false
        this.loadPendingList()
        this.loadStatistics()
      } catch (e) {
        this.$message.error('操作失败')
      }
    },
    previewImage(url) {
      this.previewUrl = url
      this.showImageDialog = true
    },
    handleUploadSuccess() {
      this.$message.success('上传成功')
      this.loadQrcodes()
    },
    async setDefault(row) {
      // TODO: 调用设置默认接口
      this.$message.success('已设为默认')
      this.loadQrcodes()
    },
    async deleteQrcode(row) {
      try {
        await this.$confirm('确认删除该收款码？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })

        await deletePaymentQrcode(row.qrcodeId)
        this.$message.success('删除成功')
        this.loadQrcodes()
      } catch (e) {
        if (e !== 'cancel') {
          this.$message.error('删除失败')
        }
      }
    }
  }
}
</script>

<style scoped>
.recharge-audit-container {
  padding: 20px;
}

.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  text-align: center;
  padding: 20px;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #409eff;
}

.stat-label {
  color: #909399;
  margin-top: 10px;
}

.table-card {
  margin-top: 20px;
}

.text-muted {
  color: #909399;
  font-size: 12px;
}
</style>
