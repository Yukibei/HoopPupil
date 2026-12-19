<template>
  <div class="match-result-wrap">
    <!-- Top1 大卡片 -->
    <div v-if="topMatch" class="top1-card">
      <div class="top1-badge">TOP 1</div>
      <div class="top1-header">
        <h3 class="star-name">{{ topMatch.starName }}</h3>
        <div class="similarity-ring">
          <svg viewBox="0 0 36 36" class="similarity-svg">
            <circle class="ring-bg" cx="18" cy="18" r="15.915" />
            <circle class="ring-fg" cx="18" cy="18" r="15.915" :stroke-dasharray="dashArray" stroke-dashoffset="0" />
          </svg>
          <span class="similarity-text">{{ simPct }}%</span>
        </div>
      </div>

      <!-- 四维度匹配详情 -->
      <div v-if="topMatch.dimensions" class="dimensions-grid">
        <div v-for="dim in topMatch.dimensions" :key="dim.name" class="dim-item">
          <span class="dim-label">{{ dim.name }}</span>
          <el-progress :percentage="Math.round(dim.score * 100)" :stroke-width="8"
            :color="dimColor(dim.score)" :show-text="false" />
          <span class="dim-score">{{ (dim.score * 100).toFixed(0) }}%</span>
        </div>
      </div>

      <!-- 左右分屏对比 -->
      <div class="compare-split">
        <div class="compare-side">
          <span class="compare-label">你的动作</span>
          <SkeletonCanvas :image-url="userImageUrl" :keypoints="userKeypoints" :width="280" :height="280" :show3d-toggle="false" />
        </div>
        <div class="compare-divider"><span class="vs-badge">VS</span></div>
        <div class="compare-side">
          <span class="compare-label">{{ topMatch.starName }}</span>
          <SkeletonCanvas :image-url="topMatch.templateImg" :keypoints="topMatch.starKeypoints || []" :width="280" :height="280" :show3d-toggle="false" />
        </div>
      </div>
    </div>

    <!-- Top2/Top3 小卡片 -->
    <div v-if="otherMatches.length" class="runner-up-list">
      <div v-for="m in otherMatches" :key="m.rank" class="runner-up-card">
        <div class="runner-rank">TOP {{ m.rank }}</div>
        <img v-if="m.templateImg" :src="m.templateImg" class="runner-img" alt="" />
        <div class="runner-info">
          <span class="runner-name">{{ m.starName }}</span>
          <span class="runner-sim">{{ (m.similarity * 100).toFixed(1) }}%</span>
        </div>
        <!-- 小卡片四维度简略 -->
        <div v-if="m.dimensions" class="runner-dims">
          <span v-for="d in m.dimensions" :key="d.name" class="runner-dim-tag" :style="{ color: dimColor(d.score) }">
            {{ d.name }} {{ (d.score * 100).toFixed(0) }}%
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import SkeletonCanvas from '../common/SkeletonCanvas.vue'

const props = defineProps({
  matches: { type: Array, default: () => [] },
  userImageUrl: { type: String, default: '' },
  userKeypoints: { type: Array, default: () => [] }
})

const topMatch = computed(() => props.matches.find((m) => m.rank === 1) || null)
const otherMatches = computed(() => props.matches.filter((m) => m.rank > 1))
const simPct = computed(() => topMatch.value ? (topMatch.value.similarity * 100).toFixed(1) : '0')
const dashArray = computed(() => {
  const pct = topMatch.value ? topMatch.value.similarity * 100 : 0
  return `${pct} ${100 - pct}`
})

function dimColor(score) {
  if (score >= 0.8) return '#10b981'
  if (score >= 0.6) return '#f59e0b'
  return '#ef4444'
}
</script>

<style scoped>
.match-result-wrap { display: flex; flex-direction: column; gap: 20px; }
.top1-card { position: relative; background: rgba(20, 20, 35, 0.95); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 20px; padding: 28px; overflow: hidden; }
.top1-card::before { content: ''; position: absolute; inset: 0; background: linear-gradient(135deg, rgba(59, 130, 246, 0.08), rgba(16, 185, 129, 0.05)); pointer-events: none; }
.top1-badge { position: absolute; top: 16px; right: 16px; background: linear-gradient(135deg, #f59e0b, #ef4444); color: #fff; font-size: 12px; font-weight: 800; padding: 4px 12px; border-radius: 20px; letter-spacing: 1px; }
.top1-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; position: relative; }
.star-name { font-size: 24px; font-weight: 800; color: #fff; margin: 0; }
.similarity-ring { position: relative; width: 64px; height: 64px; }
.similarity-svg { width: 64px; height: 64px; transform: rotate(-90deg); }
.ring-bg { fill: none; stroke: rgba(255, 255, 255, 0.08); stroke-width: 3; }
.ring-fg { fill: none; stroke: #10b981; stroke-width: 3; stroke-linecap: round; transition: stroke-dasharray 0.6s ease; }
.similarity-text { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 800; color: #10b981; }
/* 四维度网格 */
.dimensions-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 20px; padding: 14px; background: rgba(255, 255, 255, 0.03); border-radius: 12px; position: relative; }
.dim-item { display: flex; align-items: center; gap: 8px; }
.dim-label { font-size: 12px; color: rgba(255,255,255,0.6); width: 48px; flex-shrink: 0; }
.dim-score { font-size: 12px; font-weight: 700; width: 36px; text-align: right; flex-shrink: 0; }
.compare-split { display: flex; align-items: stretch; gap: 16px; position: relative; }
.compare-side { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.compare-label { font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, 0.6); }
.compare-divider { display: flex; align-items: center; justify-content: center; width: 40px; flex-shrink: 0; }
.vs-badge { background: rgba(255, 255, 255, 0.1); color: rgba(255, 255, 255, 0.6); font-size: 12px; font-weight: 800; padding: 6px 10px; border-radius: 8px; }
.runner-up-list { display: flex; gap: 16px; }
.runner-up-card { flex: 1; background: rgba(20, 20, 35, 0.8); border: 1px solid rgba(255, 255, 255, 0.06); border-radius: 14px; padding: 16px; display: flex; flex-direction: column; align-items: center; gap: 10px; transition: border-color 0.2s; }
.runner-up-card:hover { border-color: rgba(255, 255, 255, 0.15); }
.runner-rank { font-size: 11px; font-weight: 700; color: rgba(255, 255, 255, 0.4); letter-spacing: 1px; }
.runner-img { width: 80px; height: 80px; object-fit: cover; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.08); }
.runner-info { text-align: center; display: flex; flex-direction: column; gap: 4px; }
.runner-name { font-size: 14px; font-weight: 700; color: #fff; }
.runner-sim { font-size: 18px; font-weight: 800; color: #10b981; }
.runner-dims { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
.runner-dim-tag { font-size: 11px; font-weight: 600; padding: 2px 6px; background: rgba(255,255,255,0.05); border-radius: 4px; }
</style>
