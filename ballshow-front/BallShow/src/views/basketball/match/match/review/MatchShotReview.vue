<template>
  <section ref="root" class="shot-review" aria-labelledby="match-review-title">
    <header class="review-header" data-agent-key="filter-panel">
      <div><h3 id="match-review-title">投篮复盘</h3><p>按视频查看已确认出手，点击时间点回到原片。</p></div>
      <div class="review-actions">
        <el-button :loading="loading" data-agent-key="load-heatmap-btn" @click="loadTasks">刷新任务</el-button>
        <el-button v-if="canUpload" type="primary" @click="uploadOpen = true">上传比赛视频</el-button>
      </div>
    </header>

    <el-alert v-if="error" :title="error" type="error" :closable="false" />
    <div v-loading="loading || eventsLoading" class="review-content">
      <el-empty v-if="!tasks.length && !error && !loading" :image-size="60" description="本场还没有投篮视频任务" />
      <template v-if="tasks.length">
        <div class="review-selectors">
          <el-select v-model="taskId" aria-label="视频任务" placeholder="选择视频任务">
            <el-option v-for="task in tasks" :key="task.taskId" :value="task.taskId" :label="`视频 #${task.taskId} · ${taskStatus(task)}`" />
          </el-select>
          <el-pagination v-if="total > pageSize" small layout="prev, pager, next" :pager-count="5" v-model:current-page="page"
            :page-size="pageSize" :total="total" @current-change="loadTasks" />
          <el-select v-if="players.length" v-model="playerId" data-agent-key="player-select" aria-label="筛选球员" placeholder="全部球员" clearable>
            <el-option v-for="player in players" :key="player.id" :value="player.id" :label="player.name" />
          </el-select>
        </div>

        <template v-if="task && !confirmed">
          <el-alert v-if="String(task.status) === '3'" title="视频分析失败" :description="task.errorMsg || '可重新上传视频后再试。'" type="error" :closable="false" />
          <el-alert v-else-if="String(task.status) === '2'" title="候选事件尚未确认" description="先回看原片，核对球员、分区与投篮结果；待审核事件不会计入统计。" type="info" :closable="false" />
          <el-alert v-else title="任务尚未完成" description="分析完成后，可在这里审核候选投篮。" type="info" :closable="false" />
          <el-button v-if="canAnnotate && String(task.status) === '2'" class="review-audit" type="primary" @click="annotationOpen = true">审核候选投篮</el-button>
        </template>

        <el-alert v-else-if="confirmed && !canQuery" title="当前账号没有查看投篮事件的权限" type="info" :closable="false" />
        <template v-else-if="confirmed && !error">
          <dl class="review-metrics">
            <div><dt>确认出手</dt><dd>{{ filteredEvents.length }}</dd></div>
            <div><dt>命中次数</dt><dd>{{ made }}</dd></div>
            <div><dt>本视频样本命中率</dt><dd>{{ filteredEvents.length >= 5 ? `${Math.round(made / filteredEvents.length * 100)}%` : '—' }}</dd></div>
          </dl>
          <p v-if="filteredEvents.length < 5" class="review-note">少于 5 次出手，仅展示命中与出手次数。</p>
          <div class="review-grid">
            <ShotCourt :zones="zones" :selected="zoneCode" @select="selectZone" />
            <div class="review-replay">
              <ShotReplayPlayer ref="replay" :src="videoUrl" />
              <header class="review-events-title">
                <strong>{{ zones.find(zone => zone.code === zoneCode)?.label || '全部分区' }} · {{ visibleEvents.length }} 次</strong>
                <el-button v-if="zoneCode" text @click="zoneCode = ''">清除分区筛选</el-button>
              </header>
              <p v-if="!eventsLoading && !visibleEvents.length" class="review-note">没有可显示的已确认事件。</p>
              <ol v-else class="review-events">
                <li v-for="event in visibleEvents" :key="event.eventId">
                  <span>{{ playerName(event) }} · {{ event.fgMade === 1 ? '命中' : '未中' }}</span>
                  <el-button size="small" :disabled="!videoUrl || shotTime(event.timestampSec) === null" @click="replay?.playShot(event.timestampSec)">回看 {{ formatShotTime(event.timestampSec) }}</el-button>
                </li>
              </ol>
            </div>
          </div>
        </template>
      </template>
    </div>

    <ShotVideoUpload v-if="uploadOpen" :match="match" @close="uploadOpen = false" @submitted="onTaskSubmitted" />
    <ShotAnnotation v-if="annotationOpen && task" v-model="annotationOpen" :task-id="task.taskId" :video-url="videoUrl" @confirmed="loadTasks" />
  </section>
