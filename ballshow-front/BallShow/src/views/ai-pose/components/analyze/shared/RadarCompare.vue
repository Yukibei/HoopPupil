<template>
  <div class="radar-compare-wrap">
    <h4 class="radar-title">
      <el-icon><TrendCharts /></el-icon>
      姿态雷达对比
    </h4>

    <!-- 雷达图 -->
    <div ref="chartRef" class="radar-chart-box"></div>

    <!-- 图例 -->
    <div class="legend-bar">
      <span class="legend-item">
        <span class="legend-dot legend-dot--user"></span>
        我的动作
      </span>
      <span class="legend-item">
        <span class="legend-dot legend-dot--std"></span>
        {{ standardRef.name }} (标准)
      </span>
    </div>

    <!-- 维度得分明细 -->
    <div class="score-grid">
      <div v-for="(label, idx) in dimensionLabels" :key="idx" class="score-cell">
        <span class="score-label">{{ label }}</span>
        <div class="score-bar-track">
          <div class="score-bar-fill" :style="{ width: userScores[idx] + '%', background: barColor(userScores[idx]) }"></div>
        </div>
        <span class="score-num">{{ userScores[idx] }}</span>
      </div>
    </div>

    <!-- 综合评语 -->
    <div class="comment-box">
      <el-icon class="comment-icon"><InfoFilled /></el-icon>
      <span class="comment-text">{{ comment }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { TrendCharts, InfoFilled } from '@element-plus/icons-vue'
import {
  extractRawDimensions,
  computeScores,
  getStandardRef,
  generateComment,
  DIMENSION_LABELS
} from './radarUtils'

const props = defineProps({
  keypoints: { type: Array, default: () => [] },
  actionType: { type: String, default: 'shoot' },
  actionScore: { type: Number, default: 0 }
})

const chartRef = ref(null)
let chart = null

// 暗黑模式检测
const isDark = ref(document.documentElement.classList.contains('dark'))
let observer = null

const dimensionLabels = DIMENSION_LABELS

// 标准参考数据
const standardRef = computed(() => getStandardRef(props.actionType))

// 用户 6 维评分
const userScores = computed(() => {
  const raw = extractRawDimensions(props.keypoints)
  return computeScores(raw, props.actionType)
})

// 综合评语
const comment = computed(() => generateComment(userScores.value, props.actionType, props.actionScore))

// 维度得分条颜色
function barColor(score) {
  if (score >= 80) return 'linear-gradient(90deg, #10b981, #34d399)'
  if (score >= 60) return 'linear-gradient(90deg, #f59e0b, #fbbf24)'
  return 'linear-gradient(90deg, #ef4444, #f87171)'
}

// 渲染雷达图
function renderChart() {
  if (!chart) return
  const std = standardRef.value
  const dark = isDark.value

  // 日间蓝色系 / 暗黑红色系
  const userColor1 = dark ? '#ef4444' : '#3b82f6'
  const userColor2 = dark ? '#f87171' : '#60a5fa'
  const userAreaColor1 = dark ? 'rgba(239, 68, 68, 0.35)' : 'rgba(59, 130, 246, 0.35)'
  const userAreaColor2 = dark ? 'rgba(239, 68, 68, 0.05)' : 'rgba(59, 130, 246, 0.05)'

  chart.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: dark ? 'rgba(15, 15, 25, 0.95)' : 'rgba(255, 255, 255, 0.96)',
      borderColor: dark ? 'rgba(248, 113, 113, 0.3)' : 'rgba(59, 130, 246, 0.3)',
      textStyle: { color: dark ? '#94a3b8' : '#475569', fontSize: 12 }
    },
    radar: {
      indicator: dimensionLabels.map(name => ({ name, max: 100 })),
      shape: 'polygon',
      center: ['50%', '52%'],
      radius: '68%',
      splitNumber: 4,
      axisName: {
        color: dark ? 'rgba(255, 255, 255, 0.7)' : '#475569',
        fontSize: 12,
        fontWeight: 500
      },
      splitLine: {
        lineStyle: { color: dark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(71, 85, 105, 0.15)' }
      },
      splitArea: { show: false },
      axisLine: {
        lineStyle: { color: dark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(71, 85, 105, 0.1)' }
      }
    },
    series: [{
      type: 'radar',
      data: [
        {
          value: userScores.value,
          name: '我的动作',
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: userColor1 },
              { offset: 1, color: userColor2 }
            ]),
            width: 2
          },
          areaStyle: {
            color: new echarts.graphic.RadialGradient(0.5, 0.5, 1, [
              { offset: 0, color: userAreaColor1 },
              { offset: 1, color: userAreaColor2 }
            ])
          },
          itemStyle: { color: userColor2 }
        },
        {
          value: std.scores,
          name: std.name + ' (标准)',
          symbol: 'diamond',
          symbolSize: 5,
          lineStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#10b981' },
              { offset: 1, color: '#34d399' }
            ]),
            width: 2,
            type: 'dashed'
          },
          areaStyle: {
            color: new echarts.graphic.RadialGradient(0.5, 0.5, 1, [
              { offset: 0, color: 'rgba(16, 185, 129, 0.2)' },
              { offset: 1, color: 'rgba(16, 185, 129, 0.02)' }
            ])
          },
          itemStyle: { color: '#34d399' }
        }
      ]
    }]
  }, true)
}

