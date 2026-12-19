<template>
  <div class="safety-panel">
    <h4 class="panel-title">
      <el-icon><Warning /></el-icon>
      关节安全评估
    </h4>

    <!-- 人体轮廓 + 关节标记 -->
    <div class="body-map">
      <svg viewBox="0 0 200 400" class="body-svg">
        <!-- 更具体的人体骨架示意 -->
        <ellipse cx="100" cy="40" rx="20" ry="24" class="body-outline" />
        <line x1="100" y1="64" x2="100" y2="210" class="body-outline-line" />
        <line x1="68" y1="95" x2="132" y2="95" class="body-outline-line" />
        <line x1="68" y1="95" x2="54" y2="145" class="body-outline-line" />
        <line x1="54" y1="145" x2="48" y2="195" class="body-outline-line" />
        <line x1="132" y1="95" x2="146" y2="145" class="body-outline-line" />
        <line x1="146" y1="145" x2="152" y2="195" class="body-outline-line" />
        <line x1="82" y1="210" x2="118" y2="210" class="body-outline-line" />
        <line x1="82" y1="210" x2="74" y2="300" class="body-outline-line" />
        <line x1="74" y1="300" x2="68" y2="380" class="body-outline-line" />
        <line x1="118" y1="210" x2="126" y2="300" class="body-outline-line" />
        <line x1="126" y1="300" x2="132" y2="380" class="body-outline-line" />
      </svg>

      <!-- 关节标记点 -->
      <div
        v-for="(d, i) in diagnoses"
        :key="i"
        class="joint-marker"
        :style="jointMarkerStyle(d.jointName, i)"
        @mouseenter="activeJoint = i"
        @mouseleave="activeJoint = -1"
      >
        <span class="joint-dot" :style="{ background: riskColor(d.riskLevel) }"></span>

        <!-- 悬停提示 -->
        <el-popover :visible="activeJoint === i" placement="right" :width="260" trigger="manual">
          <template #reference><span class="joint-anchor"></span></template>
          <div class="tooltip-content">
            <div class="tt-name">{{ d.jointName }}</div>
            <div class="tt-row">
              <span>当前角度:</span>
              <span class="tt-val">{{ d.currentAngle.toFixed(1) }}deg</span>
            </div>
            <div class="tt-row">
              <span>安全范围:</span>
              <span class="tt-val">{{ d.safeRangeMin }}deg ~ {{ d.safeRangeMax }}deg</span>
            </div>
            <div v-if="d.injuryType" class="tt-row">
              <span>风险类型:</span>
              <el-tag :type="riskTagType(d.riskLevel)" size="small">{{ d.injuryType }}</el-tag>
            </div>
            <div v-if="d.suggestion" class="tt-suggestion">{{ d.suggestion }}</div>
          </div>
        </el-popover>
      </div>
    </div>

    <!-- 统计条 -->
    <div class="stats-bar">
      <div class="stat-item stat-high">
        <span class="stat-dot" style="background:#ef4444"></span>
        高风险 <strong>{{ highCount }}</strong> 个
      </div>
      <div class="stat-item stat-medium">
        <span class="stat-dot" style="background:#f59e0b"></span>
        中风险 <strong>{{ mediumCount }}</strong> 个
      </div>
      <div class="stat-item stat-low">
        <span class="stat-dot" style="background:#10b981"></span>
        低风险 <strong>{{ lowCount }}</strong> 个
      </div>
    </div>

    <!-- 诊断列表 -->
    <div class="diag-list">
      <div v-for="(d, i) in diagnoses" :key="i" class="diag-item" :class="'risk-' + d.riskLevel">
        <span class="diag-joint">{{ d.jointName }}</span>
        <span class="diag-angle">{{ d.currentAngle.toFixed(1) }}deg</span>
        <el-tag :type="riskTagType(d.riskLevel)" size="small">{{ riskLabel(d.riskLevel) }}</el-tag>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { Warning } from '@element-plus/icons-vue'

const props = defineProps({
  diagnoses: { type: Array, default: () => [] }
})

const activeJoint = ref(-1)

/** 关节在人体图上的大致位置映射 */
const JOINT_POS = {
  '左肩': { left: '34%', top: '24%' }, '右肩': { left: '66%', top: '24%' },
  '左肘': { left: '27%', top: '36%' }, '右肘': { left: '73%', top: '36%' },
  '左腕': { left: '27%', top: '46%' }, '右腕': { left: '73%', top: '46%' },
  '左髋': { left: '41%', top: '53%' }, '右髋': { left: '59%', top: '53%' },
  '左膝': { left: '37%', top: '75%' }, '右膝': { left: '63%', top: '75%' },
  '左踝': { left: '34%', top: '95%' }, '右踝': { left: '66%', top: '95%' },
  '颈部': { left: '50%', top: '18%' }, '腰部': { left: '50%', top: '52%' }
}

