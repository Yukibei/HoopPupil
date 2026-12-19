<template>
  <div class="report-layout" ref="reportEl">
    <!-- 封面页 -->
    <section class="report-page cover-page">
      <div class="cover-bg"></div>
      <div class="cover-content">
        <div class="cover-logo">BallShow</div>
        <h1 class="cover-title">动作分析报告</h1>
        <div v-if="reportData.userImageUrl" class="cover-avatar">
          <img :src="reportData.userImageUrl" alt="" class="cover-img" />
        </div>
        <div class="cover-meta">
          <span>{{ reportData.userName || '用户' }}</span>
          <span>{{ reportData.createTime || formatDate() }}</span>
        </div>
      </div>
    </section>

    <!-- 评分总览页 -->
    <section class="report-page summary-page">
      <ReportHeader title="评分总览" :user-name="reportData.userName" :date="reportData.createTime" />
      <div class="summary-content">
        <div class="summary-left">
          <div class="big-score-card">
            <span class="report-big-score">{{ overallScore.toFixed(0) }}</span>
            <span class="report-grade" :style="{ color: gradeColor }">{{ grade }}</span>
          </div>
          <div class="action-info">
            <span class="action-type-label">动作类型</span>
            <span class="action-type-val">{{ reportData.actionLabel || reportData.actionType || '--' }}</span>
          </div>
        </div>
        <div class="summary-right">
          <div ref="summaryRadarRef" class="summary-radar"></div>
        </div>
      </div>
    </section>

    <!-- 骨骼对比页 -->
    <section class="report-page skeleton-page">
      <ReportHeader title="骨骼对比" :user-name="reportData.userName" :date="reportData.createTime" />
      <div class="skeleton-compare">
        <div class="skel-side">
          <div class="skel-label">用户动作</div>
          <div class="skel-placeholder">
            <img v-if="reportData.userImageUrl" :src="reportData.userImageUrl" class="skel-img" alt="" />
          </div>
        </div>
        <div class="skel-side">
          <div class="skel-label">标准动作</div>
          <div class="skel-placeholder">
            <img v-if="reportData.standardImageUrl" :src="reportData.standardImageUrl" class="skel-img" alt="" />
            <div v-else class="skel-empty">标准参考图</div>
          </div>
        </div>
      </div>
    </section>

    <!-- 问题诊断页 -->
    <section v-if="reportData.diagnoses?.length" class="report-page diag-page">
      <ReportHeader title="安全诊断" :user-name="reportData.userName" :date="reportData.createTime" />
      <div class="diag-content">
        <div v-for="(d, i) in reportData.diagnoses" :key="i" class="diag-row">
          <span class="diag-joint">{{ d.jointName }}</span>
          <span class="diag-angle">{{ d.currentAngle?.toFixed(1) || '--' }}deg</span>
          <span class="diag-range">安全: {{ d.safeRangeMin }}~{{ d.safeRangeMax }}deg</span>
          <span class="diag-risk" :class="'risk-' + d.riskLevel">{{ riskLabel(d.riskLevel) }}</span>
        </div>
      </div>
    </section>

    <!-- 训练建议页 -->
    <section class="report-page advice-page">
      <ReportHeader title="优化方案" :user-name="reportData.userName" :date="reportData.createTime" />
      <div class="advice-content">
        <div v-if="reportData.suggestions?.length" class="advice-list-rpt">
          <div v-for="(s, i) in reportData.suggestions" :key="i" class="advice-item-rpt">
            <span class="advice-num">{{ i + 1 }}</span>
            <span>{{ s }}</span>
          </div>
        </div>
        <div v-if="reportData.llmSuggestion" class="llm-block">
          <h4>AI 专家建议</h4>
          <p>{{ reportData.llmSuggestion }}</p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import ReportHeader from './ReportHeader.vue'

const props = defineProps({
  reportData: { type: Object, default: () => ({}) }
})

const summaryRadarRef = ref(null)
let radarChart = null

const overallScore = computed(() => props.reportData.overallScore ?? props.reportData.actionScore ?? 0)
const grade = computed(() => {
  const s = overallScore.value
  if (s >= 90) return 'S'
  if (s >= 80) return 'A'
  if (s >= 70) return 'B'
  if (s >= 60) return 'C'
  return 'D'
})
const gradeColor = computed(() => {
  const g = grade.value
  return { S: '#f59e0b', A: '#10b981', B: '#3b82f6', C: '#f97316', D: '#ef4444' }[g]
})

function riskLabel(level) {
  return { high: '高风险', medium: '中风险', low: '安全' }[level] || '未知'
}

function formatDate() {
  return new Date().toLocaleDateString('zh-CN')
}