</template>

<script setup>
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
import { getShotAnalysisEvents, listShotAnalysisTask } from '@/api/ai/shotAnalysis'
import { registerAgentPageContext, unregisterAgentPageContext } from '@/components/ai-agent/support/agentPageContextRegistry'
import { findAgentElement } from '@/components/ai-agent/support/agentDomUtils'
import { checkPermi } from '@/utils/permission'
import { resolveImgUrl } from '@/utils/reid-image'
import ShotVideoUpload from './ShotVideoUpload.vue'
import ShotAnnotation from './ShotAnnotation.vue'
import ShotCourt from './ShotCourt.vue'
import ShotReplayPlayer from './ShotReplayPlayer.vue'
import { formatShotTime, isRecordedShot, shotTime, shotZones, taskStatus } from './shotReview'

const props = defineProps({ match: { type: Object, required: true } })
const canQuery = checkPermi(['basketball:shotchart:query'])
const canUpload = canQuery && checkPermi(['basketball:shotchart:add'])
const canAnnotate = canQuery && checkPermi(['basketball:shotchart:edit']) && checkPermi(['basketball:player:list'])
const root = ref(null)
const loading = ref(false)
const eventsLoading = ref(false)
const error = ref('')
const tasks = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 12
const events = ref([])
const taskId = ref(null)
const playerId = ref('')
const zoneCode = ref('')
const uploadOpen = ref(false)
const annotationOpen = ref(false)
const replay = ref(null)
let taskRequest = 0
let eventRequest = 0
let previousPage = 1
let submittedId = null
let refreshTimer = 0

const task = computed(() => tasks.value.find(item => item.taskId === taskId.value))
const confirmed = computed(() => String(task.value?.confirmed) === '1')
const videoUrl = computed(() => resolveImgUrl(task.value?.videoUrl))
const players = computed(() => [...new Map(events.value.map(event => [String(event.playerId), { id: String(event.playerId), name: playerName(event) }])).values()])
const filteredEvents = computed(() => events.value.filter(event => !playerId.value || String(event.playerId) === String(playerId.value)))
const made = computed(() => filteredEvents.value.filter(event => event.fgMade === 1).length)
const visibleEvents = computed(() => filteredEvents.value.filter(event => !zoneCode.value || event.zoneCode === zoneCode.value))
const zones = computed(() => {
  const counts = new Map()
  for (const event of filteredEvents.value) {
    const zone = counts.get(event.zoneCode) || { fgMade: 0, fgAttempted: 0 }
    zone.fgMade += event.fgMade
    zone.fgAttempted++
    counts.set(event.zoneCode, zone)
  }
  return [...counts].map(([code, count]) => {
    const metadata = shotZones.find(zone => zone.code === code) || { code, label: code }
    return { ...metadata, ...count, zoneName: metadata.label, fgPct: count.fgMade / count.fgAttempted }
  })
})

function playerName(event) { return event.playerName || `球员 #${event.playerId}` }
function selectZone(value) {
  zoneCode.value = value === zoneCode.value ? '' : value
  if (zoneCode.value && videoUrl.value && visibleEvents.value.length === 1) {
    replay.value?.playShot(visibleEvents.value[0].timestampSec)
  }
}

async function loadEvents() {
  const request = ++eventRequest
  events.value = []
  eventsLoading.value = false
  if (!confirmed.value || !canQuery) return
  eventsLoading.value = true
  try {
    const response = await getShotAnalysisEvents(taskId.value)
    if (request === eventRequest) {
      events.value = (response.data || []).filter(isRecordedShot)
        .sort((left, right) => (shotTime(left.timestampSec) ?? Infinity) - (shotTime(right.timestampSec) ?? Infinity))
      if (playerId.value && !players.value.some(player => player.id === playerId.value)) playerId.value = ''
    }
  } catch {
    if (request === eventRequest) error.value = '视频事件加载失败，请刷新任务重试。'
  } finally {
    if (request === eventRequest) eventsLoading.value = false
  }
}