function jointPosition(name) {
  const key = resolveJointKey(name)
  return JOINT_POS[key] || { left: '47%', top: '50%' }
}

function normalizeName(name) {
  return String(name || '').replace(/\s+/g, '').toLowerCase()
}

function resolveJointKey(name) {
  const n = normalizeName(name)

  // 中线关节
  if (n.includes('neck') || n.includes('颈')) return '颈部'
  if (n.includes('waist') || n.includes('spine') || n.includes('torso') || n.includes('腰')) return '腰部'

  const isLeft = /(左|left|l_)/.test(n)
  const isRight = /(右|right|r_)/.test(n)

  const matchByPart = (parts, leftKey, rightKey, defaultKey = rightKey) => {
    if (parts.some(p => n.includes(p))) {
      if (isLeft) return leftKey
      if (isRight) return rightKey
      return defaultKey
    }
    return ''
  }

  return (
    matchByPart(['肩', 'shoulder'], '左肩', '右肩') ||
    matchByPart(['肘', 'elbow'], '左肘', '右肘') ||
    matchByPart(['腕', '手腕', 'wrist'], '左腕', '右腕') ||
    matchByPart(['髋', '胯', 'hip'], '左髋', '右髋') ||
    matchByPart(['膝', 'knee'], '左膝', '右膝') ||
    matchByPart(['踝', 'ankle'], '左踝', '右踝') ||
    String(name || '')
  )
}

function jointMarkerStyle(name, idx) {
  const key = resolveJointKey(name)
  const base = jointPosition(key)

  // 同一关节重复出现时轻微错位，避免视觉上“丢点”
  const duplicateIndex = props.diagnoses
    .slice(0, idx)
    .filter(item => resolveJointKey(item?.jointName) === key).length

  const offset = duplicateIndex * 10
  const dx = duplicateIndex % 2 === 0 ? offset : -offset
  const dy = duplicateIndex * 6

  return {
    left: `calc(${base.left} + ${dx}px)`,
    top: `calc(${base.top} + ${dy}px)`
  }
}

function riskColor(level) {
  if (level === 'high') return '#ef4444'
  if (level === 'medium') return '#f59e0b'
  return '#10b981'
}

function riskLabel(level) {
  if (level === 'high') return '高风险'
  if (level === 'medium') return '中风险'
  return '安全'
}

function riskTagType(level) {
  if (level === 'high') return 'danger'
  if (level === 'medium') return 'warning'
  return 'success'
}

const highCount = computed(() => props.diagnoses.filter(d => d.riskLevel === 'high').length)
const mediumCount = computed(() => props.diagnoses.filter(d => d.riskLevel === 'medium').length)
const lowCount = computed(() => props.diagnoses.filter(d => d.riskLevel === 'low').length)
</script>

<style scoped>
/* 默认：白天模式 - 蓝白浅色系 */
.safety-panel {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.97), rgba(241, 245, 249, 0.95));
  border: 1px solid rgba(191, 219, 254, 0.82);
  border-radius: 16px;
  padding: 20px;
  color: #0f172a;
  box-shadow: 0 4px 16px rgba(14, 165, 233, 0.12);
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 16px;
}

