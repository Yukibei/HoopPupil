<template>
  <div class="record-board">
    <div class="board-header">
      <h3 class="board-title">
        <span class="board-title-icon">{{ modeIcon }}</span>
        {{ modeLabel }} 排行榜
      </h3>
      <div class="board-best" v-if="best">
        <span class="best-label">个人最佳</span>
        <span class="best-score">{{ best.score }}</span>
      </div>
    </div>

    <div class="title-progress" v-if="currentTitle">
      <div class="title-current">
        <span class="title-icon">{{ currentTitle.icon }}</span>
        <span class="title-label" :style="{ color: currentTitle.color }">{{ currentTitle.label }}</span>
      </div>
      <div class="title-next" v-if="nextTitleInfo.nextTitle">
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: `${titleProgress}%`, background: nextTitleInfo.nextTitle.color }"></div>
        </div>
        <span class="next-hint">
          距 <b :style="{ color: nextTitleInfo.nextTitle.color }">{{ nextTitleInfo.nextTitle.label }}</b>
          还差 <b>{{ nextTitleInfo.scoreNeeded }}</b> 分
        </span>
      </div>
      <div class="title-max" v-else>
        <span class="max-badge">MAX</span> 已达最高称号
      </div>
    </div>

    <div class="leaderboard" v-if="leaderboard.length > 0">
      <div
        v-for="(entry, idx) in leaderboard"
        :key="idx"
        class="lb-row"
        :class="{ 'lb-row--gold': idx === 0, 'lb-row--silver': idx === 1, 'lb-row--bronze': idx === 2 }"
      >
        <span class="lb-rank">{{ idx < 3 ? medals[idx] : `#${idx + 1}` }}</span>
        <span class="lb-score">{{ entry.score }}</span>
        <span class="lb-combo">{{ entry.maxCombo }}x</span>
        <span class="lb-acc">{{ entry.accuracy }}%</span>
        <span class="lb-time">{{ formatTime(entry.timestamp) }}</span>
      </div>
    </div>
    <div class="lb-empty" v-else>
      暂无记录，完成一次训练即可上榜
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getBestRecord, getLeaderboard } from '../../training/trainingRecords.js'
import { getTitle, getNextTitle } from '../../training/trainingTitles.js'
import { getTrainingModeIcon, getTrainingModeLabel } from '../../training/trainingModeConfig.js'

const medals = ['🥇', '🥈', '🥉']

const props = defineProps({
  mode: { type: String, required: true },
  refreshKey: { type: Number, default: 0 }
})

const modeLabel = computed(() => getTrainingModeLabel(props.mode))
const modeIcon = computed(() => getTrainingModeIcon(props.mode))

const best = computed(() => {
  void props.refreshKey
  return getBestRecord(props.mode)
})

const leaderboard = computed(() => {
  void props.refreshKey
  return getLeaderboard(props.mode, 10)
})

const currentTitle = computed(() => {
  if (!best.value) return null
  return getTitle(props.mode, best.value.score)
})

const nextTitleInfo = computed(() => {
  if (!best.value) return { nextTitle: null, scoreNeeded: 0 }
  return getNextTitle(props.mode, best.value.score)
})

const titleProgress = computed(() => {
  if (!currentTitle.value || !nextTitleInfo.value.nextTitle) return 100
  const current = best.value?.score || 0
  const min = currentTitle.value.minScore
  const max = nextTitleInfo.value.nextTitle.minScore
  if (max <= min) return 100
  return Math.min(100, Math.round(((current - min) / (max - min)) * 100))
})

function formatTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const month = d.getMonth() + 1
  const day = d.getDate()
  const h = String(d.getHours()).padStart(2, '0')
  const m = String(d.getMinutes()).padStart(2, '0')
  return `${month}/${day} ${h}:${m}`
}
</script>

<style scoped>
.record-board {
  background: var(--bs-bg-dark, #161b22);
  border: 1px solid var(--bs-border, #30363d);
  border-radius: var(--bs-radius-card, 12px);
  padding: 16px;
  font-size: 13px;
}

.board-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--bs-border, #30363d);
}

.board-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--bs-text-primary, #e6edf3);
  margin: 0;
  display: flex;
  align-items: center;
  gap: 6px;
}

.board-title-icon {
  font-size: 18px;
}

.board-best {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.best-label {
  color: var(--bs-text-tertiary, #7d8590);
  font-size: 12px;
}

.best-score {
  font-size: 22px;
  font-weight: 700;
  color: #f59e0b;
  font-variant-numeric: tabular-nums;
}

.title-progress {
  margin-bottom: 14px;
  padding: 10px 12px;
  background: color-mix(in srgb, var(--bs-bg-dark-hover, #1c2128) 80%, transparent);
  border-radius: 8px;
}

.title-current {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.title-icon {
  font-size: 20px;
}

.title-label {
  font-size: 15px;
  font-weight: 700;
}

.title-next {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.progress-bar {
  height: 6px;
  background: var(--bs-border, #30363d);
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.6s ease;
}

.next-hint {
  font-size: 12px;
  color: var(--bs-text-secondary, #8b949e);
}

.title-max {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--bs-text-secondary, #8b949e);
}

.max-badge {
  background: linear-gradient(135deg, #c084fc, #a855f7);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
}

.leaderboard {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.lb-row {
  display: grid;
  grid-template-columns: 36px 60px 50px 50px 1fr;
  align-items: center;
  padding: 6px 8px;
  border-radius: 6px;
  color: var(--bs-text-secondary, #8b949e);
  font-variant-numeric: tabular-nums;
  transition: background 0.15s;
}

.lb-row:hover {
  background: var(--bs-bg-dark-hover, #1c2128);
}

.lb-row--gold { color: #f59e0b; }
.lb-row--silver { color: #94a3b8; }
.lb-row--bronze { color: #d97706; }

.lb-rank {
  font-weight: 600;
  font-size: 14px;
  text-align: center;
}

.lb-score {
  font-weight: 700;
  font-size: 14px;
  color: var(--bs-text-primary, #e6edf3);
}

.lb-combo,
.lb-acc {
  font-size: 12px;
  text-align: center;
}

.lb-time {
  font-size: 11px;
  text-align: right;
  color: var(--bs-text-tertiary, #7d8590);
}

.lb-empty {
  padding: 20px;
  text-align: center;
  color: var(--bs-text-tertiary, #7d8590);
  font-size: 13px;
}
</style>
