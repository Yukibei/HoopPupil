<template>
  <main class="match-workspace">
    <header class="match-hero">
      <div>
        <div class="match-hero__icon"><el-icon><Basketball /></el-icon></div>
        <h1>比赛管理</h1>
        <p>选一场比赛，查看比分、球员表现和投篮回放。</p>
      </div>
      <el-button v-hasPermi="['basketball:match:add']" type="primary" :icon="Plus" @click="editMatch()">新建比赛</el-button>
    </header>

    <div class="match-layout">
      <section class="match-surface match-list" aria-label="比赛列表">
        <form class="match-search" @submit.prevent="search">
          <el-input v-model="keyword" aria-label="搜索比赛名称" placeholder="搜索比赛名称" clearable @clear="search" />
          <el-button native-type="submit" :icon="Search">搜索</el-button>
        </form>
        <header class="match-list__header">
          <span>{{ total }} 场比赛</span>
          <el-button v-hasPermi="['basketball:match:export']" text :icon="Download" @click="exportMatches">导出</el-button>
        </header>
        <div class="match-list__items" v-loading="loading">
          <el-alert v-if="listError" title="比赛列表加载失败" type="error" :closable="false">
            <el-button text @click="loadMatches">重试</el-button>
          </el-alert>
          <el-empty v-else-if="!loading && !rows.length" description="没有找到比赛" :image-size="48" />
          <button
            v-for="match in rows"
            :key="match.matchId"
            type="button"
            class="match-item"
            :aria-pressed="!showUnassigned && String(match.matchId) === selectedId"
            @click="selectMatch(match.matchId)"
          >
            <span>{{ match.matchDate?.slice(0, 10) || '日期待定' }}</span>
            <strong>{{ match.matchName || '未命名比赛' }}</strong>
            <span>{{ match.season || match.venue || '—' }}</span>
          </button>
        </div>
        <el-pagination v-if="total > query.pageSize" small layout="prev, pager, next" :pager-count="5"
          :page-size="query.pageSize" :total="total" v-model:current-page="query.pageNum" @current-change="loadMatches" />
        <el-button v-if="canListStats" class="match-unassigned" text :type="showUnassigned ? 'primary' : undefined" @click="changePanel('unassigned')">未关联比赛的统计</el-button>
      </section>

      <section v-loading="detailLoading && !showUnassigned" class="match-surface match-detail" aria-label="比赛详情">
        <MatchBoxScore v-if="showUnassigned" key="unassigned" />
        <el-alert v-else-if="detailError" title="比赛详情加载失败" type="error" :closable="false">
          <el-button text @click="loadDetail(selectedId)">重试</el-button>
        </el-alert>
        <template v-else-if="selectedMatch">
          <header class="match-detail__header">
            <div>
              <h2>{{ selectedMatch.matchName || '未命名比赛' }}</h2>
              <p>{{ [selectedMatch.matchDate?.slice(0, 10), selectedMatch.venue, selectedMatch.season].filter(Boolean).join(' · ') || '待补充比赛信息' }}</p>
            </div>
            <el-dropdown v-if="canEdit || canDelete" trigger="click" @command="manageMatch">
              <el-button>管理比赛<el-icon class="el-icon--right"><ArrowDown /></el-icon></el-button>
              <template #dropdown><el-dropdown-menu>
                <el-dropdown-item v-if="canEdit" command="edit">编辑比赛</el-dropdown-item>
                <el-dropdown-item v-if="canDelete" command="delete">删除比赛</el-dropdown-item>
              </el-dropdown-menu></template>
            </el-dropdown>
          </header>
          <div class="match-score">
            <div><small>主队</small><strong>{{ teamName(selectedMatch.homeTeamId) || '待定' }}</strong></div>
            <span class="match-score__number">{{ selectedMatch.homeScore ?? '—' }} <small>:</small> {{ selectedMatch.awayScore ?? '—' }}</span>
            <div><small>客队</small><strong>{{ teamName(selectedMatch.awayTeamId) || '待定' }}</strong></div>
          </div>
          <p v-if="selectedMatch.description" class="match-description">{{ selectedMatch.description }}</p>
          <el-tabs :model-value="activePanel" @tab-change="changePanel">
            <el-tab-pane v-if="canListStats" name="stats" label="技术统计" />
            <el-tab-pane v-if="canListShots" name="review" label="投篮复盘" />
          </el-tabs>
          <MatchBoxScore v-if="activePanel === 'stats'" :key="selectedMatch.matchId" :match="selectedMatch" />
          <MatchShotReview v-if="activePanel === 'review'" :key="selectedMatch.matchId" :match="selectedMatch" />
        </template>
        <el-empty v-else-if="!detailLoading" description="选择一场比赛查看详情" :image-size="74" />
      </section>
    </div>

    <MatchEditor v-if="editing" :match="editing" :teams="teams" @close="editing = null" @saved="refreshMatches" />
  </main>
