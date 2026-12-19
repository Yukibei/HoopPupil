<template>
  <div class="app-container player-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-content">
        <div class="header-text">
          <h1 class="page-title">球员管理</h1>
          <p class="page-desc">管理系统内的球员信息、球衣号码、位置等数据</p>
        </div>
        <div class="header-stats">
          <div class="stat-pill">
            <span class="stat-num">{{ total }}</span>
            <span class="stat-label">球员总数</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 搜索和操作栏 -->
    <el-card class="search-card" shadow="never">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" class="search-form">
        <el-form-item label="球员姓名" prop="playerName" class="search-item">
          <el-input
            v-model="queryParams.playerName"
            placeholder="搜索球员姓名"
            clearable
            class="search-input"
            @keyup.enter="handleQuery"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        
        <el-form-item label="所属球队" prop="teamId" class="search-item">
          <el-select v-model="queryParams.teamId" placeholder="选择球队" clearable class="search-select">
            <el-option v-for="team in teamList" :key="team.teamId" :label="getDisplayTeamName(team.teamName)" :value="team.teamId" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="场上位置" prop="position" class="search-item">
          <el-select v-model="queryParams.position" placeholder="选择位置" clearable class="search-select">
            <el-option label="控球后卫 (PG)" value="PG" />
            <el-option label="得分后卫 (SG)" value="SG" />
            <el-option label="小前锋 (SF)" value="SF" />
            <el-option label="大前锋 (PF)" value="PF" />
            <el-option label="中锋 (C)" value="C" />
          </el-select>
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
          <el-button type="primary" @click="handleAdd" v-hasPermi="['basketball:player:add']" class="btn-add">
            <el-icon><Plus /></el-icon>
            新增球员
          </el-button>
          <el-button type="danger" plain :disabled="multiple" @click="handleDelete" v-hasPermi="['basketball:player:remove']" class="btn-danger">
            <el-icon><Delete /></el-icon>
            批量删除
          </el-button>
        </div>
        <div class="action-right">
          <el-button @click="handleSyncTeams" class="btn-default" v-hasPermi="['basketball:player:edit']">
            <el-icon><Refresh /></el-icon>
            同步球队归属
          </el-button>
          <el-button @click="handleExport" v-hasPermi="['basketball:player:export']" class="btn-export">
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
        :data="playerList" 
        @selection-change="handleSelectionChange"
        class="player-table"
        row-key="playerId"
      >
        <el-table-column type="selection" width="50" align="center" />
        
        <el-table-column label="球员" align="center" min-width="180" class-name="first-data-column">
          <template #default="scope">
            <div class="player-cell">
              <div class="player-avatar" :style="{ background: getAvatarGradient(scope.row) }">
                {{ getDisplayPlayerName(scope.row.playerName)?.[0] || '?' }}
              </div>
              <div class="player-info">
                <span class="player-name">{{ getDisplayPlayerName(scope.row.playerName) || '-' }}</span>
                <span class="player-id">ID: {{ scope.row.playerId }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="球队" align="center" min-width="180">
          <template #default="scope">
            <div class="team-cell">
              <el-tag v-if="scope.row.teamName || getTeamName(scope.row.teamId)" class="team-tag">
                {{ getDisplayTeamName(scope.row.teamName || getTeamName(scope.row.teamId)) }}
              </el-tag>
              <span v-else class="text-muted">未分配</span>
              <span v-if="scope.row.teamId" class="team-id-inline">TeamID: {{ scope.row.teamId }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="外部ID" align="center" width="120">
          <template #default="scope">
            <span v-if="scope.row.externalPlayerId" class="time-text">{{ scope.row.externalPlayerId }}</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        
        <el-table-column label="球衣号码" align="center" width="100">
          <template #default="scope">
            <span class="jersey-number">{{ scope.row.jerseyNumber || '-' }}</span>
          </template>
        </el-table-column>
        
        <el-table-column label="位置" align="center" width="100">
          <template #default="scope">
            <el-tag v-if="scope.row.position" :type="getPositionType(scope.row.position)" size="small">
              {{ scope.row.position }}
            </el-tag>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        
        <el-table-column label="身高" align="center" width="90">
          <template #default="scope">
            <span v-if="scope.row.height">{{ scope.row.height }}cm</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        
        <el-table-column label="体重" align="center" width="90">
          <template #default="scope">
            <span v-if="scope.row.weight">{{ scope.row.weight }}kg</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        
        <el-table-column label="状态" align="center" width="90">
          <template #default="scope">
            <span
              class="status-tag"
              :class="scope.row.status === '0' ? 'status-tag--active' : 'status-tag--inactive'"
            >
              {{ scope.row.status === '0' ? '活跃' : '离队' }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="来源" align="center" width="120">
          <template #default="scope">
            <span v-if="scope.row.dataSource" class="time-text">{{ scope.row.dataSource }}</span>
            <span v-else class="text-muted">本地</span>
          </template>
        </el-table-column>

        <el-table-column label="最近同步" align="center" width="170">
          <template #default="scope">
            <span class="time-text">{{ formatDate(scope.row.lastSyncTime) }}</span>
          </template>
        </el-table-column>
        
        <el-table-column label="创建时间" align="center" width="160">
          <template #default="scope">
            <span class="time-text">{{ formatDate(scope.row.createTime) }}</span>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" align="center" width="180" fixed="right">
          <template #default="scope">
            <div class="table-actions">
              <el-tooltip content="AI 数据解读" placement="top">
                <el-button v-hasPermi="['ai:assistant:chat']" link type="primary" class="action-btn" @click="openPlayerInsight(scope.row)">
                  <el-icon><ChatDotRound /></el-icon>
                </el-button>
              </el-tooltip>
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

    <!-- 添加或修改球员对话框 -->
    <el-dialog :title="title" v-model="open" width="600px" append-to-body class="player-dialog">
      <el-form ref="playerRef" :model="form" :rules="rules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="球员姓名" prop="playerName">
              <el-input v-model="form.playerName" placeholder="请输入球员姓名" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所属球队" prop="teamId">
              <el-select v-model="form.teamId" placeholder="选择球队" style="width: 100%">
                <el-option v-for="team in teamList" :key="team.teamId" :label="getDisplayTeamName(team.teamName)" :value="team.teamId" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="球衣号码" prop="jerseyNumber">
              <el-input v-model="form.jerseyNumber" placeholder="如: 23" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="场上位置" prop="position">
              <el-select v-model="form.position" placeholder="选择位置" style="width: 100%">
                <el-option label="控球后卫 (PG)" value="PG" />
                <el-option label="得分后卫 (SG)" value="SG" />
                <el-option label="小前锋 (SF)" value="SF" />
                <el-option label="大前锋 (PF)" value="PF" />
                <el-option label="中锋 (C)" value="C" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="身高 (cm)" prop="height">
              <el-input-number v-model="form.height" :min="150" :max="230" placeholder="身高" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="体重 (kg)" prop="weight">
              <el-input-number v-model="form.weight" :min="40" :max="150" placeholder="体重" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-form-item label="头像URL" prop="avatarUrl">
          <el-input v-model="form.avatarUrl" placeholder="球员头像图片地址" />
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

<script setup name="Player">
import { getCurrentInstance, ref, reactive, onMounted, toRefs } from 'vue'
import { listPlayer, getPlayer, delPlayer, addPlayer, updatePlayer, syncPlayerTeams } from "@/api/basketball/player/player"
import { listTeamAll } from "@/api/basketball/player/team"
import { Search, Refresh, Plus, Delete, Edit, Download, ChatDotRound } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
const router = useRouter()
function openPlayerInsight(player) {
  router.push({ path: '/ai-center/assistant', query: { playerId: player.playerId } })
}

const { proxy } = getCurrentInstance()

const playerList = ref([])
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
    playerName: null,
    teamId: null,
    jerseyNumber: null,
    position: null,
    height: null,
    weight: null,
  },
  rules: {
    playerName: [{ required: true, message: "球员姓名不能为空", trigger: "blur" }],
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

const PLAYER_NAME_ZH_MAP = {
  'Stephen Curry': '斯蒂芬-库里',
  'Curry': '库里',
  'LeBron James': '勒布朗-詹姆斯',
  'James Harden': '詹姆斯-哈登',
  'Kevin Durant': '凯文-杜兰特',
  'Kawhi Leonard': '科怀-伦纳德',
  'Jayson Tatum': '杰森-塔图姆',
  'Luka Doncic': '卢卡-东契奇',
  'Nikola Jokic': '尼古拉-约基奇',
  'Giannis Antetokounmpo': '扬尼斯-阿德托昆博',
  'Kyrie Irving': '凯里-欧文',
  'Klay Thompson': '克莱-汤普森',
  'Anthony Davis': '安东尼-戴维斯',
  'Jimmy Butler': '吉米-巴特勒',
  'Damian Lillard': '达米安-利拉德',
  'Joel Embiid': '乔尔-恩比德',
  'Ja Morant': '贾-莫兰特',
  'Paul George': '保罗-乔治',
  'Russell Westbrook': '拉塞尔-威斯布鲁克',
  'Devin Booker': '德文-布克'
}

function getDisplayTeamName(teamName) {
  if (!teamName) return teamName
  return TEAM_NAME_ZH_MAP[teamName] || teamName
}

function getDisplayPlayerName(playerName) {
  if (!playerName) return playerName
  return PLAYER_NAME_ZH_MAP[playerName] || playerName
}

// 获取球队列表
function getTeamList() {
  listTeamAll().then(res => {
    teamList.value = res.rows || res.data || []
  })
}

function getTeamName(teamId) {
  if (!teamId) return null
  const team = teamList.value.find(t => t.teamId === teamId)
  return team?.teamName
}

function getAvatarGradient(row) {
  const gradients = [
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
    'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
    'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)'
  ]
  const idx = (row.playerId || 0) % gradients.length
  return gradients[idx]
}

function getPositionType(position) {
  const types = { 'PG': 'primary', 'SG': 'success', 'SF': 'warning', 'PF': 'danger', 'C': 'info' }
  return types[position] || 'info'
}

function formatDate(date) {
  if (!date) return '-'
  return date.substring(0, 19).replace('T', ' ')
}

/** 查询球员管理列表 */
function getList() {
  loading.value = true
  listPlayer(queryParams.value).then(response => {
    playerList.value = response.rows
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
    playerId: null,
    playerName: null,
    teamId: null,
    jerseyNumber: null,
    position: null,
    height: null,
    weight: null,
    avatarUrl: null,
    status: '0',
    remark: null,
  }
  proxy.resetForm("playerRef")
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
  ids.value = selection.map(item => item.playerId)
  single.value = selection.length !== 1
  multiple.value = !selection.length
}

/** 新增按钮操作 */
function handleAdd() {
  reset()
  open.value = true
  title.value = "添加球员"
}

/** 修改按钮操作 */
function handleUpdate(row) {
  reset()
  const _playerId = row.playerId || ids.value
  getPlayer(_playerId).then(response => {
    form.value = response.data
    open.value = true
    title.value = "修改球员"
  })
}

/** 提交按钮 */
function submitForm() {
  proxy.$refs["playerRef"].validate(valid => {
    if (valid) {
      if (form.value.playerId != null) {
        updatePlayer(form.value).then(response => {
          proxy.$modal.msgSuccess("修改成功")
          open.value = false
          getList()
        })
      } else {
        addPlayer(form.value).then(response => {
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
  const _playerIds = row.playerId || ids.value
  proxy.$modal.confirm('是否确认删除选中的球员？').then(() => {
    return delPlayer(_playerIds)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess("删除成功")
  }).catch(() => {})
}

function handleSyncTeams() {
  proxy.$modal.confirm('确认要根据NBA球星模板同步球员球队归属吗？').then(() => {
    return syncPlayerTeams()
  }).then((res) => {
    proxy.$modal.msgSuccess(res.msg || '同步成功')
    getTeamList()
    getList()
  }).catch(() => {})
}

/** 导出按钮操作 */
function handleExport() {
  proxy.download('basketball/player/export', {
    ...queryParams.value
  }, `player_${new Date().getTime()}.xlsx`)
}

onMounted(() => {
  getTeamList()
  getList()
})
</script>

<style scoped>
.player-page {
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
  color: var(--bs-primary);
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

.search-input,
.search-select {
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

.player-table {
  --el-table-border-color: var(--bs-border);
  --el-table-header-bg-color: var(--bs-bg-darker);
}

.player-table :deep(.el-table__header th),
.player-table :deep(.el-table__body td) {
  padding: 8px 12px;
}

.player-table :deep(.el-table__header th) {
  font-weight: 600;
  color: var(--bs-text-secondary);
  background: linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 10%, transparent), color-mix(in srgb, var(--bs-bg-darker) 90%, transparent));
}

.player-table :deep(td.first-data-column .cell),
.player-table :deep(th.first-data-column .cell) {
  padding-left: 48px;
}

.player-table :deep(.el-table__row) {
  transition: all 0.2s;
}

.player-table :deep(.el-table__row:hover > td) {
  background: color-mix(in srgb, var(--bs-primary) 8%, var(--bs-bg-dark-hover)) !important;
}

.player-table :deep(.el-table__body tr:nth-child(2n) > td) {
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

.player-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.player-avatar {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 700;
  color: #fff;
  flex-shrink: 0;
}

.player-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.player-name {
  font-weight: 600;
  color: var(--bs-text-primary);
}

.player-id {
  font-size: 12px;
  color: var(--bs-text-tertiary);
}

.team-tag {
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  color: #fff;
  border: none;
  font-weight: 500;
}

.team-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.team-id-inline {
  font-size: 12px;
  color: var(--bs-text-tertiary);
}

.jersey-number {
  font-weight: 700;
  font-size: 16px;
  color: var(--bs-primary);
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
.player-dialog :deep(.el-dialog__header) {
  border-bottom: 1px solid var(--bs-border);
  padding: 16px 20px;
}

.player-dialog :deep(.el-dialog__title) {
  font-weight: 600;
  font-size: 16px;
}

.player-dialog :deep(.el-dialog__footer) {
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
