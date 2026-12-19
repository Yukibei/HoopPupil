<template>
  <section class="shot-analysis" :class="{ 'is-dark': isDark }">
    <p class="section-eyebrow">SHOT ANALYSIS</p>

    <div v-if="loading" class="sa-loading">加载投篮数据...</div>
    <div v-else-if="!hasData" class="sa-empty">暂无投篮明细数据，完成一次定点投篮或罚球训练后即可查看。</div>

    <template v-else>
      <!-- 区域命中率卡片 -->
      <div class="zone-stats-grid">
        <div
          v-for="z in zoneStatsArr"
          :key="z.zone"
          class="zone-stat-card"
          :class="{ 'zone-stat-card--weak': z.pct < 30 }"
        >
          <div class="zone-stat-header">
            <span class="zone-dot" :style="{ background: z.color }"></span>
            <span class="zone-label">{{ z.label }}</span>
          </div>
          <div class="zone-stat-pct">{{ z.pct }}%</div>
          <div class="zone-stat-detail">{{ z.made }}/{{ z.total }}</div>
          <div class="zone-stat-bar">
            <div class="zone-stat-fill" :style="{ width: z.pct + '%', background: z.color }"></div>
          </div>
        </div>
      </div>

      <!-- 薄弱区域推荐 -->
      <div v-if="weakZones.length" class="weak-zone-tips">
        <div v-for="w in weakZones.slice(0, 2)" :key="w.zone" class="weak-tip">
          <span class="weak-tip-dot" :style="{ background: w.color }"></span>
          <span>{{ w.suggestion }}</span>
        </div>
      </div>

      <!-- 每球回放列表 -->
      <div class="replay-section">
        <div class="replay-header">
          <span class="replay-title">每球回放</span>
          <span class="replay-count">共 {{ replayList.length }} 球</span>
        </div>
        <div class="replay-list">
          <div
            v-for="(shot, i) in displayedShots"
            :key="`${shot.recordId}-${shot.seq}`"
            class="replay-item"
            :class="{ 'replay-item--make': shot.result === 'make' }"
          >
            <span class="replay-seq">#{{ replayList.length - i }}</span>
            <span class="replay-result" :class="`replay-result--${shot.result}`">
              {{ shot.result === 'make' ? 'IN' : 'OUT' }}
            </span>
            <span class="replay-zone" :style="{ color: shot.zoneColor }">{{ shot.zoneLabel }}</span>
            <span v-if="shot.arcHeight > 0" class="replay-arc">
              arc {{ (shot.arcHeight * 100).toFixed(0) }}
            </span>
            <span class="replay-date">{{ formatDate(shot.sessionDate) }}</span>
          </div>
        </div>
        <button
          v-if="replayList.length > showCount"
          class="replay-more"
          @click="showCount += 20"
        >
          加载更多 ({{ replayList.length - showCount }} 条)
        </button>
      </div>
    </template>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import {
  loadShotRecordsWithDetails,
  aggregateHeatmapData,
  buildShotReplayList,
  findWeakZones,
} from '../../training/progress/shotAnalysisData.js'

const props = defineProps({
  mode: { type: String, default: 'spot_shooting' },
  isDark: { type: Boolean, default: false },
  refreshKey: { type: Number, default: 0 },
})

const loading = ref(false)
const records = ref([])
const showCount = ref(20)

const heatmapResult = computed(() => aggregateHeatmapData(records.value))
const zoneStatsArr = computed(() => {
  const stats = heatmapResult.value.zoneStats
  return Object.entries(stats)
    .map(([zone, s]) => ({ zone, ...s }))
    .sort((a, b) => b.total - a.total)
})
const weakZones = computed(() => findWeakZones(heatmapResult.value.zoneStats))
const replayList = computed(() => buildShotReplayList(records.value))
const displayedShots = computed(() => replayList.value.slice(0, showCount.value))
const hasData = computed(() => replayList.value.length > 0)