function handleResize() { chart?.resize() }

watch([() => props.keypoints, () => props.actionType], () => {
  nextTick(renderChart)
}, { deep: true })

watch(isDark, () => nextTick(renderChart))

onMounted(() => {
  if (chartRef.value) {
    chart = echarts.init(chartRef.value)
    renderChart()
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
/* 默认：白天模式 - 蓝白浅色系 */
.radar-compare-wrap {
  background:
    radial-gradient(circle, rgba(148, 163, 184, 0.22) 1.1px, transparent 1.2px),
    linear-gradient(160deg, rgba(255, 255, 255, 0.97), rgba(241, 245, 249, 0.95));
  background-size: 22px 22px, 100% 100%;
  border: 1px solid rgba(191, 219, 254, 0.82);
  border-radius: 16px;
  padding: 20px;
  min-height: 380px;
  transition: box-shadow 0.3s ease;
  color: #0f172a;
  box-shadow: 0 8px 20px rgba(148, 163, 184, 0.22);
}

.radar-compare-wrap:hover {
  box-shadow: 0 8px 24px rgba(14, 165, 233, 0.22);
  border-color: rgba(14, 165, 233, 0.5) !important;
}

.radar-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 4px;
}

.radar-title .el-icon {
  color: #0ea5e9;
}

.radar-chart-box { width: 100%; height: 240px; }

/* 图例 */
.legend-bar { display: flex; justify-content: center; gap: 24px; margin: 4px 0 14px; }
.legend-item { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #64748b; }
.legend-dot { width: 10px; height: 10px; border-radius: 50%; }
.legend-dot--user { background: #0ea5e9; box-shadow: 0 0 6px rgba(14, 165, 233, 0.4); }
.legend-dot--std { background: #10b981; box-shadow: 0 0 6px rgba(16, 185, 129, 0.4); }

/* 维度得分明细 */
.score-grid { display: flex; flex-direction: column; gap: 6px; padding: 0 4px; }
.score-cell { display: flex; align-items: center; gap: 10px; }
.score-label { width: 64px; font-size: 12px; color: #64748b; flex-shrink: 0; text-align: right; }
.score-bar-track { flex: 1; height: 6px; border-radius: 3px; background: #e2e8f0; overflow: hidden; }
.score-bar-fill { height: 100%; border-radius: 3px; transition: width 0.6s ease; }
.score-num { width: 28px; font-size: 12px; font-weight: 700; color: #334155; text-align: right; flex-shrink: 0; }

/* 评语 */
.comment-box { display: flex; align-items: flex-start; gap: 8px; margin-top: 14px; padding: 10px 14px; background: rgba(14, 165, 233, 0.08); border: 1px solid rgba(14, 165, 233, 0.2); border-radius: 10px; }
.comment-icon { color: #0ea5e9; font-size: 16px; margin-top: 1px; flex-shrink: 0; }
.comment-text { font-size: 13px; color: #334155; line-height: 1.5; }

/* ===== 暗黑模式 - 红黑色系 ===== */
:global(html.dark) .radar-compare-wrap,
:global(html.theme-dark) .radar-compare-wrap,
:global(body.dark) .radar-compare-wrap,
:global(body.theme-dark) .radar-compare-wrap,
:global(.dark) .radar-compare-wrap,
:global(.theme-dark) .radar-compare-wrap {
  background:
    radial-gradient(circle, rgba(248, 113, 113, 0.16) 1.1px, transparent 1.2px),
    linear-gradient(160deg, rgba(22, 27, 34, 0.96), rgba(33, 38, 45, 0.9));
  background-size: 22px 22px, 100% 100%;
  border-color: var(--bs-border, #30363d);
  color: #e2e8f0;
  box-shadow: 0 8px 20px rgba(2, 6, 23, 0.34);
}

:global(html.dark) .radar-compare-wrap:hover,
:global(html.theme-dark) .radar-compare-wrap:hover,
:global(body.dark) .radar-compare-wrap:hover,
:global(body.theme-dark) .radar-compare-wrap:hover,
:global(.dark) .radar-compare-wrap:hover,
:global(.theme-dark) .radar-compare-wrap:hover {
  box-shadow: 0 12px 28px rgba(248, 113, 113, 0.18);
  border-color: rgba(248, 113, 113, 0.56) !important;
}

:global(html.dark) .radar-title,
:global(html.theme-dark) .radar-title,
:global(body.dark) .radar-title,
:global(body.theme-dark) .radar-title,
:global(.dark) .radar-title,
:global(.theme-dark) .radar-title {
  color: var(--bs-text-primary, #e6edf3);
}

:global(html.dark) .radar-title .el-icon,
:global(html.theme-dark) .radar-title .el-icon,
:global(body.dark) .radar-title .el-icon,
:global(body.theme-dark) .radar-title .el-icon,
:global(.dark) .radar-title .el-icon,
:global(.theme-dark) .radar-title .el-icon {
  color: #f87171;
}

:global(html.dark) .legend-item,
:global(html.theme-dark) .legend-item,
:global(body.dark) .legend-item,
:global(body.theme-dark) .legend-item,
:global(.dark) .legend-item,
:global(.theme-dark) .legend-item {
  color: var(--bs-text-secondary, #8b949e);
}

:global(html.dark) .legend-dot--user,
:global(html.theme-dark) .legend-dot--user,
:global(body.dark) .legend-dot--user,
:global(body.theme-dark) .legend-dot--user,
:global(.dark) .legend-dot--user,
:global(.theme-dark) .legend-dot--user {
  background: #ef4444;
  box-shadow: 0 0 6px rgba(239, 68, 68, 0.4);
}

:global(html.dark) .score-label,
:global(html.theme-dark) .score-label,
:global(body.dark) .score-label,
:global(body.theme-dark) .score-label,
:global(.dark) .score-label,
:global(.theme-dark) .score-label {
  color: var(--bs-text-secondary, #8b949e);
}

:global(html.dark) .score-bar-track,
:global(html.theme-dark) .score-bar-track,
:global(body.dark) .score-bar-track,
:global(body.theme-dark) .score-bar-track,
:global(.dark) .score-bar-track,
:global(.theme-dark) .score-bar-track {
  background: rgba(255, 255, 255, 0.06);
}

:global(html.dark) .score-num,
:global(html.theme-dark) .score-num,
:global(body.dark) .score-num,
:global(body.theme-dark) .score-num,
:global(.dark) .score-num,
:global(.theme-dark) .score-num {
  color: var(--bs-text-primary, #e6edf3);
}

:global(html.dark) .comment-box,
:global(html.theme-dark) .comment-box,
:global(body.dark) .comment-box,
:global(body.theme-dark) .comment-box,
:global(.dark) .comment-box,
:global(.theme-dark) .comment-box {
  background: rgba(248, 113, 113, 0.1);
  border-color: rgba(248, 113, 113, 0.2);
}

:global(html.dark) .comment-icon,
:global(html.theme-dark) .comment-icon,
:global(body.dark) .comment-icon,
:global(body.theme-dark) .comment-icon,
:global(.dark) .comment-icon,
:global(.theme-dark) .comment-icon {
  color: #f87171;
}

:global(html.dark) .comment-text,
:global(html.theme-dark) .comment-text,
:global(body.dark) .comment-text,
:global(body.theme-dark) .comment-text,
:global(.dark) .comment-text,
:global(.theme-dark) .comment-text {
  color: var(--bs-text-secondary, #8b949e);
}
</style>
