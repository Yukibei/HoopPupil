<template>
  <section class="box-score" v-loading="loading" aria-labelledby="box-score-title">
    <header class="box-score__header">
      <h3 id="box-score-title">{{ match ? '本场球员表现' : '未关联比赛的统计' }}</h3>
      <el-button v-if="canAdd && !editing" type="primary" @click="startEdit()">录入数据</el-button>
    </header>
    <el-alert v-if="error" title="技术统计加载失败" type="error" :closable="false"><el-button text @click="load">重试</el-button></el-alert>
    <template v-else>
      <el-table :data="rows" stripe max-height="420" :empty-text="match ? '本场尚未录入球员统计' : '没有未关联比赛的统计'" aria-label="球员统计">
        <el-table-column label="球员" min-width="120"><template #default="{ row }">{{ playerLabel(row) }}</template></el-table-column>
        <el-table-column v-if="!match" label="赛季" prop="season" min-width="100" />
        <el-table-column v-for="field in fields" :key="field.key" :label="field.label" :prop="field.key" align="right" sortable min-width="72">
          <template #default="{ row }">{{ row[field.key] ?? '—' }}</template>
        </el-table-column>
        <el-table-column label="操作" v-if="canEdit || canRemove" min-width="110" align="right">
          <template #default="{ row }">
            <el-button v-if="canEdit" link type="primary" @click="startEdit(row)">编辑</el-button>
            <el-button v-if="canRemove" link type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination v-if="total > pageSize" small layout="prev, pager, next" :page-size="pageSize" :total="total" v-model:current-page="page" @current-change="load" />
    </template>

    <el-dialog v-if="editing" :model-value="true" :title="editing.statId ? '编辑球员统计' : '录入球员统计'" width="min(530px, 94vw)" append-to-body
      :close-on-click-modal="!saving" :close-on-press-escape="!saving" :show-close="!saving" @close="editing = null">
      <el-form id="box-score-form" :model="editing" :disabled="saving" label-position="top" @submit.prevent="save">
        <el-form-item label="球员" required>
          <el-select v-model="editing.playerId" :disabled="Boolean(editing.statId)" filterable remote :remote-method="findPlayers" :loading="searching" placeholder="输入球员姓名搜索" @visible-change="onPlayerPicker">
            <el-option v-for="player in options" :key="player.playerId" :label="player.playerName" :value="player.playerId" />
          </el-select>
        </el-form-item>
        <div class="box-score__fields">
          <el-form-item v-for="field in fields" :key="field.key" :label="field.label">
            <el-input-number v-model="editing[field.key]" :min="0" :precision="0" :controls="false" placeholder="—" />
          </el-form-item>
        </div>
      </el-form>
      <template #footer>
        <el-button :disabled="saving" @click="editing = null">取消</el-button>
        <el-button type="primary" native-type="submit" form="box-score-form" :loading="saving">保存统计</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup>
import { getCurrentInstance, onMounted, ref } from 'vue'
import { addStats, delStats, listStats, updateStats } from '@/api/basketball/match/stats'
import { getPlayer, listPlayer } from '@/api/basketball/player/player'
import { checkPermi } from '@/utils/permission'

const props = defineProps({ match: { type: Object, default: null } })
const { proxy } = getCurrentInstance()
const canAdd = Boolean(props.match) && checkPermi(['basketball:stats:add']) && checkPermi(['basketball:player:list'])
const canEdit = checkPermi(['basketball:stats:edit'])
const canRemove = checkPermi(['basketball:stats:remove'])
const canQueryPlayer = checkPermi(['basketball:player:query'])
const fields = [
  { key: 'points', label: '得分' }, { key: 'rebounds', label: '篮板' }, { key: 'assists', label: '助攻' },
  { key: 'steals', label: '抢断' }, { key: 'blocks', label: '盖帽' }, { key: 'turnovers', label: '失误' }
]
const rows = ref([])
const playerNames = ref({})
const options = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 12
const loading = ref(false)
const searching = ref(false)
const saving = ref(false)
const error = ref(false)
const editing = ref(null)
let listRequest = 0
let searchRequest = 0

