<template>
  <div class="body-feature-panel">
    <h4 class="panel-title">
      <el-icon><User /></el-icon>
      身体特征评估
    </h4>

    <!-- 身体轮廓 + 标注 -->
    <div class="body-figure">
      <svg viewBox="0 0 160 320" class="figure-svg">
        <!-- 简化人体 -->
        <ellipse cx="80" cy="35" rx="18" ry="22" class="fig-outline" />
        <line x1="80" y1="57" x2="80" y2="170" class="fig-line" />
        <line x1="80" y1="80" x2="40" y2="145" class="fig-line" />
        <line x1="80" y1="80" x2="120" y2="145" class="fig-line" />
        <line x1="80" y1="170" x2="55" y2="270" class="fig-line" />
        <line x1="80" y1="170" x2="105" y2="270" class="fig-line" />
        <!-- 身高标注线 -->
        <line x1="145" y1="13" x2="145" y2="280" class="anno-line" />
        <line x1="140" y1="13" x2="150" y2="13" class="anno-line" />
        <line x1="140" y1="280" x2="150" y2="280" class="anno-line" />
        <!-- 臂展标注线 -->
        <line x1="35" y1="145" x2="125" y2="145" class="anno-line" />
        <line x1="35" y1="140" x2="35" y2="150" class="anno-line" />
        <line x1="125" y1="140" x2="125" y2="150" class="anno-line" />
      </svg>

      <!-- 标注文字 -->
      <div class="anno-height">{{ estHeight }} cm</div>
      <div class="anno-wingspan">{{ estWingspan }} cm</div>
    </div>

    <!-- 数据展示 -->
    <div class="feature-list">
      <div class="feature-item">
        <span class="feat-label">预估身高</span>
        <span class="feat-value">{{ estHeight }} cm</span>
        <CompareBar :value="estHeight" :avg="nbaAvgHeight" unit="cm" />
      </div>
      <div class="feature-item">
        <span class="feat-label">预估臂展</span>
        <span class="feat-value">{{ estWingspan }} cm</span>
        <CompareBar :value="estWingspan" :avg="nbaAvgWingspan" unit="cm" />
      </div>
      <div class="feature-item">
        <span class="feat-label">体型分类</span>
        <el-tag effect="dark" size="small">{{ bodyType }}</el-tag>
      </div>
      <div v-if="estimation.headBodyRatio" class="feature-item">
        <span class="feat-label">头身比</span>
        <span class="feat-value">1:{{ estimation.headBodyRatio.toFixed(1) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, h } from 'vue'
import { User } from '@element-plus/icons-vue'

const props = defineProps({
  estimation: { type: Object, default: () => ({}) }
})

const nbaAvgHeight = 198.5
const nbaAvgWingspan = 211.3

const estHeight = computed(() => props.estimation.estHeightCm?.toFixed(1) ?? '--')
const estWingspan = computed(() => props.estimation.estWingspanCm?.toFixed(1) ?? '--')
const bodyType = computed(() => props.estimation.bodyType || '未知')

/** 内联对比条组件 */
const CompareBar = (barProps) => {
  const val = Number(barProps.value) || 0
  const avg = barProps.avg || 0
  const pct = avg > 0 ? Math.min(120, (val / avg) * 100) : 50
  const color = pct >= 100 ? '#10b981' : pct >= 90 ? '#3b82f6' : '#f59e0b'
  return h('div', { class: 'compare-bar' }, [
    h('div', { class: 'bar-track' }, [
      h('div', { class: 'bar-fill', style: { width: Math.min(100, pct) + '%', background: color } }),
      h('div', { class: 'bar-avg-mark', style: { left: '83%' } })
    ]),
    h('span', { class: 'bar-avg-label' }, `NBA均值 ${avg}${barProps.unit}`)
  ])
}
</script>

<style scoped>
.body-feature-panel {
  padding: 24px;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: 16px;
  height: 100%;
  transition: all 0.3s ease;
}

.body-feature-panel:hover {
  border-color: var(--bs-primary-light);
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  font-weight: 700;
  color: var(--bs-text-primary);
  margin: 0 0 20px;
}

.panel-title .el-icon {
  color: var(--bs-primary);
}

/* 人体图 */
.body-figure {
  position: relative;
  width: 160px;
  height: 220px;
  margin: 0 auto 20px;
}

.figure-svg {
  width: 100%;
  height: 100%;
}

.fig-outline {
  fill: none;
  stroke: var(--bs-border);
  stroke-width: 2;
}

.fig-line {
  stroke: var(--bs-border);
  stroke-width: 2;
  stroke-linecap: round;
}

.anno-line {
  stroke: var(--bs-primary);
  stroke-width: 1;
  stroke-dasharray: 3 2;
  opacity: 0.5;
}

.anno-height {
  position: absolute;
  right: -10px;
  top: 50%;
  transform: translateY(-50%) rotate(-90deg);
  font-size: 12px;
  color: var(--bs-primary);
  font-weight: 600;
  white-space: nowrap;
}

.anno-wingspan {
  position: absolute;
  bottom: 30%;
  left: 50%;
  transform: translateX(-50%);
  font-size: 12px;
  color: var(--bs-primary);
  font-weight: 600;
}

/* 数据列表 */
.feature-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.feature-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.feat-label {
  font-size: 13px;
  color: var(--bs-text-secondary);
}

.feat-value {
  font-size: 15px;
  font-weight: 700;
  color: var(--bs-text-primary);
}

/* 标签样式 */
.feature-item :deep(.el-tag) {
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  border: none;
  width: fit-content;
}

/* 对比条 */
:deep(.compare-bar) {
  margin-top: 6px;
}

:deep(.bar-track) {
  position: relative;
  height: 6px;
  background: var(--bs-border);
  border-radius: 3px;
  overflow: visible;
}

:deep(.bar-fill) {
  height: 100%;
  border-radius: 3px;
  transition: width 0.5s ease;
}

:deep(.bar-avg-mark) {
  position: absolute;
  top: -4px;
  width: 2px;
  height: 14px;
  background: var(--bs-text-tertiary);
  border-radius: 1px;
}

:deep(.bar-avg-label) {
  font-size: 11px;
  color: var(--bs-text-tertiary);
  margin-top: 4px;
  display: block;
}
</style>
