<template>
  <el-dialog
    v-model="visible"
    width="min(1060px, 95vw)"
    :close-on-click-modal="!confirming"
    :close-on-press-escape="!confirming"
    :show-close="!confirming"
    destroy-on-close
    class="shot-annotation-dialog"
    append-to-body
  >
    <template #header>
      <div class="dialog-title">核对投篮 · 视频 #{{ props.taskId }}</div>
    </template>

    <div class="annotation-player"><ShotReplayPlayer ref="replay" :src="videoUrl" /></div>
    <el-row :gutter="16" class="annotate-body">
      <el-col :xs="24" :sm="9" class="annotate-column">
        <el-card v-loading="loading" shadow="never" class="annotate-card">
          <template #header>
            <span>分组与球员</span>
          </template>

          <div class="cluster-scroll">
            <div v-if="!clusters.length" class="empty-text">暂无聚类结果</div>

            <article
              v-for="cluster in clusters"
              :key="cluster.clusterId"
              class="cluster-card"
              :class="{ active: selectedCluster === cluster.clusterId }"
            >
              <el-image v-if="cluster.frameImgUrl" :src="resolveImgUrl(cluster.frameImgUrl)" fit="cover" class="cluster-img" />
              <div class="cluster-info">
                <button type="button" class="cluster-title" :aria-pressed="selectedCluster === cluster.clusterId" @click="selectedCluster = cluster.clusterId">
                  第 {{ cluster.label }} 组 · {{ cluster.count }} 条
                </button>
                <el-select
                  v-model="clusterBind[cluster.clusterId]"
                  filterable
                  remote
                  :remote-method="loadPlayers"
                  :loading="playersLoading"
                  :disabled="confirming"
                  aria-label="关联球员"
                  placeholder="搜索球员姓名"
                  @visible-change="openPlayerPicker"
                  style="width: 100%"
                  @change="onClusterPlayerChange(cluster.clusterId)"
                >
                  <el-option
                    v-for="player in playerOptions"
                    :key="player.playerId"
                    :label="player.playerName"
                    :value="player.playerId"
                  />
                </el-select>
              </div>
            </article>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="15" class="annotate-column">
        <el-card v-loading="loading" shadow="never" class="annotate-card">
          <template #header>
            <div class="event-header">
              <span>候选投篮事件</span>
              <el-button v-if="selectedCluster !== null" text @click="selectedCluster = null">查看全部</el-button>
            </div>
          </template>

          <div class="event-scroll">
            <div v-for="event in filteredEvents" :key="event.eventId" class="event-item">
              <el-image v-if="event.frameImgUrl" :src="resolveImgUrl(event.frameImgUrl)" fit="cover" class="event-img" />
              <div class="event-meta">
                <div class="meta-line">
                  <el-button size="small" :disabled="!videoUrl || shotTime(event.timestampSec) === null" @click="replay?.playShot(event.timestampSec)">
                    回看 {{ formatShotTime(event.timestampSec) }}
                  </el-button>
                </div>
                <div class="meta-line meta-line--controls">
                  <el-select v-model="event.zoneCode" :disabled="confirming" aria-label="投篮分区" placeholder="区域">
                    <el-option v-for="zone in zoneOptions" :key="zone.value" :label="zone.label" :value="zone.value" />
                  </el-select>
                  <el-radio-group v-model="event.fgMade" :disabled="confirming" aria-label="投篮结果">
                    <el-radio-button :value="1">命中</el-radio-button>
                    <el-radio-button :value="0">未中</el-radio-button>
                  </el-radio-group>
                </div>
              </div>
            </div>

            <el-empty v-if="!filteredEvents.length && !loading" description="暂无事件" />
          </div>
        </el-card>
      </el-col>
    </el-row>

    <template #footer>
      <div class="annotation-footer">
        <span>{{ events.length - eligibleCount }} 条未填完整，将跳过</span>
        <el-button :disabled="confirming" @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="confirming" :disabled="loading || !eligibleCount" @click="confirmToHeatmap">
          确认 {{ eligibleCount }} 次出手
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage } from '@/utils/element-message'

import { annotateShotAnalysis, confirmShotAnalysis, getShotAnalysisEvents } from '@/api/ai/shotAnalysis'
import { listPlayer } from '@/api/basketball/player/player'
import { resolveImgUrl } from '@/utils/reid-image'
import ShotReplayPlayer from './ShotReplayPlayer.vue'
import { formatShotTime, isRecordedShot, shotTime, shotZones } from './shotReview'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  taskId: { type: [Number, String], default: null },
  videoUrl: { type: String, default: '' }
})

const emit = defineEmits(['confirmed', 'update:modelValue'])

const visible = ref(false)
const loading = ref(true)
const confirming = ref(false)
const events = ref([])
const clusters = ref([])
const selectedCluster = ref(null)
const playerOptions = ref([])
const playersLoading = ref(false)
const clusterBind = reactive({})
let latestPlayerRequest = 0

const replay = ref(null)
const zoneOptions = shotZones.map(zone => ({ label: zone.label, value: zone.code }))
const eligibleCount = computed(() => events.value.filter(isRecordedShot).length)

watch(
  () => props.modelValue,
  (value) => {
    visible.value = value
  }, { immediate: true }
)

