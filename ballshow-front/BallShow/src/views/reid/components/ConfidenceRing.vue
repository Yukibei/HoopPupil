<template>
  <div class="confidence-ring" :class="tierClass" :title="`相似度 ${displayPercent}%`">
    <svg class="ring-svg" viewBox="0 0 44 44">
      <!-- 背景轨道 -->
      <circle
        class="ring-track"
        cx="22" cy="22" r="18"
        fill="none"
        :stroke-width="strokeWidth"
      />
      <!-- 进度弧 -->
      <circle
        class="ring-progress"
        cx="22" cy="22" r="18"
        fill="none"
        :stroke-width="strokeWidth"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="dashOffset"
        stroke-linecap="round"
        transform="rotate(-90 22 22)"
      />
    </svg>
    <span class="ring-text">{{ displayPercent }}<small>%</small></span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  /** 0~1 之间的相似度分数 */
  score: { type: Number, default: 0 },
  /** 环宽 */
  strokeWidth: { type: Number, default: 3.5 },
  /** 是否启用视觉映射（将 ReID cosine similarity 映射到更直观的区间） */
  visualScale: { type: Boolean, default: true }
})

const radius = 18
const circumference = 2 * Math.PI * radius

/**
 * ReID cosine similarity 视觉映射
 * 原始值通常在 0.3~0.98，直接展示百分比会让中等匹配看起来"很低"
 * 映射：[0.3, 1.0] → [60%, 100%]，保持排序不变，让展示更符合直觉
 */
function visualMap(raw) {
  const LOW = 0.3, HIGH = 1.0
  const OUT_LOW = 0.6, OUT_HIGH = 1.0
  if (raw <= LOW) return raw / LOW * OUT_LOW
  return OUT_LOW + (raw - LOW) / (HIGH - LOW) * (OUT_HIGH - OUT_LOW)
}

const clampedScore = computed(() => Math.max(0, Math.min(1, props.score)))
const mappedScore = computed(() => props.visualScale ? visualMap(clampedScore.value) : clampedScore.value)
const displayPercent = computed(() => (mappedScore.value * 100).toFixed(1))
const dashOffset = computed(() => circumference * (1 - mappedScore.value))

const tierClass = computed(() => {
  const s = mappedScore.value
  if (s >= 0.85) return 'tier-high'
  if (s >= 0.7) return 'tier-mid'
  return 'tier-low'
})
</script>

<style scoped>
.confidence-ring {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
}

.ring-svg {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
}

.ring-track {
  stroke: color-mix(in srgb, var(--bs-border) 60%, transparent);
}

.ring-progress {
  transition: stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1);
}

.ring-text {
  position: relative;
  font-size: 11px;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.02em;
}

.ring-text small {
  font-size: 8px;
  font-weight: 600;
  opacity: 0.7;
}

/* 高置信度：绿色 */
.tier-high .ring-progress {
  stroke: var(--bs-success, #22c55e);
  filter: drop-shadow(0 0 4px color-mix(in srgb, var(--bs-success, #22c55e) 40%, transparent));
}

.tier-high .ring-text {
  color: var(--bs-success, #22c55e);
}

/* 中置信度：黄/橙 */
.tier-mid .ring-progress {
  stroke: var(--bs-warning, #f59e0b);
  filter: drop-shadow(0 0 4px color-mix(in srgb, var(--bs-warning, #f59e0b) 30%, transparent));
}

.tier-mid .ring-text {
  color: var(--bs-warning, #f59e0b);
}

/* 低置信度：红色 */
.tier-low .ring-progress {
  stroke: var(--bs-danger, #ef4444);
  filter: drop-shadow(0 0 4px color-mix(in srgb, var(--bs-danger, #ef4444) 30%, transparent));
}

.tier-low .ring-text {
  color: var(--bs-danger, #ef4444);
}
</style>
