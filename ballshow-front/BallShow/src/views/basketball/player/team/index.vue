<template>
  <div class="app-container team-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-content">
        <div class="header-text">
          <h1 class="page-title">球队管理</h1>
          <p class="page-desc">管理系统内的球队信息、主场场馆、球队简介等数据</p>
        </div>
        <div class="header-stats">
          <div class="stat-pill">
            <span class="stat-num">{{ total }}</span>
            <span class="stat-label">球队总数</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 搜索和操作栏 -->
    <el-card class="search-card" shadow="never">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" class="search-form">
        <el-form-item label="球队名称" prop="teamName" class="search-item">
          <el-input
            v-model="queryParams.teamName"
            placeholder="搜索球队名称"
            clearable
            class="search-input"
            @keyup.enter="handleQuery"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        
        <el-form-item label="主场地" prop="homeVenue" class="search-item">
          <el-input
            v-model="queryParams.homeVenue"
            placeholder="搜索主场"
            clearable
            class="search-input"
            @keyup.enter="handleQuery"
          />
        </el-form-item>
        
        <el-form-item class="search-actions">
          <el-button type="primary" @click="handleQuery" class="btn-primary">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetQuery" class="btn-default">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
      
      <el-divider />
      
      <div class="table-actions">
        <div class="action-left">
          <el-button type="primary" @click="handleAdd" v-hasPermi="['basketball:team:add']" class="btn-add">
            <el-icon><Plus /></el-icon>
            新增球队
          </el-button>
          <el-button type="danger" plain :disabled="multiple" @click="handleDelete" v-hasPermi="['basketball:team:remove']" class="btn-danger">
            <el-icon><Delete /></el-icon>
            批量删除
          </el-button>
        </div>
        <div class="action-right">
          <el-button @click="handleExport" v-hasPermi="['basketball:team:export']" class="btn-export">
            <el-icon><Download /></el-icon>
            导出数据
          </el-button>
          <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
        </div>
      </div>
    </el-card>

    <!-- 数据表格 -->
    <el-card class="table-card" shadow="never">
      <el-table 
        v-loading="loading" 
        :data="teamList" 
        @selection-change="handleSelectionChange"
        class="team-table"
        row-key="teamId"
      >
        <el-table-column type="selection" width="50" align="center" />
        
        <el-table-column label="球队" align="center" min-width="200" class-name="first-data-column">
          <template #default="scope">
            <div class="team-cell">
              <div class="team-logo" :style="{ background: getTeamColor(scope.row.teamColor) }">
                {{ getDisplayTeamName(scope.row.teamName)?.[0] || '?' }}
              </div>
              <div class="team-info">
                <span class="team-name">{{ getDisplayTeamName(scope.row.teamName) || '-' }}</span>
                <span class="team-id">ID: {{ scope.row.teamId }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="球衣颜色" align="center" width="120">
          <template #default="scope">
            <div class="color-display">
              <span class="color-dot" :style="{ background: getTeamColor(scope.row.teamColor) }"></span>
              <span class="color-text">{{ scope.row.teamColor || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="主场" align="center" min-width="120">
          <template #default="scope">
            <span class="venue-text">{{ scope.row.homeVenue || '-' }}</span>
          </template>
        </el-table-column>
        
        <el-table-column label="简介" align="center" min-width="180">
          <template #default="scope">
            <el-tooltip :content="scope.row.description" placement="top" v-if="scope.row.description">
              <span class="desc-text">{{ scope.row.description }}</span>
            </el-tooltip>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        
        <el-table-column label="状态" align="center" width="80">
          <template #default="scope">
            <span
              class="status-tag"
              :class="scope.row.status === '0' ? 'status-tag--active' : 'status-tag--inactive'"
            >
              {{ scope.row.status === '0' ? '正常' : '停用' }}
            </span>
          </template>
        </el-table-column>
        
        <el-table-column label="创建时间" align="center" width="160">
          <template #default="scope">
            <span class="time-text">{{ formatDate(scope.row.createTime) }}</span>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" align="center" width="140" fixed="right">
          <template #default="scope">
            <div class="table-actions">
              <el-tooltip content="编辑" placement="top">
                <el-button link type="primary" @click="handleUpdate(scope.row)" class="action-btn">
                  <el-icon><Edit /></el-icon>
                </el-button>
              </el-tooltip>
              <el-tooltip content="删除" placement="top">
                <el-button link type="danger" @click="handleDelete(scope.row)" class="action-btn">
                  <el-icon><Delete /></el-icon>
                </el-button>
              </el-tooltip>
            </div>
          </template>
        </el-table-column>
      </el-table>
      
      <div class="pagination-wrap">
        <pagination
          v-show="total > 0"
          :total="total"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          @pagination="getList"
        />
      </div>
    </el-card>

    <!-- 添加或修改球队对话框 -->
    <el-dialog :title="title" v-model="open" width="600px" append-to-body class="team-dialog">
      <el-form ref="teamRef" :model="form" :rules="rules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="球队名称" prop="teamName">
              <el-input v-model="form.teamName" placeholder="请输入球队名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="球衣颜色" prop="teamColor">
              <el-color-picker v-model="form.teamColor" show-alpha />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="24">
            <el-form-item label="主场" prop="homeVenue">
              <el-input v-model="form.homeVenue" placeholder="请输入主场名称" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-form-item label="球队简介" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入球队简介" />
        </el-form-item>
        
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio value="0">正常</el-radio>
            <el-radio value="1">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注信息" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="cancel">取消</el-button>
          <el-button type="primary" @click="submitForm">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="Team">
import { getCurrentInstance, ref, reactive, onMounted } from 'vue'
import { listTeam, getTeam, delTeam, addTeam, updateTeam } from "@/api/basketball/player/team"
import { Search, Refresh, Plus, Delete, Edit, Download } from '@element-plus/icons-vue'

const { proxy } = getCurrentInstance()

const teamList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref("")

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    teamName: null,
    homeVenue: null,
  },
  rules: {
    teamName: [{ required: true, message: "球队名称不能为空", trigger: "blur" }],
  }
})

