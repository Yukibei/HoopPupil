<template>
  <div>
    <div class="filter-bar">
      <div class="filter-row filter-main">
        <div class="filter-group">
          <label class="filter-label">预约状态</label>
          <el-select
            v-model="query.status"
            clearable
            placeholder="全部状态"
            class="filter-input filter-input--pill"
          >
            <el-option label="待确认" value="0" />
            <el-option label="已确认" value="1" />
            <el-option label="已取消" value="2" />
            <el-option label="已完成" value="3" />
          </el-select>
        </div>
      </div>
      <div class="filter-row filter-actions filter-actions--icon">
        <el-tooltip content="查询" placement="top">
          <el-button
            circle
            type="primary"
            class="action-icon-btn action-icon-btn--primary"
            aria-label="查询"
            @click="emit('search')"
          >
            <el-icon><Search /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="重置" placement="top">
          <el-button
            circle
            class="action-icon-btn action-icon-btn--secondary"
            aria-label="重置"
            @click="emit('reset')"
          >
            <el-icon><Refresh /></el-icon>
          </el-button>
        </el-tooltip>
      </div>
    </div>

    <div class="court-content">
      <div class="court-list-card">
        <div class="section-title">
          <el-icon><Calendar /></el-icon>
          <h3>我的预约</h3>
        </div>
        <el-table v-loading="loading" :data="bookingList" class="booking-table">
          <el-table-column label="预约ID" prop="bookingId" width="80" />
          <el-table-column label="球场" prop="courtName" min-width="140" show-overflow-tooltip />
          <el-table-column label="日期" prop="bookingDate" width="120" />
          <el-table-column label="时段" width="130">
            <template #default="{ row }">
              {{ row.startTime }} - {{ row.endTime }}
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90" align="center">
            <template #default="{ row }">
              <el-tag :type="bookingStatusType(row.status)" size="small" class="booking-status-tag">
                {{ bookingStatusText(row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="备注" prop="remark" min-width="120" show-overflow-tooltip />
          <el-table-column label="创建时间" prop="createTime" width="160" />
          <el-table-column
            label="操作"
            width="100"
            fixed="right"
            align="center"
            class-name="booking-op-column"
          >
            <template #default="{ row }">
              <el-button
                v-if="row.status === '0' || row.status === '1'"
                link
                type="danger"
                class="op-btn"
                @click="emit('cancel', row)"
              >
                取消
              </el-button>
              <span v-else class="text-muted">-</span>
            </template>
          </el-table-column>
        </el-table>
        <pagination
          v-show="total > 0"
          v-model:page="query.pageNum"
          v-model:limit="query.pageSize"
          :total="total"
          :page-sizes="[8, 16, 24, 32]"
          class="court-pagination"
          @pagination="emit('search')"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { Calendar, Refresh, Search } from '@element-plus/icons-vue'

defineProps({
  bookingList: {
    type: Array,
    default: () => []
  },
  bookingStatusText: {
    type: Function,
    required: true
  },
  bookingStatusType: {
    type: Function,
    required: true
  },
  loading: {
    type: Boolean,
    default: false
  },
  query: {
    type: Object,
    required: true
  },
  total: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['cancel', 'reset', 'search'])
</script>