.panel-title .el-icon { color: #ef4444; }

/* 人体地图 */
.body-map { position: relative; width: 200px; height: 300px; margin: 0 auto 16px; }
.body-svg { width: 100%; height: 100%; }
.body-outline { fill: none; stroke: #cbd5e1; stroke-width: 2; }
.body-outline-line { stroke: #cbd5e1; stroke-width: 2; stroke-linecap: round; }
.joint-marker { position: absolute; transform: translate(-50%, -50%); z-index: 2; cursor: pointer; }
.joint-dot { display: block; width: 14px; height: 14px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.3); animation: pulse 2s infinite; }
.joint-anchor { position: absolute; inset: 0; }
@keyframes pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); } 50% { box-shadow: 0 0 0 6px rgba(239, 68, 68, 0); } }
/* tooltip */
.tooltip-content { font-size: 13px; }
.tt-name { font-weight: 700; margin-bottom: 8px; color: #0f172a; }
.tt-row { display: flex; justify-content: space-between; margin-bottom: 4px; }
.tt-val { font-weight: 600; }
.tt-suggestion { margin-top: 8px; padding-top: 8px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; line-height: 1.5; }
/* 统计条 */
.stats-bar { display: flex; justify-content: center; gap: 20px; margin-bottom: 14px; }
.stat-item { display: flex; align-items: center; gap: 6px; font-size: 13px; color: #64748b; }
.stat-dot { width: 8px; height: 8px; border-radius: 50%; }
.stat-item strong { color: #0f172a; }
/* 诊断列表 */
.diag-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-right: 4px;
}
.diag-item { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 8px; background: rgba(14, 165, 233, 0.05); }
.diag-item.risk-high { border-left: 3px solid #ef4444; }
.diag-item.risk-medium { border-left: 3px solid #f59e0b; }
.diag-item.risk-low { border-left: 3px solid #10b981; }
.diag-joint { font-size: 13px; color: #0f172a; font-weight: 600; width: 48px; }
.diag-angle { font-size: 12px; color: #64748b; flex: 1; }

/* ===== 黑天模式 - 黑红深色系 ===== */
:global(html.dark) .safety-panel,
:global(html.theme-dark) .safety-panel,
:global(body.dark) .safety-panel,
:global(body.theme-dark) .safety-panel,
:global(.dark) .safety-panel,
:global(.theme-dark) .safety-panel {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(248, 113, 113, 0.35);
  box-shadow: 0 4px 16px rgba(248, 113, 113, 0.15);
}

:global(html.dark) .panel-title,
:global(html.theme-dark) .panel-title,
:global(body.dark) .panel-title,
:global(body.theme-dark) .panel-title,
:global(.dark) .panel-title,
:global(.theme-dark) .panel-title {
  color: #fff;
}

:global(html.dark) .body-outline,
:global(html.theme-dark) .body-outline,
:global(body.dark) .body-outline,
:global(body.theme-dark) .body-outline,
:global(.dark) .body-outline,
:global(.theme-dark) .body-outline {
  stroke: rgba(255, 255, 255, 0.15);
}

:global(html.dark) .body-outline-line,
:global(html.theme-dark) .body-outline-line,
:global(body.dark) .body-outline-line,
:global(body.theme-dark) .body-outline-line,
:global(.dark) .body-outline-line,
:global(.theme-dark) .body-outline-line {
  stroke: rgba(255, 255, 255, 0.12);
}

:global(html.dark) .tt-name,
:global(html.theme-dark) .tt-name,
:global(body.dark) .tt-name,
:global(body.theme-dark) .tt-name,
:global(.dark) .tt-name,
:global(.theme-dark) .tt-name {
  color: #e2e8f0;
}

:global(html.dark) .tt-suggestion,
:global(html.theme-dark) .tt-suggestion,
:global(body.dark) .tt-suggestion,
:global(body.theme-dark) .tt-suggestion,
:global(.dark) .tt-suggestion,
:global(.theme-dark) .tt-suggestion {
  border-top-color: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.55);
}

:global(html.dark) .stat-item,
:global(html.theme-dark) .stat-item,
:global(body.dark) .stat-item,
:global(body.theme-dark) .stat-item,
:global(.dark) .stat-item,
:global(.theme-dark) .stat-item {
  color: rgba(255, 255, 255, 0.7);
}

:global(html.dark) .stat-item strong,
:global(html.theme-dark) .stat-item strong,
:global(body.dark) .stat-item strong,
:global(body.theme-dark) .stat-item strong,
:global(.dark) .stat-item strong,
:global(.theme-dark) .stat-item strong {
  color: #fff;
}

:global(html.dark) .diag-item,
:global(html.theme-dark) .diag-item,
:global(body.dark) .diag-item,
:global(body.theme-dark) .diag-item,
:global(.dark) .diag-item,
:global(.theme-dark) .diag-item {
  background: rgba(255, 255, 255, 0.03);
}

:global(html.dark) .diag-joint,
:global(html.theme-dark) .diag-joint,
:global(body.dark) .diag-joint,
:global(body.theme-dark) .diag-joint,
:global(.dark) .diag-joint,
:global(.theme-dark) .diag-joint {
  color: rgba(255, 255, 255, 0.8);
}

:global(html.dark) .diag-angle,
:global(html.theme-dark) .diag-angle,
:global(body.dark) .diag-angle,
:global(body.theme-dark) .diag-angle,
:global(.dark) .diag-angle,
:global(.theme-dark) .diag-angle {
  color: rgba(255, 255, 255, 0.5);
}
</style>
