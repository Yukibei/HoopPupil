<template>
  <div class="star-card" :class="{ expanded: isExpanded }">
    <!-- 排名徽章 -->
    <div class="rank-badge" :class="'rank-' + rank">
      <span>{{ rank }}</span>
    </div>

    <!-- 球星头像区域 -->
    <div class="avatar-section" :class="'avatar-glow-' + rank">
      <div class="avatar-ring">
        <img
          v-if="avatarSrc && !avatarError"
          :src="avatarSrc"
          :alt="star.starName"
          class="avatar-img"
          @error="avatarError = true"
        />
        <div v-else class="avatar-fallback">
          {{ fallbackInitial }}
        </div>
      </div>
    </div>

    <!-- 球星信息 -->
    <div class="star-header">
      <div class="star-info">
        <h3 class="star-name">{{ star.starNameZh || star.starName }}</h3>
        <div class="star-name-en">{{ star.starName }}</div>
        <div class="star-meta">
          <span v-if="star.team" class="meta-team">{{ star.team }}</span>
          <span v-if="star.position" class="meta-pos">{{ star.position }}</span>
        </div>
      </div>
    </div>

    <!-- 匹配度圆环 -->
    <div class="sim-section">
      <div class="sim-ring-wrap">
        <svg viewBox="0 0 80 80" class="sim-ring-svg">
          <circle cx="40" cy="40" r="34" class="sim-track" />
          <circle cx="40" cy="40" r="34" class="sim-fill"
            :stroke-dasharray="simDash" :style="{ stroke: simColor }" />
        </svg>
        <span class="sim-pct" :style="{ color: simColor }">{{ simDisplay }}%</span>
      </div>
      <span class="sim-label">匹配度</span>
    </div>

    <!-- 四维度小条形图 -->
    <div v-if="dimensions && dimensions.length" class="dim-mini-bars">
      <div v-for="dim in dimensions" :key="dim.name" class="dim-mini-row">
        <span class="dim-mini-name">{{ dim.name }}</span>
        <div class="dim-mini-track">
          <div class="dim-mini-fill" :style="{ width: (normalizeMiniScore(dim.score) * 100) + '%', background: miniBarColor(dim.score) }"></div>
        </div>
        <span class="dim-mini-val">{{ (normalizeMiniScore(dim.score) * 100).toFixed(0) }}</span>
      </div>
    </div>

    <!-- 球风标签 -->
    <div v-if="star.styleTags?.length" class="style-tags">
      <el-tag v-for="(tag, i) in star.styleTags.slice(0, 4)" :key="i" size="small" effect="plain" round>
        {{ tag }}
      </el-tag>
    </div>

    <!-- 评价 -->
    <div v-if="star.comment" class="star-comment">
      {{ star.comment }}
    </div>

    <!-- 展开按钮 -->
    <el-button v-if="star.comment" link size="small" class="expand-btn" @click="isExpanded = !isExpanded">
      {{ isExpanded ? '收起' : '查看详情' }}
    </el-button>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { resolveMatchPoster } from '../../match-poster'

const props = defineProps({
  star: { type: Object, default: () => ({}) },
  rank: { type: Number, default: 1 },
  similarity: { type: Number, default: 0 },
  dimensions: { type: Array, default: () => [] }
})

const isExpanded = ref(false)
const avatarError = ref(false)

const avatarSrc = computed(() => (
  props.star.avatarUrl ||
  props.star.avatar_url ||
  props.star.posterUrl ||
  props.star.poster_url ||
  resolveMatchPoster(
    props.star.starName || props.star.star_name || '',
    ''
  ) ||
  ''
))
const fallbackInitial = computed(() => {
  const name = props.star.starNameZh || props.star.star_name_zh || props.star.starName || props.star.star_name || '?'
  return name.charAt(0)
})

watch(avatarSrc, () => {
  avatarError.value = false
})

function normalizeRatio(value) {
  const num = Number(value ?? 0)
  if (!Number.isFinite(num)) return 0
  if (num <= 0) return 0
  if (num <= 1) return num
  if (num <= 100) return num / 100
  return 1
}

function normalizeMiniScore(value) {
  return normalizeRatio(value)
}

const similarityRatio = computed(() => normalizeRatio(props.similarity))
const simDisplay = computed(() => (similarityRatio.value * 100).toFixed(1))
const simColor = computed(() => {
  const pct = similarityRatio.value * 100
  if (pct >= 80) return '#10b981'
  if (pct >= 60) return '#3b82f6'
  return '#f59e0b'
})
const simDash = computed(() => {
  const circ = 2 * Math.PI * 34
  const pct = Math.min(100, similarityRatio.value * 100)
  return `${(pct / 100) * circ} ${circ}`
})