const { queryParams, form, rules } = toRefs(data)

const TEAM_NAME_ZH_MAP = {
  'Atlanta Hawks': '亚特兰大老鹰',
  'Boston Celtics': '波士顿凯尔特人',
  'Brooklyn Nets': '布鲁克林篮网',
  'Charlotte Hornets': '夏洛特黄蜂',
  'Chicago Bulls': '芝加哥公牛',
  'Cleveland Cavaliers': '克利夫兰骑士',
  'Dallas Mavericks': '达拉斯独行侠',
  'Denver Nuggets': '丹佛掘金',
  'Detroit Pistons': '底特律活塞',
  'Golden State Warriors': '金州勇士',
  'Houston Rockets': '休斯敦火箭',
  'Indiana Pacers': '印第安纳步行者',
  'LA Clippers': '洛杉矶快船',
  'Los Angeles Clippers': '洛杉矶快船',
  'Los Angeles Lakers': '洛杉矶湖人',
  'Lakers': '洛杉矶湖人',
  'Memphis Grizzlies': '孟菲斯灰熊',
  'Miami Heat': '迈阿密热火',
  'Milwaukee Bucks': '密尔沃基雄鹿',
  'Minnesota Timberwolves': '明尼苏达森林狼',
  'New Orleans Pelicans': '新奥尔良鹈鹕',
  'New York Knicks': '纽约尼克斯',
  'Oklahoma City Thunder': '俄克拉荷马城雷霆',
  'Orlando Magic': '奥兰多魔术',
  'Philadelphia 76ers': '费城76人',
  'Phoenix Suns': '菲尼克斯太阳',
  'Portland Trail Blazers': '波特兰开拓者',
  'Sacramento Kings': '萨克拉门托国王',
  'San Antonio Spurs': '圣安东尼奥马刺',
  'Toronto Raptors': '多伦多猛龙',
  'Utah Jazz': '犹他爵士',
  'Washington Wizards': '华盛顿奇才'
}

function getDisplayTeamName(teamName) {
  if (!teamName) return teamName
  return TEAM_NAME_ZH_MAP[teamName] || teamName
}