watch(visible, (value) => emit('update:modelValue', value))

const filteredEvents = computed(() => {
  if (selectedCluster.value === null) {
    return events.value
  }
  return events.value.filter((event) => event.clusterId === selectedCluster.value)
})

function getErrorMessage(error, fallback) {
  return error?.response?.data?.msg || error?.msg || error?.message || fallback
}

async function loadPlayers(keyword = '') {
  const request = ++latestPlayerRequest
  playersLoading.value = true
  try {
    const response = await listPlayer({ pageNum: 1, pageSize: 25, playerName: keyword.trim() })
    if (request !== latestPlayerRequest) return
    const names = new Map(events.value.filter(event => event.playerId).map(event => [event.playerId, {
      playerId: event.playerId, playerName: event.playerName || `球员 #${event.playerId}`
    }]))
    for (const player of response.rows || []) names.set(player.playerId, player)
    playerOptions.value = [...names.values()]
  } catch {
    return
  } finally {
    if (request === latestPlayerRequest) playersLoading.value = false
  }
}

function openPlayerPicker(open) {
  if (open) loadPlayers()
}

async function loadData() {
  if (!props.taskId) {
    return
  }

  loading.value = true
  try {
    const response = await getShotAnalysisEvents(props.taskId)
    events.value = (response.data || []).map((item) => ({
      ...item,
      clusterId: item.clusterId == null || item.clusterId < 0 ? `event-${item.eventId}` : item.clusterId,
      fgMade: item.fgMade == null ? undefined : Number(item.fgMade)
    }))
    buildClusters()
  } catch {
    ElMessage.error('候选投篮加载失败，请重新打开审核。')
  } finally {
    loading.value = false
  }
}

function buildClusters() {
  const clusterMap = new Map()
  Object.keys(clusterBind).forEach((key) => delete clusterBind[key])

  for (const event of events.value) {
    const clusterId = event.clusterId
    if (!clusterMap.has(clusterId)) {
      clusterMap.set(clusterId, {
        clusterId,
        label: clusterMap.size + 1,
        count: 0,
        frameImgUrl: event.frameImgUrl || ''
      })
    }
    const cluster = clusterMap.get(clusterId)
    cluster.count += 1
    if (!cluster.frameImgUrl && event.frameImgUrl) {
      cluster.frameImgUrl = event.frameImgUrl
    }
    if (event.playerId) {
      clusterBind[clusterId] = event.playerId
    }
  }

  clusters.value = [...clusterMap.values()]
  selectedCluster.value = clusters.value.length ? clusters.value[0].clusterId : null
}

function onClusterPlayerChange(clusterId) {
  const playerId = clusterBind[clusterId]
  const player = playerOptions.value.find((item) => item.playerId === playerId)
  events.value.forEach((event) => {
    if (event.clusterId === clusterId) {
      event.playerId = playerId
      event.playerName = player?.playerName || ''
    }
  })
}

async function confirmToHeatmap() {
  if (confirming.value || !eligibleCount.value) return
  confirming.value = true
  try {
    await annotateShotAnalysis({
      taskId: props.taskId,
      events: events.value.filter(isRecordedShot).map(({ eventId, fgMade, playerId, playerName, zoneCode }) => ({ eventId, fgMade, playerId, playerName, zoneCode }))
    })
    await confirmShotAnalysis(props.taskId)
    ElMessage.success('已写入热图')
    emit('confirmed')
    visible.value = false
  } catch (error) {
    ElMessage.error(getErrorMessage(error, '确认失败'))
  } finally {
    confirming.value = false
  }
}

onMounted(loadData)
</script>

<style scoped>
.dialog-title { font-size: 19px; font-weight: 650; color: #15476e; }
.annotation-player { max-width: 480px; margin: 0 auto 14px; }
.annotate-card { --el-card-border-color: #e6eef4; --el-card-bg-color: #fff; border-radius: 18px; }
.cluster-scroll, .event-scroll { display: grid; align-content: start; gap: 8px; max-height: min(330px, 34dvh); overflow: auto; }
.cluster-card, .event-item { display: flex; gap: 9px; align-items: start; padding: 8px; background: #f0f8fc; border: 1px solid transparent; border-radius: 12px; }
.cluster-card.active { border-color: #3fa3e8; }
.cluster-img, .event-img { flex: none; width: 62px; height: 52px; border-radius: 9px; }
.cluster-info, .event-meta { flex: 1; min-width: 0; }
.cluster-title { display: block; padding: 0 0 6px; border: 0; color: #15476e; background: transparent; font-weight: 600; cursor: pointer; }
.cluster-title[aria-pressed='true'] { color: #0179da; }
.cluster-title:focus-visible { outline: 2px solid #0179da; outline-offset: 2px; }
.meta-line, .event-header, .annotation-footer { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.meta-line--controls { margin-top: 6px; }
.meta-line :deep(.el-select) { width: min(145px, 100%); }
.event-header { justify-content: space-between; }
.annotation-footer { justify-content: flex-end; }
.annotation-footer span, .empty-text { color: #516674; }
@media (max-width: 767px) { .annotate-column + .annotate-column { margin-top: 12px; } }
</style>
