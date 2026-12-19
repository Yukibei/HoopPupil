<template>
  <div class="app-container court-manage-page">
    <!-- 筛选栏 -->
    <div class="filter-bar">
      <div class="filter-row filter-main">
        <div class="filter-group">
          <label class="filter-label">球场名称</label>
          <el-input v-model="queryParams.courtName" clearable placeholder="搜索球场名称" class="filter-input filter-input--pill" @keyup.enter="handleQuery">
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
        </div>
        <div class="filter-group">
          <label class="filter-label">状态</label>
          <el-select v-model="queryParams.status" clearable placeholder="全部状态" class="filter-input filter-input--pill">
            <el-option label="正常" value="0" />
            <el-option label="停用" value="1" />
          </el-select>
        </div>
      </div>
      <div class="filter-row filter-actions filter-actions--icon">
        <el-tooltip content="查询" placement="top">
          <el-button circle type="primary" class="action-icon-btn action-icon-btn--primary" aria-label="查询" @click="handleQuery">
            <el-icon><Search /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="重置" placement="top">
          <el-button circle class="action-icon-btn action-icon-btn--secondary" aria-label="重置" @click="handleReset">
            <el-icon><Refresh /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="新增球场" placement="top">
          <el-button
            v-hasPermi="['basketball:court:add']"
            circle
            class="action-icon-btn action-icon-btn--add"
            aria-label="新增球场"
            @click="handleAdd"
          >
            <el-icon><Plus /></el-icon>
          </el-button>
        </el-tooltip>
      </div>
    </div>

    <!-- 球场列表 -->
    <div class="court-manage-card">
      <div class="section-title">
        <el-icon><MapLocation /></el-icon>
        <span>球场列表</span>
        <el-tag v-if="total > 0" type="info" size="small" class="total-badge">共 {{ total }} 个</el-tag>
      </div>
      <el-table v-loading="loading" :data="courtList" class="court-table" border style="width: 100%" table-layout="fixed">
        <el-table-column label="封面" width="110" align="center" class-name="cover-column">
          <template #default="{ row }">
            <div class="cover-cell">
              <el-image v-if="row.coverImg" :src="row.coverImg" fit="cover" class="cover-thumb" />
              <div v-else class="cover-thumb-placeholder">
                <el-icon><Picture /></el-icon>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="球场名称" prop="courtName" min-width="130" show-overflow-tooltip />
        <el-table-column label="地址" prop="address" min-width="160" show-overflow-tooltip />
        <el-table-column label="场地数" width="100" align="center" class-name="court-count-column">
          <template #default="{ row }">
            <el-tag size="small" type="success">{{ Math.max(1, parseInt(row.courtCount, 10) || 1) }} 块</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="价格" min-width="105" align="center">
          <template #default="{ row }">
            <span class="price-cell">¥{{ Number(row.price ?? 0).toFixed(2) }}/时</span>
          </template>
        </el-table-column>
        <el-table-column label="营业时间" width="120">
          <template #default="{ row }">{{ row.openTime || '08:00' }} - {{ row.closeTime || '22:00' }}</template>
        </el-table-column>
        <el-table-column label="联系电话" prop="phone" min-width="120" show-overflow-tooltip />
        <el-table-column label="状态" width="85" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === '1' ? 'danger' : 'success'" size="small" effect="plain">{{ row.status === '1' ? '停用' : '正常' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" align="center" fixed="right" class-name="court-op-column">
          <template #default="{ row }">
            <div class="court-op-btns">
              <el-button type="primary" size="small" class="op-btn" @click="handleEdit(row)" v-hasPermi="['basketball:court:edit']">
                <el-icon><Edit /></el-icon> 编辑
              </el-button>
              <el-button type="danger" size="small" plain class="op-btn" @click="handleDelete(row)" v-hasPermi="['basketball:court:remove']">
                <el-icon><Delete /></el-icon> 删除
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!loading && !courtList.length" description="暂无球场数据，点击「新增球场」添加" :image-size="80" class="court-empty" />
      <pagination v-show="total > 0" :total="total" :page-sizes="[8, 16, 24, 32]" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" class="court-pagination" />
    </div>

    <CourtForm v-model="formVisible" :edit-data="editData" @success="getList" />
  </div>
