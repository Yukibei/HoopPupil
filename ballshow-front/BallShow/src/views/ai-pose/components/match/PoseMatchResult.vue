<template>
  <div class="match-result-wrap">
    <div v-if="topMatch" class="hero-card">
      <div class="hero-card__glow hero-card__glow--blue"></div>
      <div class="hero-card__glow hero-card__glow--amber"></div>

      <div class="hero-header">
        <div>
          <div class="hero-kicker">POSE MATCH - TOP 1</div>
          <h3 class="star-name">{{ topMatch.starName }}</h3>
          <p class="hero-subtitle">匹配到的参考球星海报与姿态对比</p>
        </div>
        <div class="similarity-chip">
          <svg viewBox="0 0 36 36" class="similarity-svg">
            <circle class="ring-bg" cx="18" cy="18" r="15.915" />
            <circle class="ring-fg" cx="18" cy="18" r="15.915" :stroke-dasharray="dashArray" stroke-dashoffset="0" />
          </svg>
          <span class="similarity-text">{{ simPct }}%</span>
        </div>
      </div>

      <div class="compare-grid">
        <div class="compare-panel">
          <div class="compare-panel__meta">
            <span class="compare-label">你的动作</span>
            <span class="compare-note">上传图片骨架叠加</span>
          </div>
          <SkeletonCanvas
            :image-url="userImageUrl"
            :keypoints="userKeypoints"
            :width="280"
            :height="280"
            fallback-title="YOUR POSE"
          />
        </div>

        <div class="compare-divider">
          <span class="vs-badge">VS</span>
        </div>

        <div class="compare-panel compare-panel--star">
          <div class="compare-panel__meta">
            <span class="compare-label">{{ topMatch.starName }}</span>
            <span class="compare-note">{{ topMatch.posterUrl ? '项目海报参考图' : '海报缺失，使用占位卡' }}</span>
          </div>
          <SkeletonCanvas
            :image-url="topMatch.posterUrl"
            :keypoints="topMatch.starKeypoints || []"
            :width="280"
            :height="280"
            :fallback-title="topMatch.starName"
          />
        </div>
      </div>
    </div>

    <div v-if="otherMatches.length" class="runner-grid">
      <div
        v-for="match in otherMatches"
        :key="match.rank"
        class="runner-card"
        :class="`runner-card--${match.rank}`"
      >
        <div class="runner-card__head">
          <span class="runner-rank">TOP {{ match.rank }}</span>
          <span class="runner-sim">{{ formatSimilarity(match.similarity) }}%</span>
        </div>

        <div class="runner-poster" :class="{ 'runner-poster--fallback': !match.posterUrl }">
          <img v-if="match.posterUrl" :src="match.posterUrl" :alt="match.starName" class="runner-img" />
          <span v-else class="runner-fallback">{{ getMonogram(match.starName) }}</span>
        </div>

        <div class="runner-name">{{ match.starName }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import SkeletonCanvas from '@/views/ai-pose/components/SkeletonCanvas.vue'
import { resolveMatchPoster } from '@/views/ai-pose/match-poster'
import { buildDisplayMatches, formatSimilarityPercent } from '@/views/ai-pose/match-result-utils'

const props = defineProps({
  matches: { type: Array, default: () => [] },
  resultData: { type: Object, default: null },
  userImageUrl: { type: String, default: '' },
  userKeypoints: { type: Array, default: () => [] }
})

const resolvedMatches = computed(() => {
  const seenPoster = new Set()
  return buildDisplayMatches(props.resultData, props.matches).map((match) => {
    const directPoster = resolveMatchPoster(match.starName, match.templateImg)
    const fallbackPoster = resolveMatchPoster(match.starName, '')
    let posterUrl = directPoster

    // If backend returns duplicated template_img for multiple ranks, fallback to star-based local poster.
    if (posterUrl && seenPoster.has(posterUrl) && fallbackPoster && fallbackPoster !== posterUrl) {
      posterUrl = fallbackPoster
    }

    if (posterUrl) {
      seenPoster.add(posterUrl)
    }

    return {
      ...match,
      posterUrl
    }
  })
})

const topMatch = computed(() => resolvedMatches.value.find((match) => match.rank === 1) || resolvedMatches.value[0] || null)
const otherMatches = computed(() => resolvedMatches.value.filter((match) => match.rank > 1))
const simPct = computed(() => formatSimilarity(topMatch.value?.similarity))
const dashArray = computed(() => {
  const pct = Number(simPct.value) || 0
  return `${pct} ${100 - pct}`
})

function formatSimilarity(similarity) {
  return formatSimilarityPercent(similarity)
}

function getMonogram(starName) {
  const parts = String(starName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)

  if (!parts.length) {
    return 'NBA'
  }

  return parts.map((part) => part[0]?.toUpperCase() || '').join('')
}
</script>

<style scoped>
.match-result-wrap {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.hero-card {
  position: relative;
  overflow: hidden;
  padding: 28px;
  border-radius: 22px;
  border: 1px solid var(--pose-border, rgba(191, 219, 254, 0.92));
  background: linear-gradient(160deg, var(--pose-surface, rgba(255, 255, 255, 0.98)), var(--pose-surface-soft, rgba(239, 246, 255, 0.92)));
  box-shadow: 0 18px 40px rgba(var(--bs-primary-rgb, 37, 99, 235), 0.12);
}

.hero-card__glow {
  position: absolute;
  border-radius: 999px;
  filter: blur(10px);
  opacity: 0.6;
  pointer-events: none;
}

.hero-card__glow--blue {
  top: -40px;
  right: -30px;
  width: 180px;
  height: 180px;
  background: radial-gradient(circle, rgba(96, 165, 250, 0.34), transparent 68%);
}

.hero-card__glow--amber {
  bottom: -56px;
  left: -44px;
  width: 220px;
  height: 220px;
  background: radial-gradient(circle, rgba(251, 191, 36, 0.26), transparent 70%);
}

.hero-header,
.compare-grid,
.runner-grid {
  position: relative;
  z-index: 1;
}

.hero-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 22px;
}

.hero-kicker {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.16em;
  color: var(--pose-accent, #0369a1);
}

.star-name {
  margin: 8px 0 6px;
  font-size: 30px;
  line-height: 1.05;
  font-weight: 800;
  color: var(--pose-text-main, #0f172a);
}

.hero-subtitle {
  margin: 0;
  color: var(--pose-text-sub, #64748b);
  font-size: 14px;
}

.similarity-chip {
  position: relative;
  flex-shrink: 0;
  width: 74px;
  height: 74px;
}

.similarity-svg {
  width: 74px;
  height: 74px;
  transform: rotate(-90deg);
}

.ring-bg {
  fill: none;
  stroke: rgba(148, 163, 184, 0.25);
  stroke-width: 3;
}

.ring-fg {
  fill: none;
  stroke: var(--pose-accent, #2563eb);
  stroke-width: 3.2;
  stroke-linecap: round;
}

.similarity-text {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 800;
  color: var(--pose-accent, #1d4ed8);
}

.compare-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 54px minmax(0, 1fr);
  gap: 16px;
  align-items: center;
}

.compare-panel {
  padding: 16px;
  border-radius: 18px;
  border: 1px solid var(--pose-border, rgba(191, 219, 254, 0.7));
  background: color-mix(in srgb, var(--pose-surface, #fff) 78%, transparent);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.88);
}

.compare-panel--star {
  background: linear-gradient(180deg, color-mix(in srgb, var(--pose-surface, #fff) 88%, transparent), color-mix(in srgb, var(--pose-surface-soft, #eff6ff) 80%, transparent));
}

.compare-panel__meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.compare-label {
  font-size: 14px;
  font-weight: 700;
  color: var(--pose-text-main, #0f172a);
}

.compare-note {
  font-size: 12px;
  color: var(--pose-text-sub, #64748b);
}

.compare-divider {
  display: flex;
  align-items: center;
  justify-content: center;
}

.vs-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 999px;
  background: linear-gradient(135deg, #f97316, #ef4444);
  color: #fff;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  box-shadow: 0 12px 24px rgba(249, 115, 22, 0.22);
}

.runner-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.runner-card {
  padding: 16px;
  border-radius: 18px;
  border: 1px solid var(--pose-border, rgba(226, 232, 240, 0.95));
  background: linear-gradient(165deg, color-mix(in srgb, var(--pose-surface, #fff) 97%, transparent), color-mix(in srgb, var(--pose-surface-soft, #f8fafc) 95%, transparent));
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.08);
}

.runner-card--2 {
  border-color: rgba(125, 211, 252, 0.8);
}

.runner-card--3 {
  border-color: rgba(253, 224, 71, 0.75);
}

.runner-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.runner-rank {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: var(--pose-text-sub, #475569);
}

.runner-sim {
  font-size: 18px;
  font-weight: 800;
  color: var(--pose-accent, #2563eb);
}

.runner-poster {
  height: 260px;
  border-radius: 16px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, color-mix(in srgb, var(--pose-surface-soft, #dbeafe) 95%, transparent), color-mix(in srgb, var(--pose-surface-soft, #e0f2fe) 80%, transparent));
  border: 1px solid var(--pose-border, rgba(191, 219, 254, 0.75));
  padding: 10px;
}

.runner-poster--fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(14, 165, 233, 0.18), rgba(249, 115, 22, 0.18));
}

.runner-img {
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  display: block;
  object-fit: contain;
}

.runner-fallback {
  font-size: 36px;
  font-weight: 800;
  color: color-mix(in srgb, var(--pose-text-main, #0f172a) 75%, transparent);
  letter-spacing: 0.08em;
}

.runner-name {
  margin-top: 12px;
  font-size: 15px;
  font-weight: 700;
  color: var(--pose-text-main, #0f172a);
}

@media (max-width: 1100px) {
  .compare-grid {
    grid-template-columns: 1fr;
  }

  .compare-divider {
    order: -1;
    margin: 4px 0;
  }
}

@media (max-width: 768px) {
  .hero-card {
    padding: 20px;
  }

  .hero-header {
    flex-direction: column;
  }

  .runner-grid {
    grid-template-columns: 1fr;
  }
}
</style>
