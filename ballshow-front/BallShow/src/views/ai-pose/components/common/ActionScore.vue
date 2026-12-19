<template>
  <div class="action-score-wrap" :class="{ 'is-dark': isDark }">
    <h4 class="score-title">动作评分</h4>
    <div ref="gaugeRef" class="gauge-box"></div>
    <div class="score-meta">
      <div class="meta-row">
        <span class="meta-label">动作类型</span>
        <el-tag :type="actionTagType" effect="dark" size="small">{{ actionLabel }}</el-tag>
      </div>
      <div class="meta-row">
        <span class="meta-label">分析耗时</span>
        <span class="meta-value">{{ costMs }}ms</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  score: { type: Number, default: 0 },
  actionType: { type: String, default: '' },
  actionLabel: { type: String, default: '--' },
  costMs: { type: Number, default: 0 }
})

const gaugeRef = ref(null)
let chart = null

const isDark = ref(document.documentElement.classList.contains('dark'))
let themeObserver = null

const actionTagType = computed(() => {
  const m = { shoot: 'danger', dribble: 'warning', pass: '', defend: 'success', layup: 'warning', dunk: 'danger' }
  return m[props.actionType] || 'info'
})

function getScoreColor(score) {
  if (score >= 80) return ['#10b981', '#34d399']
  if (score >= 60) return ['#f59e0b', '#fbbf24']
  return ['#ef4444', '#f87171']
}

function renderGauge() {
  if (!chart) return
  const [c1, c2] = getScoreColor(props.score)
  const dark = isDark.value

  const pointerColor = dark ? '#f1f5f9' : '#3b82f6'
  const axisLineBg = dark ? 'rgba(239,68,68,0.15)' : 'rgba(59,130,246,0.12)'
  const anchorColor = dark ? '#ef4444' : '#3b82f6'
  const detailColor = dark ? '#f1f5f9' : '#0f172a'

  chart.setOption({
    series: [{
      type: 'gauge',
      startAngle: 200,
      endAngle: -20,
      min: 0,
      max: 100,
      radius: '90%',
      center: ['50%', '55%'],
      progress: {
        show: true,
        width: 14,
        roundCap: true,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: c1 },
            { offset: 1, color: c2 }
          ])
        }
      },
      pointer: { show: true, length: '50%', width: 5, itemStyle: { color: pointerColor } },
      axisLine: { lineStyle: { width: 14, color: [[1, axisLineBg]] } },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      anchor: {
        show: true,
        showAbove: true,
        size: 16,
        itemStyle: { color: anchorColor, shadowBlur: 8, shadowColor: c1 }
      },
      title: { show: false },
      detail: {
        fontSize: 36,
        fontWeight: 800,
        color: detailColor,
        offsetCenter: [0, '15%'],
        formatter: '{value}',
        valueAnimation: true
      },
      data: [{ value: props.score }]
    }]
  }, true)
}

function handleResize() { chart?.resize() }

watch(() => props.score, () => nextTick(renderGauge))
watch(isDark, () => nextTick(renderGauge))

onMounted(() => {
  themeObserver = new MutationObserver(() => {
    isDark.value = document.documentElement.classList.contains('dark')
  })
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  if (gaugeRef.value) {
    chart = echarts.init(gaugeRef.value)
    renderGauge()
  }
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  themeObserver?.disconnect()
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
})
</script>

<style scoped>
/* 日间模式（默认） */
.action-score-wrap {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.95);
  border-radius: 16px;
  padding: 20px;
  text-align: center;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
}

.score-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--bs-text-primary, #0f172a);
  margin: 0 0 8px;
}

.gauge-box {
  width: 100%;
  height: 200px;
}

.score-meta {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
}

.meta-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  font-size: 13px;
}

.meta-label {
  color: var(--bs-text-secondary, #6b7280);
}

.meta-value {
  color: var(--bs-text-primary, #0f172a);
  font-weight: 600;
}

/* 暗黑模式 */
.action-score-wrap.is-dark {
  background: rgba(20, 20, 35, 0.95);
  border-color: rgba(239, 68, 68, 0.2);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.3);
}

.action-score-wrap.is-dark .score-title {
  color: #f1f5f9;
}

.action-score-wrap.is-dark .meta-label {
  color: rgba(255, 255, 255, 0.5);
}

.action-score-wrap.is-dark .meta-value {
  color: rgba(255, 255, 255, 0.8);
}
</style>