</template>

<script setup name="CourtManage">
import { getCurrentInstance, ref, reactive } from 'vue'
import { Search, Refresh, Plus, MapLocation, Picture, Edit, Delete } from '@element-plus/icons-vue'
import { listCourt, delCourt } from '@/api/basketball/venue/court'
import CourtForm from './components/CourtForm.vue'

const { proxy } = getCurrentInstance()

const loading = ref(false)
const courtList = ref([])
const total = ref(0)
const formVisible = ref(false)
const editData = ref(null)

const queryParams = reactive({ pageNum: 1, pageSize: 8, courtName: '', status: undefined })

function getList() {
  loading.value = true
  listCourt(queryParams).then(res => {
    courtList.value = res.rows || []
    total.value = res.total || 0
  }).catch(() => {}).finally(() => { loading.value = false })
}

function handleQuery() {
  queryParams.pageNum = 1
  getList()
}

function handleReset() {
  queryParams.pageNum = 1
  queryParams.courtName = ''
  queryParams.status = undefined
  getList()
}

function handleAdd() {
  editData.value = null
  formVisible.value = true
}

function handleEdit(row) {
  editData.value = { ...row }
  formVisible.value = true
}

function handleDelete(row) {
  proxy.$modal.confirm(`确认删除球场"${row.courtName}"吗？删除后该球场的预约记录将无法关联显示。`).then(() => {
    return delCourt(row.courtId)
  }).then(() => {
    proxy.$modal.msgSuccess('删除成功')
    getList()
  }).catch(() => {})
}

getList()
</script>