</template>

<script setup name="Match">
import { computed, onMounted, reactive, ref, getCurrentInstance, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowDown, Basketball, Download, Plus, Search } from '@element-plus/icons-vue'
import { delMatch, getMatch, listMatch } from '@/api/basketball/match/match'
import { listTeamAll } from '@/api/basketball/player/team'
import { checkPermi } from '@/utils/permission'
import MatchEditor from './components/MatchEditor.vue'
import MatchBoxScore from './components/MatchBoxScore.vue'
import MatchShotReview from './review/MatchShotReview.vue'

const route = useRoute()
const router = useRouter()
const { proxy } = getCurrentInstance()
const query = reactive({ pageNum: 1, pageSize: 10, matchName: '' })
const keyword = ref('')
const rows = ref([])
const teams = ref([])
const total = ref(0)
const selectedMatch = ref(null)
const editing = ref(null)
const loading = ref(false)
const detailLoading = ref(false)
const listError = ref(false)
const detailError = ref(false)
const selectedId = computed(() => typeof route.query.matchId === 'string' && /^\d+$/.test(route.query.matchId) ? route.query.matchId : '')
const canEdit = computed(() => checkPermi(['basketball:match:edit']))
const canDelete = computed(() => checkPermi(['basketball:match:remove']))
const canListStats = computed(() => checkPermi(['basketball:stats:list']))
const canListShots = computed(() => checkPermi(['basketball:shotchart:list']))
const showUnassigned = computed(() => canListStats.value && route.query.panel === 'unassigned')
const activePanel = computed(() => {
  if (canListShots.value && route.query.panel === 'review') return 'review'
  if (canListStats.value) return 'stats'
  return canListShots.value ? 'review' : ''
})
let listRequest = 0
let detailRequest = 0

function selectMatch(matchId, replace = false) {
  const panel = showUnassigned.value ? 'stats' : route.query.panel
  return router[replace ? 'replace' : 'push']({ path: route.path, query: { ...route.query, panel, matchId: matchId ? String(matchId) : undefined } })
}

function changePanel(panel) {
  return router.replace({ path: route.path, query: { ...route.query, panel } })
}

async function loadMatches() {
  const request = ++listRequest
  loading.value = true
  listError.value = false
  try {
    const response = await listMatch({ ...query })
    if (request !== listRequest) return
    rows.value = response.rows || []
    total.value = response.total || 0
    if (!showUnassigned.value && !selectedId.value && rows.value.length && route.path.endsWith('/match')) selectMatch(rows.value[0].matchId, true)
    if (selectedId.value && !selectedMatch.value && rows.value.some(match => String(match.matchId) === selectedId.value)) loadDetail(selectedId.value)
  } catch {
    if (request === listRequest) listError.value = true
  } finally {
    if (request === listRequest) loading.value = false
  }
}

async function loadDetail(matchId) {
  const request = ++detailRequest
  selectedMatch.value = null
  detailError.value = false
  detailLoading.value = Boolean(matchId)
  if (!matchId) return
  try {
    const localMatch = rows.value.find(match => String(match.matchId) === matchId)
    const response = localMatch ? { data: localMatch } : await getMatch(matchId)
    if (request === detailRequest) {
      selectedMatch.value = response.data || null
      detailError.value = !selectedMatch.value
    }
  } catch {
    if (request === detailRequest) detailError.value = true
  } finally {
    if (request === detailRequest) detailLoading.value = false
  }
}

function search() {
  query.pageNum = 1
  query.matchName = keyword.value.trim()
  loadMatches()
}

function teamName(id) {
  return teams.value.find(team => String(team.teamId) === String(id))?.teamName || (id ? `球队 #${id}` : '')
}

function editMatch(match = {}) {
  editing.value = match
}

async function refreshMatches() {
  editing.value = null
  await loadMatches()
  if (selectedId.value) await loadDetail(selectedId.value)
}

async function manageMatch(command) {
  if (command === 'edit') return editMatch(selectedMatch.value)
  const matchId = selectedMatch.value.matchId
  const confirmed = await proxy.$modal.confirm('确认删除这场比赛？').then(() => true, () => false)
  if (!confirmed) return
  await delMatch(matchId).catch(() => null).then(async response => {
    if (!response) return
    await selectMatch(null, true)
    proxy.$modal.msgSuccess('已删除比赛')
    await loadMatches()
  })
}

function exportMatches() {
  proxy.download('basketball/match/export', { matchName: query.matchName }, `matches_${Date.now()}.xlsx`)
}

watch(selectedId, loadDetail, { immediate: true })
onMounted(() => {
  loadMatches()
  if (checkPermi(['basketball:team:list'])) {
    listTeamAll().then(response => { teams.value = response.rows || response.data || [] }).catch(() => {})
  }
})
</script>

<style scoped src="./match-workspace.css"></style>