function formatDate(dateStr) {
  if (!dateStr) return '--'
  return dateStr.slice(5, 10)
}

async function load() {
  loading.value = true
  try {
    records.value = await loadShotRecordsWithDetails(props.mode, 20)
  } catch {
    records.value = []
  } finally {
    loading.value = false
  }
}

onMounted(load)

watch(() => props.mode, load)
watch(() => props.refreshKey, load)
</script>

<style scoped>
.shot-analysis {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.section-eyebrow {
  margin: 0 0 4px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.2em;
  color: #64748b;
}

.sa-loading,
.sa-empty {
  padding: 28px 16px;
  text-align: center;
  font-size: 13px;
  color: #94a3b8;
  border-radius: 16px;
  background: rgba(148, 163, 184, 0.06);
}

/* ── 区域卡片 ────────────────── */

.zone-stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 10px;
}

.zone-stat-card {
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.14);
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);
}

.zone-stat-card--weak {
  border-color: rgba(239, 68, 68, 0.2);
  background: rgba(254, 242, 242, 0.5);
}

.zone-stat-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.zone-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.zone-label {
  font-size: 12px;
  font-weight: 600;
  color: #475569;
}

.zone-stat-pct {
  font-size: 24px;
  font-weight: 900;
  color: #0f172a;
  line-height: 1.1;
}

.zone-stat-detail {
  font-size: 11px;
  color: #94a3b8;
  margin-bottom: 6px;
}

.zone-stat-bar {
  height: 4px;
  border-radius: 2px;
  background: rgba(148, 163, 184, 0.12);
  overflow: hidden;
}

.zone-stat-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.4s ease;
}

/* ── 薄弱区域 ────────────────── */

.weak-zone-tips {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.weak-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(245, 158, 11, 0.06);
  border: 1px solid rgba(245, 158, 11, 0.14);
  font-size: 12px;
  color: #92400e;
}

.weak-tip-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* ── 每球回放 ────────────────── */

.replay-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.replay-title {
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
}

.replay-count {
  font-size: 11px;
  color: #94a3b8;
}

.replay-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 400px;
  overflow-y: auto;
}

.replay-item {
  display: grid;
  grid-template-columns: 40px 38px 70px 50px 1fr;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 12px;
  background: rgba(148, 163, 184, 0.04);
  border: 1px solid rgba(148, 163, 184, 0.08);
}

.replay-item--make {
  background: rgba(34, 197, 94, 0.04);
  border-color: rgba(34, 197, 94, 0.1);
}

.replay-seq {
  font-weight: 700;
  color: #64748b;
}

.replay-result {
  font-weight: 800;
  font-size: 11px;
}

.replay-result--make {
  color: #16a34a;
}

.replay-result--miss {
  color: #dc2626;
}

.replay-zone {
  font-weight: 600;
}

.replay-arc {
  font-size: 10px;
  color: #94a3b8;
}

.replay-date {
  text-align: right;
  font-size: 10px;
  color: #94a3b8;
}

.replay-more {
  margin-top: 8px;
  padding: 8px 16px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
  text-align: center;
}

.replay-more:hover {
  background: rgba(59, 130, 246, 0.06);
  border-color: rgba(59, 130, 246, 0.2);
}

/* ── 暗色主题 ────────────────── */

.is-dark .zone-stat-card {
  background: rgba(30, 41, 59, 0.6);
  border-color: rgba(148, 163, 184, 0.1);
}
.is-dark .zone-stat-pct { color: #f1f5f9; }
.is-dark .zone-label { color: #94a3b8; }
.is-dark .replay-item { background: rgba(30, 41, 59, 0.4); border-color: rgba(148, 163, 184, 0.08); }
.is-dark .replay-title { color: #f1f5f9; }
.is-dark .weak-tip { background: rgba(245, 158, 11, 0.08); color: #fcd34d; }
</style>