<style scoped>
.court-manage-page { padding-bottom: 24px; }
.filter-bar {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 24px;
  padding: 20px 24px;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: 12px;
}
.filter-row { display: flex; align-items: center; flex-wrap: wrap; gap: 20px; }
.filter-main { gap: 24px; }
.filter-group { display: flex; flex-direction: column; gap: 6px; }
.filter-label { font-size: 12px; font-weight: 600; color: var(--bs-text-secondary); }
.filter-input { width: 200px; min-width: 160px; }
.filter-input--pill :deep(.el-input__wrapper),
.filter-input--pill :deep(.el-select__wrapper) {
  min-height: 46px;
  padding-inline: 16px;
  border-radius: 999px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--bs-bg-dark-hover, #f8fafc) 78%, #ffffff 22%), var(--bs-bg-dark, #ffffff));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.82),
    0 10px 24px rgba(15, 23, 42, 0.06);
}
.filter-input--pill :deep(.el-input__wrapper.is-focus),
.filter-input--pill :deep(.el-select__wrapper.is-focused) {
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--bs-primary, #2563eb) 16%, transparent),
    0 12px 28px rgba(37, 99, 235, 0.12);
}
.filter-input--pill :deep(.el-input__prefix),
.filter-input--pill :deep(.el-select__placeholder),
.filter-input--pill :deep(.el-input__inner),
.filter-input--pill :deep(.el-select__selected-item) {
  color: var(--bs-text-primary);
}
.filter-actions { padding-top: 8px; margin-top: 4px; border-top: 1px solid var(--bs-border); gap: 16px; }
.filter-actions--icon { gap: 12px; }
.action-icon-btn {
  width: 46px;
  height: 46px;
  border: 1px solid var(--bs-border);
  color: var(--bs-text-secondary);
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--bs-bg-dark-hover, #f8fafc) 80%, #ffffff 20%),
      var(--bs-bg-dark, #ffffff)
    ) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.78),
    0 12px 24px rgba(15, 23, 42, 0.08);
  transition: transform var(--bs-transition-base), box-shadow var(--bs-transition-base), color var(--bs-transition-base);
}
.action-icon-btn :deep(.el-icon) { font-size: 16px; }
.action-icon-btn:hover {
  color: var(--bs-text-primary);
  transform: translateY(-2px) scale(1.02);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.88),
    0 16px 30px rgba(15, 23, 42, 0.12);
}
.action-icon-btn--primary {
  border-color: transparent;
  color: #fff;
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light)) !important;
  box-shadow: 0 14px 28px color-mix(in srgb, var(--bs-primary, #2563eb) 28%, transparent);
}
.action-icon-btn--primary:hover {
  color: #fff;
  box-shadow: 0 18px 34px color-mix(in srgb, var(--bs-primary, #2563eb) 36%, transparent);
}
.action-icon-btn--add {
  border-color: transparent;
  color: #fff;
  background: linear-gradient(135deg, #10b981, #34d399) !important;
  box-shadow: 0 14px 28px rgba(16, 185, 129, 0.28);
}
.action-icon-btn--add:hover {
  color: #fff;
  box-shadow: 0 18px 34px rgba(16, 185, 129, 0.34);
}

.court-manage-card {
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: 12px;
  padding: 24px;
  min-height: 320px;
}
.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  margin-bottom: 20px;
}
.total-badge { margin-left: 8px; }

.court-table {
  --el-table-border-color: var(--bs-border);
  --el-table-header-bg-color: var(--bs-bg-darker);
  width: 100% !important;
}
.court-table :deep(.el-table) { width: 100% !important; }
.court-table :deep(.el-table__header th),
.court-table :deep(.el-table__body td) { padding: 12px 16px; }
.court-table :deep(.el-table__header th .cell) { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.court-table :deep(.el-table__header th) {
  font-weight: 600;
  color: var(--bs-text-secondary);
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 10%, transparent), color-mix(in srgb, var(--bs-bg-darker) 90%, transparent));
}
.court-table :deep(.el-table__body tr:nth-child(2n) > td) {
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 72%, transparent);
}
.court-table :deep(.el-table__row:hover > td) {
  background: color-mix(in srgb, var(--bs-primary) 8%, var(--bs-bg-dark-hover)) !important;
}

.court-table :deep(.el-tag) {
  border-radius: 999px;
  border: none;
  font-weight: 600;
  padding: 0 10px;
}

/* 场地数列：保证标签与数值完整显示，避免截断或多余符号 */
.court-table :deep(.court-count-column .cell) {
  white-space: nowrap;
  overflow: visible;
  text-overflow: unset;
}
.court-table :deep(.court-count-column) .el-tag { white-space: nowrap; }

/* 封面列：独立居中，避免挤压 */
.court-table :deep(.cover-column .cell) {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 8px !important;
}
.cover-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.cover-thumb {
  width: 56px;
  height: 56px;
  border-radius: 8px;
  object-fit: cover;
  display: block;
  border: 1px solid var(--bs-border);
}
.cover-thumb-placeholder {
  width: 56px;
  height: 56px;
  border-radius: 8px;
  background: var(--bs-bg-darker);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--bs-text-tertiary);
  font-size: 20px;
  flex-shrink: 0;
  border: 1px solid var(--bs-border);
}

.price-cell { font-weight: 600; color: var(--bs-primary); font-size: 14px; white-space: nowrap; }

/* 操作列：与其他表格一致的小按钮样式 */
.court-table :deep(.court-op-column) { min-width: 180px; }
.court-op-btns {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex-shrink: 0;
}
.court-op-btns .op-btn {
  margin: 0;
  padding: 5px 10px;
  font-size: 12px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
  font-weight: 600;
  transition: all var(--bs-transition-base);
}
.court-op-btns .op-btn:hover { transform: translateY(-1px); }
.court-empty { padding: 48px 0; }
.court-empty :deep(.el-empty__description) { color: var(--bs-text-secondary); }
.court-pagination { margin-top: 20px; }

.court-pagination :deep(.el-pagination .btn-prev),
.court-pagination :deep(.el-pagination .btn-next),
.court-pagination :deep(.el-pagination .el-pager li) {
  min-width: 32px;
  height: 32px;
  border-radius: 10px;
  border: 1px solid var(--bs-border);
  background: var(--bs-bg-dark);
  color: var(--bs-text-secondary);
  transition: all var(--bs-transition-base);
}

.court-pagination :deep(.el-pagination .el-pager li.is-active) {
  color: #fff;
  border-color: transparent;
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  box-shadow: var(--bs-shadow-glow-primary);
}
</style>