function getTeamColor(color) {
  return color || '#6366f1'
}

function formatDate(date) {
  if (!date) return '-'
  return date.substring(0, 19).replace('T', ' ')
}

/** 查询球队管理列表 */
function getList() {
  loading.value = true
  listTeam(queryParams.value).then(response => {
    teamList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

// 取消按钮
function cancel() {
  open.value = false
  reset()
}

// 表单重置
function reset() {
  form.value = {
    teamId: null,
    teamName: null,
    teamLogo: null,
    teamColor: null,
    homeVenue: null,
    description: null,
    status: '0',
    remark: null,
  }
  proxy.resetForm("teamRef")
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

/** 重置按钮操作 */
function resetQuery() {
  proxy.resetForm("queryRef")
  handleQuery()
}

// 多选框选中数据
function handleSelectionChange(selection) {
  ids.value = selection.map(item => item.teamId)
  single.value = selection.length !== 1
  multiple.value = !selection.length
}

/** 新增按钮操作 */
function handleAdd() {
  reset()
  open.value = true
  title.value = "添加球队"
}

/** 修改按钮操作 */
function handleUpdate(row) {
  reset()
  const _teamId = row.teamId || ids.value
  getTeam(_teamId).then(response => {
    form.value = response.data
    open.value = true
    title.value = "修改球队"
  })
}

/** 提交按钮 */
function submitForm() {
  proxy.$refs["teamRef"].validate(valid => {
    if (valid) {
      if (form.value.teamId != null) {
        updateTeam(form.value).then(response => {
          proxy.$modal.msgSuccess("修改成功")
          open.value = false
          getList()
        })
      } else {
        addTeam(form.value).then(response => {
          proxy.$modal.msgSuccess("新增成功")
          open.value = false
          getList()
        })
      }
    }
  })
}

/** 删除按钮操作 */
function handleDelete(row) {
  const _teamIds = row.teamId || ids.value
  proxy.$modal.confirm('是否确认删除选中的球队？').then(() => {
    return delTeam(_teamIds)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess("删除成功")
  }).catch(() => {})
}

/** 导出按钮操作 */
function handleExport() {
  proxy.download('basketball/team/export', {
    ...queryParams.value
  }, `team_${new Date().getTime()}.xlsx`)
}

onMounted(() => {
  getList()
})
</script>

<style scoped>
.team-page {
  padding: 20px 0 0 0;
}

/* 页面头部 */
.page-header {
  margin-bottom: 12px;
}

.header-content {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 16px 24px;
  background: linear-gradient(135deg, var(--bs-bg-dark) 0%, var(--bs-bg-darker) 100%);
  border-radius: 16px;
  border: 1px solid var(--bs-border);
}

.header-text {
  flex: 1;
}

.page-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--bs-text-primary);
  margin: 0 0 4px 0;
}

.page-desc {
  font-size: 14px;
  color: var(--bs-text-secondary);
  margin: 0;
}

.header-stats {
  flex-shrink: 0;
}

.stat-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 20px;
  background: var(--bs-bg-dark-hover);
  border-radius: 12px;
  border: 1px solid var(--bs-border);
}

.stat-num {
  font-size: 24px;
  font-weight: 700;
  color: #10b981;
}

.stat-label {
  font-size: 12px;
  color: var(--bs-text-tertiary);
}

/* 搜索卡片 */
.search-card {
  margin-bottom: 12px;
  border-radius: 12px;
}

.search-form {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.search-item {
  flex: 1;
  min-width: 180px;
  margin-bottom: 0;
}

.search-form :deep(.el-form-item) {
  align-items: center;
  margin-bottom: 0;
}

.search-form :deep(.el-form-item__label) {
  line-height: 32px;
  padding-bottom: 0;
}

.search-input {
  width: 100%;
}

.search-actions {
  display: flex;
  gap: 10px;
  margin-left: auto;
}

.btn-primary,
.btn-default,
.btn-add,
.btn-danger,
.btn-export {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border-radius: 8px;
  font-weight: 500;
}

.table-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.action-left,
.action-right {
  display: flex;
  gap: 10px;
}

/* 表格卡片 */
.table-card {
  border-radius: 12px;
}

.team-table {
  --el-table-border-color: var(--bs-border);
  --el-table-header-bg-color: var(--bs-bg-darker);
}

.team-table :deep(.el-table__header th),
.team-table :deep(.el-table__body td) {
  padding: 8px 12px;
}

.team-table :deep(.el-table__header th) {
  font-weight: 600;
  color: var(--bs-text-secondary);
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 10%, transparent), color-mix(in srgb, var(--bs-bg-darker) 90%, transparent));
}