function playerLabel(row) {
  return row.playerName || playerNames.value[row.playerId] || (row.playerId ? `球员 #${row.playerId}` : '未关联球员')
}

async function load() {
  const request = ++listRequest
  loading.value = true
  error.value = false
  try {
    const scope = props.match ? { matchId: props.match.matchId } : { unassignedMatch: true }
    const response = await listStats({ ...scope, delFlag: '0', pageNum: page.value, pageSize })
    if (request !== listRequest) return
    rows.value = (response.rows || []).filter(row => props.match || !Number(row.matchId))
    total.value = response.total || 0
    if (canQueryPlayer) {
      const missing = [...new Set(rows.value.filter(row => row.playerId && !row.playerName && !playerNames.value[row.playerId]).map(row => row.playerId))]
      await Promise.all(missing.map(async id => {
        const player = await getPlayer(id).catch(() => null)
        if (player?.data?.playerName) playerNames.value[id] = player.data.playerName
      }))
    }
  } catch {
    if (request === listRequest) error.value = true
  } finally {
    if (request === listRequest) loading.value = false
  }
}

async function findPlayers(name = '') {
  const request = ++searchRequest
  searching.value = true
  try {
    const response = await listPlayer({ pageNum: 1, pageSize: 20, playerName: name.trim() })
    if (request !== searchRequest || !editing.value || editing.value.statId) return
    const selected = options.value.find(item => item.playerId === editing.value.playerId)
    const players = response.rows || []
    options.value = selected && !players.some(item => item.playerId === selected.playerId) ? [selected, ...players] : players
  } catch {
    return
  } finally {
    if (request === searchRequest) searching.value = false
  }
}

function onPlayerPicker(open) {
  if (open && !editing.value?.statId && !options.value.length) findPlayers()
}

function startEdit(row) {
  searchRequest++
  searching.value = false
  options.value = row ? [{ playerId: row.playerId, playerName: playerLabel(row) }] : []
  editing.value = row ? { ...row } : {}
}

async function save() {
  if (saving.value) return
  if (!editing.value?.playerId) return proxy.$modal.msgWarning('请先选择球员')
  const record = { ...editing.value, matchId: props.match?.matchId ?? editing.value.matchId, season: editing.value.season || props.match?.season }
  if (!fields.some(field => record[field.key] != null)) return proxy.$modal.msgWarning('请至少填写一项统计')
  saving.value = true
  try {
    if (!record.statId) {
      const existing = await listStats({ matchId: record.matchId, playerId: record.playerId, delFlag: '0', pageNum: 1, pageSize: 1 })
      if (existing.total > 0) return proxy.$modal.msgWarning('该球员已有本场统计，请编辑原记录')
    }
    await (record.statId ? updateStats(record) : addStats(record))
    proxy.$modal.msgSuccess('统计已保存')
    if (!record.statId) page.value = 1
    editing.value = null
    await load()
  } catch {
    return
  } finally {
    saving.value = false
  }
}

async function remove(row) {
  const confirmed = await proxy.$modal.confirm(`删除「${playerLabel(row)}」的这条统计？`).then(() => true, () => false)
  if (!confirmed) return
  try {
    await delStats(row.statId)
    if (rows.value.length === 1 && page.value > 1) page.value--
    await load()
    proxy.$modal.msgSuccess('统计已删除')
  } catch {
    return
  }
}

onMounted(load)
</script>

<style scoped>
.box-score__header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin: 4px 0 15px; }
.box-score h3 { margin: 0 0 5px; }
.box-score :deep(.el-table) { --el-table-header-bg-color: #edf7fd; }
.box-score__fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 0 14px; }
.box-score__fields :deep(.el-input-number) { width: 100%; }
.box-score :deep(.el-pagination) { justify-content: flex-end; margin-top: 12px; }
</style>
