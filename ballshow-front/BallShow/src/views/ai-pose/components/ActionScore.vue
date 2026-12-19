<template>
  <div class="action-score-wrap">
    <h4 class="score-title">{{ title }}</h4>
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
  title: { type: String, default: '动作评分' },
  actionType: { type: String, default: '' },
  actionLabel: { type: String, default: '--' },
  costMs: { type: Number, default: 0 }
})

const gaugeRef = ref(null)
let chart = null

// 暗黑模式检测
const isDark = ref(document.documentElement.classList.contains('dark'))
let observer = null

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
      pointer: {
        show: true,
        length: '54%',
        width: 6,
        itemStyle: {
          color: '#fcd34d',
          shadowColor: '#fb923c',
          shadowBlur: 12
        }
      },
      axisLine: {
        lineStyle: {
          width: 14,
          color: [[1, dark ? 'rgba(248,113,113,0.15)' : 'rgba(59,130,246,0.12)']]
        }
      },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      anchor: {
        show: true,
        showAbove: true,
        size: 16,
        itemStyle: {
          color: dark ? '#ef4444' : '#3b82f6',
          shadowBlur: 8,
          shadowColor: c1
        }
      },
      title: { show: false },
      detail: {
        fontSize: 36,
        fontWeight: 800,
        color: dark ? '#f1f5f9' : '#0f172a',
        offsetCenter: [0, '38%'],
        formatter: (value) => Number(value || 0).toFixed(2),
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
  if (gaugeRef.value) {
    chart = echarts.init(gaugeRef.value)
    renderGauge()
  }
  window.addEventListener('resize', handleResize)
  observer = new MutationObserver(() => {
    isDark.value = document.documentElement.classList.contains('dark')
  })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
  observer?.disconnect()
})
</script>

<style scoped>
.action-score-wrap {
  background:
    radial-gradient(circle, rgba(148, 163, 184, 0.22) 1.1px, transparent 1.2px),
    linear-gradient(160deg, rgba(255, 255, 255, 0.97), rgba(241, 245, 249, 0.95));
  background-size: 22px 22px, 100% 100%;
  border: 1px solid rgba(191, 219, 254, 0.85);
  border-radius: 16px;
  padding: 20px;
  text-align: center;
  box-shadow: 0 8px 20px rgba(148, 163, 184, 0.22);
}

.score-title {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 8px;
}

.gauge-box {
  width: 100%;
  height: 200px;
}

.score-meta {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 8px;
}

.meta-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 12px;
  font-size: 13px;
}

.meta-label { color: #64748b; }
.meta-value { color: #334155; font-weight: 600; }

/* ===== 暗黑模式 - 红黑色系 ===== */
:global(html.dark) .action-score-wrap,
:global(html.theme-dark) .action-score-wrap,
:global(body.dark) .action-score-wrap,
:global(body.theme-dark) .action-score-wrap,
:global(.dark) .action-score-wrap,
:global(.theme-dark) .action-score-wrap {
  background:
    radial-gradient(circle, rgba(248, 113, 113, 0.16) 1.1px, transparent 1.2px),
    linear-gradient(160deg, rgba(22, 27, 34, 0.96), rgba(33, 38, 45, 0.9));
  background-size: 22px 22px, 100% 100%;
  border-color: var(--bs-border, #30363d);
  box-shadow: 0 8px 20px rgba(2, 6, 23, 0.34);
}

:global(html.dark) .score-title,
:global(html.theme-dark) .score-title,
:global(body.dark) .score-title,
:global(body.theme-dark) .score-title,
:global(.dark) .score-title,
:global(.theme-dark) .score-title {
  color: #f8fafc;
}

:global(html.dark) .meta-row,
:global(html.theme-dark) .meta-row,
:global(body.dark) .meta-row,
:global(body.theme-dark) .meta-row,
:global(.dark) .meta-row,
:global(.theme-dark) .meta-row {
  background: linear-gradient(135deg, rgba(127, 29, 29, 0.18), rgba(15, 23, 42, 0.18));
  border: 1px solid rgba(248, 113, 113, 0.12);
  border-radius: 12px;
}

:global(html.dark) .meta-label,
:global(html.theme-dark) .meta-label,
:global(body.dark) .meta-label,
:global(body.theme-dark) .meta-label,
:global(.dark) .meta-label,
:global(.theme-dark) .meta-label {
  color: rgba(226, 232, 240, 0.86);
}

:global(html.dark) .meta-value,
:global(html.theme-dark) .meta-value,
:global(body.dark) .meta-value,
:global(body.theme-dark) .meta-value,
:global(.dark) .meta-value,
:global(.theme-dark) .meta-value {
  color: #ffffff;
}
</style>