function renderRadar() {
  if (!radarChart) return
  const scores = props.reportData.radarScores || [70, 70, 70, 70, 70, 70]
  radarChart.setOption({
    backgroundColor: 'transparent',
    radar: {
      indicator: ['肘部', '膝部', '手臂', '重心', '躯干', '对称'].map(n => ({ name: n, max: 100 })),
      shape: 'polygon', radius: '65%',
      axisName: { color: '#666', fontSize: 11 },
      splitLine: { lineStyle: { color: '#ddd' } },
      axisLine: { lineStyle: { color: '#ddd' } }
    },
    series: [{ type: 'radar', data: [{ value: scores, areaStyle: { color: 'rgba(59,130,246,0.2)' }, lineStyle: { color: '#3b82f6' } }] }]
  }, true)
}

watch(() => props.reportData, () => nextTick(renderRadar), { deep: true })
onMounted(() => {
  if (summaryRadarRef.value) { radarChart = echarts.init(summaryRadarRef.value); renderRadar() }
})
onUnmounted(() => { radarChart?.dispose() })

defineExpose({ $el: computed(() => undefined) })
</script>

<style scoped>
.report-layout { background: #fff; color: #333; font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; max-width: 794px; margin: 0 auto; }
.report-page { padding: 40px 50px; min-height: 1000px; page-break-after: always; position: relative; border-bottom: 1px dashed #e5e5e5; }
/* 封面 */
.cover-page { display: flex; align-items: center; justify-content: center; background: linear-gradient(160deg, #1e293b, #0f172a); color: #fff; }
.cover-content { text-align: center; position: relative; z-index: 1; }
.cover-logo { font-size: 16px; font-weight: 800; letter-spacing: 4px; color: #f59e0b; margin-bottom: 20px; }
.cover-title { font-size: 36px; font-weight: 800; margin: 0 0 30px; }
.cover-avatar { margin: 0 auto 20px; width: 160px; height: 160px; border-radius: 50%; overflow: hidden; border: 4px solid rgba(255,255,255,0.2); }
.cover-img { width: 100%; height: 100%; object-fit: cover; }
.cover-meta { display: flex; justify-content: center; gap: 20px; font-size: 14px; color: rgba(255,255,255,0.6); }
/* 评分总览 */
.summary-content { display: flex; gap: 40px; margin-top: 30px; }
.summary-left { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 20px; }
.big-score-card { text-align: center; }
.report-big-score { font-size: 72px; font-weight: 800; color: #1e293b; line-height: 1; }
.report-grade { font-size: 28px; font-weight: 800; display: block; margin-top: 4px; }
.action-info { text-align: center; }
.action-type-label { font-size: 13px; color: #94a3b8; display: block; }
.action-type-val { font-size: 18px; font-weight: 700; color: #1e293b; }
.summary-right { flex: 1; }
.summary-radar { width: 100%; height: 300px; }
/* 骨骼对比 */
.skeleton-compare { display: flex; gap: 30px; margin-top: 30px; }
.skel-side { flex: 1; text-align: center; }
.skel-label { font-size: 14px; font-weight: 600; color: #64748b; margin-bottom: 12px; }
.skel-placeholder { background: #f8fafc; border-radius: 12px; height: 360px; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.skel-img { max-width: 100%; max-height: 100%; object-fit: contain; }
.skel-empty { color: #cbd5e1; font-size: 14px; }
/* 诊断 */
.diag-content { margin-top: 24px; }
.diag-row { display: flex; align-items: center; gap: 16px; padding: 12px 16px; border-bottom: 1px solid #f1f5f9; }
.diag-joint { font-weight: 600; width: 60px; }
.diag-angle { color: #64748b; width: 80px; }
.diag-range { color: #94a3b8; flex: 1; font-size: 13px; }
.diag-risk { font-weight: 600; font-size: 13px; }
.diag-risk.risk-high { color: #ef4444; }
.diag-risk.risk-medium { color: #f59e0b; }
.diag-risk.risk-low { color: #10b981; }
/* 训练建议 */
.advice-content { margin-top: 24px; }
.advice-list-rpt { display: flex; flex-direction: column; gap: 12px; }
.advice-item-rpt { display: flex; gap: 12px; padding: 12px; background: #f8fafc; border-radius: 8px; font-size: 14px; line-height: 1.6; }
.advice-num { width: 24px; height: 24px; border-radius: 50%; background: #3b82f6; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; flex-shrink: 0; }
.llm-block { margin-top: 24px; padding: 20px; background: #f0f4ff; border-radius: 12px; border-left: 4px solid #6366f1; }
.llm-block h4 { margin: 0 0 10px; color: #4f46e5; font-size: 15px; }
.llm-block p { margin: 0; font-size: 14px; line-height: 1.8; color: #475569; }
/* 浅色模式 for PDF */
:global(.report-light-mode) .report-layout { box-shadow: none; }
</style>