.team-table :deep(td.first-data-column .cell),
.team-table :deep(th.first-data-column .cell) {
  padding-left: 48px;
}

.team-table :deep(.el-table__row) {
  transition: all 0.2s;
}

.team-table :deep(.el-table__row:hover > td) {
  background: color-mix(in srgb, var(--bs-primary) 8%, var(--bs-bg-dark-hover)) !important;
}

.team-table :deep(.el-table__body tr:nth-child(2n) > td) {
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 72%, transparent);
}

.status-tag {
  display: inline-block;
  padding: 2px 10px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 999px;
  border: none;
  white-space: nowrap;
  line-height: 1.5;
}

.status-tag--active {
  background: rgba(74, 222, 128, 0.15);
  color: var(--bs-success);
}

.status-tag--inactive {
  background: rgba(96, 165, 250, 0.15);
  color: var(--bs-info);
}

.team-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.team-logo {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 700;
  color: #fff;
  flex-shrink: 0;
}

.team-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.team-name {
  font-weight: 600;
  color: var(--bs-text-primary);
}

.team-id {
  font-size: 12px;
  color: var(--bs-text-tertiary);
}

.color-display {
  display: flex;
  align-items: center;
  gap: 8px;
}

.color-dot {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  border: 2px solid var(--bs-border);
}

.color-text {
  font-size: 13px;
  color: var(--bs-text-secondary);
}

.venue-text {
  font-size: 13px;
  color: var(--bs-text-primary);
}

.desc-text {
  font-size: 13px;
  color: var(--bs-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 150px;
  display: inline-block;
}

.text-muted {
  color: var(--bs-text-tertiary);
}

.time-text {
  font-size: 13px;
  color: var(--bs-text-secondary);
}

.table-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  padding: 6px;
  font-size: 16px;
}

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.pagination-wrap :deep(.el-pagination .btn-prev),
.pagination-wrap :deep(.el-pagination .btn-next),
.pagination-wrap :deep(.el-pagination .el-pager li) {
  min-width: 32px;
  height: 32px;
  border-radius: 10px;
  border: 1px solid var(--bs-border);
  background: var(--bs-bg-dark);
  color: var(--bs-text-secondary);
  transition: all var(--bs-transition-base);
}

.pagination-wrap :deep(.el-pagination .el-pager li.is-active) {
  color: #fff;
  border-color: transparent;
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  box-shadow: var(--bs-shadow-glow-primary);
}

/* 对话框 */
.team-dialog :deep(.el-dialog__header) {
  border-bottom: 1px solid var(--bs-border);
  padding: 16px 20px;
}

.team-dialog :deep(.el-dialog__title) {
  font-weight: 600;
  font-size: 16px;
}

.team-dialog :deep(.el-dialog__footer) {
  border-top: 1px solid var(--bs-border);
  padding: 16px 20px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* 响应式 */
@media (max-width: 768px) {
  .header-content {
    flex-direction: column;
    text-align: center;
  }
  
  .header-stats {
    width: 100%;
  }
  
  .stat-pill {
    flex-direction: row;
    justify-content: center;
    gap: 12px;
  }
  
  .search-form {
    flex-direction: column;
  }
  
  .search-item {
    width: 100%;
  }
  
  .search-actions {
    width: 100%;
    justify-content: center;
  }
  
  .table-actions {
    flex-direction: column;
    gap: 12px;
  }
  
  .action-left,
  .action-right {
    width: 100%;
    justify-content: center;
  }
}
</style>