function miniBarColor(score) {
  const normalized = normalizeMiniScore(score)
  if (normalized >= 0.8) return 'linear-gradient(90deg, #10b981, #34d399)'
  if (normalized >= 0.6) return 'linear-gradient(90deg, #3b82f6, #60a5fa)'
  return 'linear-gradient(90deg, #f59e0b, #fbbf24)'
}
</script>

<style scoped>
.star-card {
  position: relative;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  transition: all 0.3s ease;
  overflow: hidden;
}

.star-card:hover {
  border-color: var(--bs-primary);
  box-shadow: var(--bs-shadow-glow-primary);
  transform: translateY(-4px);
}

.star-card:hover .avatar-img {
  transform: scale(1.08);
}

/* 排名徽章 */
.rank-badge {
  position: absolute;
  top: 8px;
  left: 16px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 800;
  color: #fff;
  z-index: 2;
}

.rank-1 {
  background: linear-gradient(135deg, #f59e0b, #eab308);
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.4);
}

.rank-2 {
  background: linear-gradient(135deg, #94a3b8, #64748b);
  box-shadow: 0 4px 12px rgba(148, 163, 184, 0.3);
}

.rank-3 {
  background: linear-gradient(135deg, #d97706, #b45309);
  box-shadow: 0 4px 12px rgba(217, 119, 6, 0.3);
}

/* 球星头像 */
.avatar-section {
  margin-top: 8px;
  display: flex;
  justify-content: center;
}

.avatar-ring {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  padding: 3px;
  background: linear-gradient(135deg, var(--bs-primary), #60a5fa);
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-glow-1 .avatar-ring {
  background: linear-gradient(135deg, #f59e0b, #fbbf24);
  box-shadow: 0 0 20px rgba(245, 158, 11, 0.3);
}

.avatar-glow-2 .avatar-ring {
  background: linear-gradient(135deg, #94a3b8, #cbd5e1);
  box-shadow: 0 0 16px rgba(148, 163, 184, 0.25);
}

.avatar-glow-3 .avatar-ring {
  background: linear-gradient(135deg, #d97706, #f59e0b);
  box-shadow: 0 0 16px rgba(217, 119, 6, 0.25);
}

.avatar-img {
  width: 94px;
  height: 94px;
  border-radius: 50%;
  object-fit: cover;
  object-position: center top;
  background: var(--bs-bg-dark-hover);
  transition: transform 0.3s ease;
}

.avatar-fallback {
  width: 94px;
  height: 94px;
  border-radius: 50%;
  background: var(--bs-bg-dark-hover);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: 800;
  color: var(--bs-text-secondary);
}

/* 球星信息 */
.star-header {
  text-align: center;
}

.star-name {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  color: var(--bs-text-primary);
}

.star-name-en {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  margin-top: 2px;
}

.star-meta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  color: var(--bs-text-secondary);
  margin-top: 6px;
}

.meta-pos {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--bs-primary);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  padding: 1px 8px;
  border-radius: 10px;
}

/* 匹配度 */
.sim-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.sim-ring-wrap {
  position: relative;
  width: 88px;
  height: 88px;
}

.sim-ring-svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.sim-track {
  fill: none;
  stroke: var(--bs-border);
  stroke-width: 6;
}

.sim-fill {
  fill: none;
  stroke-width: 6;
  stroke-linecap: round;
  transition: all 0.6s ease;
}

.sim-pct {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 800;
}

.sim-label {
  font-size: 12px;
  color: var(--bs-text-tertiary);
}

/* 四维度 */
.dim-mini-bars {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dim-mini-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dim-mini-name {
  font-size: 12px;
  color: var(--bs-text-secondary);
  width: 52px;
  flex-shrink: 0;
  text-align: right;
}

.dim-mini-track {
  flex: 1;
  height: 6px;
  background: var(--bs-border);
  border-radius: 3px;
  overflow: hidden;
}

.dim-mini-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.5s ease;
}

.dim-mini-val {
  font-size: 12px;
  font-weight: 700;
  color: var(--bs-text-secondary);
  width: 28px;
  text-align: right;
}

/* 标签 */
.style-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}

.style-tags :deep(.el-tag) {
  background: var(--bs-bg-dark-hover);
  border-color: var(--bs-border);
  color: var(--bs-text-secondary);
}

/* 评价 */
.star-comment {
  font-size: 13px;
  color: var(--bs-text-tertiary);
  line-height: 1.7;
  text-align: center;
  display: none;
  padding: 12px;
  background: var(--bs-bg-dark-hover);
  border-radius: 8px;
}

.star-card.expanded .star-comment {
  display: block;
}

.expand-btn {
  font-size: 12px;
  color: var(--bs-primary);
}
</style>