async function loadTasks() {
  const request = ++taskRequest
  loading.value = true
  error.value = ''
  try {
    const response = await listShotAnalysisTask({ matchId: props.match.matchId, pageNum: page.value, pageSize })
    if (request !== taskRequest) return
    tasks.value = response.rows || []
    total.value = response.total || 0
    const preferred = submittedId ?? (previousPage === page.value ? taskId.value : null)
    taskId.value = tasks.value.find(item => String(item.taskId) === String(preferred))?.taskId
      ?? tasks.value.find(item => String(item.confirmed) === '1')?.taskId ?? tasks.value[0]?.taskId ?? null
    previousPage = page.value
    submittedId = null
    await loadEvents()
  } catch {
    if (request === taskRequest) error.value = '投篮任务加载失败，请刷新重试。'
  } finally {
    if (request === taskRequest) loading.value = false
  }
}

function onTaskSubmitted(id) {
  uploadOpen.value = false
  submittedId = id
  page.value = 1
  loadTasks()
}

watch(taskId, () => {
  playerId.value = ''
  zoneCode.value = ''
  if (!loading.value) { error.value = ''; loadEvents() }
}, { flush: 'sync' })
watch(playerId, () => { zoneCode.value = '' })

const summary = computed(() => ({
  totalMade: made.value, totalAttempted: filteredEvents.value.length,
  totalPct: filteredEvents.value.length >= 5 ? made.value / filteredEvents.value.length : null
}))

const pageContext = {
  getElement: key => findAgentElement(root, key),
  getResultSummary: () => zones.value.length ? { ...summary.value, zoneCount: zones.value.length } : null,
  getResultEvidence: () => zones.value.length ? { summary: summary.value, zones: zones.value } : null,
  triggerButton: key => ['load-heatmap', 'load-heatmap-btn'].includes(key) ? loadTasks() : undefined,
  setField: (key, value) => {
    if (['playerId', 'player-select', 'player'].includes(key) && players.value.some(player => player.id === String(value))) playerId.value = String(value)
  }
}

function beginReview() {
  if (refreshTimer) return
  registerAgentPageContext('shot-chart', pageContext)
  loadTasks()
  refreshTimer = window.setInterval(() => {
    if (!loading.value && !error.value && task.value && ['0', '1'].includes(String(task.value.status))) loadTasks()
  }, 5000)
}

function endReview() {
  if (!refreshTimer) return
  window.clearInterval(refreshTimer)
  refreshTimer = 0
  taskRequest++
  eventRequest++
  unregisterAgentPageContext('shot-chart')
}

onMounted(beginReview)
onActivated(beginReview)
onDeactivated(endReview)
onBeforeUnmount(endReview)
</script>

<style scoped>
.review-header, .review-actions, .review-selectors { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.review-header { justify-content: space-between; margin: 4px 0 15px; }
.review-header h3 { margin: 0 0 5px; }
.review-header p, .review-note { margin: 0; color: #516674; }
.review-content { min-height: 120px; }
.review-selectors { margin: 10px 0; }
.review-selectors :deep(.el-select) { width: min(100%, 210px); }
.review-audit { margin-top: 10px; }
.review-metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; margin: 12px 0 7px; }
.review-metrics div { min-width: 0; background: #eaf6ff; border-radius: 14px; padding: 10px 12px; color: #15476e; }
.review-metrics dt { font-size: 12px; }
.review-metrics dd { margin: 4px 0 0; font-size: clamp(20px, 3vw, 37px); font-weight: 350; }
.review-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 13px; }
.review-grid > * { min-width: 0; }
.review-events-title, .review-events li { display: flex; align-items: center; justify-content: space-between; gap: 7px; }
.review-events-title { margin: 8px 0 5px; }
.review-events { list-style: none; margin: 0; padding: 0; max-height: 220px; overflow: auto; }
.review-events li { padding: 6px 0; border-top: 1px solid #e6eef4; }
@media (max-width: 760px) { .review-grid { grid-template-columns: 1fr; } }
</style>
