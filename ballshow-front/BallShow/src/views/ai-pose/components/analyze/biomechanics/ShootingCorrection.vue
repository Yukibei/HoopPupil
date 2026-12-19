<template>
  <div class="shooting-correction">
    <h4 class="panel-title">
      <el-icon><Aim /></el-icon>
      投篮姿态纠正
    </h4>

    <div class="grade-bar">
      <div class="grade-badge" :class="gradeClass">{{ grade }}</div>
      <div class="grade-info">
        <div class="grade-score">姿态评分 <strong>{{ formScore }}</strong>/100</div>
        <div class="grade-summary">{{ displaySummary }}</div>
      </div>
    </div>

    <div class="correction-list">
      <div
        v-for="item in normalizedItems"
        :key="item.ruleId"
        class="correction-card"
        :class="`severity-${item.severity}`"
      >
        <div class="card-left">
          <span class="severity-dot"></span>
        </div>

        <div class="card-body">
          <div class="card-header">
            <span class="card-title">{{ item.title }}</span>
            <el-tag :type="item.severityTagType" size="small" effect="dark" round>
              {{ item.joint }}
            </el-tag>
            <el-tag
              v-if="item.categoryLabel"
              size="small"
              effect="plain"
              round
              class="category-tag"
            >
              {{ item.categoryLabel }}
            </el-tag>
          </div>

          <div class="card-value">
            当前值 <strong>{{ item.currentValue }}</strong> · 理想范围 {{ item.idealRange }}
          </div>
          <div class="card-correction">{{ item.correction }}</div>

          <div v-if="item.drill && item.severity !== 'good'" class="card-drill">
            <el-icon><Basketball /></el-icon>
            <span>训练建议：{{ item.drill }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Aim, Basketball } from '@element-plus/icons-vue'

const props = defineProps({
  shootingCorrection: { type: Object, default: () => null }
})

const grade = computed(() => String(props.shootingCorrection?.overall_grade || '-').toUpperCase())
const formScore = computed(() => Math.round(Number(props.shootingCorrection?.form_score || 0)))

const displaySummary = computed(
  () => props.shootingCorrection?.summary || '根据关键姿态数据给出纠正建议，优先处理影响出手稳定性的环节。'
)

const normalizedItems = computed(() =>
  (props.shootingCorrection?.items || []).map((item, index) => {
    const severity = normalizeSeverity(item?.severity)
    return {
      ruleId: item?.rule_id || `correction-${index}`,
      severity,
      severityTagType: severityTagType(severity),
      joint: item?.joint || '关节',
      categoryLabel: categoryLabel(item?.category),
      title: item?.title || '动作链路需要进一步稳定',
      currentValue: item?.current_value || '-',
      idealRange: item?.ideal_range || '-',
      correction: item?.correction || '建议先从稳定重心与出手路径开始调整。',
      drill: item?.drill || ''
    }
  })
)

const gradeClass = computed(() => {
  const value = grade.value
  return {
    S: 'grade-s',
    A: 'grade-a',
    B: 'grade-b',
    C: 'grade-c',
    D: 'grade-d'
  }[value] || 'grade-b'
})

function normalizeSeverity(severity) {
  const text = String(severity || '').trim().toLowerCase()
  if (text.includes('good') || text.includes('优')) return 'good'
  if (text.includes('info') || text.includes('轻')) return 'info'
  if (text.includes('warning') || text.includes('中')) return 'warning'
  if (text.includes('critical') || text.includes('高') || text.includes('严')) return 'critical'
  return 'info'
}

function severityTagType(severity) {
  return {
    good: 'success',
    info: 'info',
    warning: 'warning',
    critical: 'danger'
  }[severity] || 'info'
}

function categoryLabel(category) {
  return {
    form: '姿态',
    power: '力量',
    balance: '平衡',
    safety: '安全'
  }[category] || ''
}
</script>

<style scoped lang="scss">
.shooting-correction {
  --sc-surface: rgba(255, 255, 255, 0.95);
  --sc-card: rgba(248, 250, 252, 0.72);
  --sc-bar: rgba(241, 245, 249, 0.88);
  --sc-border: rgba(191, 219, 254, 0.4);
  --sc-card-border: rgba(148, 163, 184, 0.2);
  --sc-title: #1e293b;
  --sc-text: #334155;
  --sc-muted: #64748b;
  --sc-soft: #94a3b8;
  --sc-drill-bg: rgba(59, 130, 246, 0.06);
  --sc-drill-border: rgba(59, 130, 246, 0.15);
  --sc-drill-text: #2563eb;
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: 20px;
  border-radius: 12px;
  background: var(--sc-surface);
  backdrop-filter: blur(8px);
  border: 1px solid var(--sc-border);
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 16px;
  font-size: 16px;
  font-weight: 600;
  color: var(--sc-title);
}

.grade-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
  padding: 14px 18px;
  border-radius: 14px;
  background: var(--sc-bar);
  border: 1px solid var(--sc-card-border);
}

.grade-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 14px;
  flex-shrink: 0;
  font-size: 22px;
  font-weight: 800;
  color: #fff;
}

.grade-badge.grade-s { background: linear-gradient(135deg, #22c55e, #16a34a); }
.grade-badge.grade-a { background: linear-gradient(135deg, #3b82f6, #2563eb); }
.grade-badge.grade-b { background: linear-gradient(135deg, #f59e0b, #d97706); }
.grade-badge.grade-c { background: linear-gradient(135deg, #f97316, #ea580c); }
.grade-badge.grade-d { background: linear-gradient(135deg, #ef4444, #dc2626); }

.grade-score {
  font-size: 14px;
  color: var(--sc-text);
}

.grade-score strong {
  font-size: 18px;
  color: var(--sc-title);
}

.grade-summary {
  margin-top: 3px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--sc-muted);
}

.correction-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-right: 4px;
}

.correction-card {
  display: flex;
  gap: 12px;
  padding: 13px 14px;
  border-radius: 14px;
  border: 1px solid var(--sc-card-border);
  background: var(--sc-card);
  transition: transform 0.15s ease, box-shadow 0.2s ease;
}

.correction-card:hover {
  transform: translateX(3px);
  box-shadow: 0 10px 22px rgba(148, 163, 184, 0.12);
}

.correction-card.severity-good .severity-dot {
  background: #22c55e;
  box-shadow: 0 0 8px rgba(34, 197, 94, 0.4);
}

.correction-card.severity-info .severity-dot {
  background: #3b82f6;
  box-shadow: 0 0 8px rgba(59, 130, 246, 0.4);
}

.correction-card.severity-warning .severity-dot {
  background: #f59e0b;
  box-shadow: 0 0 8px rgba(245, 158, 11, 0.4);
}

.correction-card.severity-critical .severity-dot {
  background: #ef4444;
  box-shadow: 0 0 8px rgba(239, 68, 68, 0.4);
}

.card-left {
  padding-top: 5px;
}

.severity-dot {
  display: block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.card-body {
  flex: 1;
  min-width: 0;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.card-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--sc-text);
}

.card-value {
  margin-bottom: 5px;
  font-size: 12px;
  line-height: 1.45;
  color: var(--sc-soft);
}

.card-value strong {
  color: var(--sc-title);
}

.card-correction {
  font-size: 13px;
  line-height: 1.6;
  color: var(--sc-text);
}

.card-drill {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 9px;
  padding: 8px 10px;
  border-radius: 10px;
  background: var(--sc-drill-bg);
  border: 1px solid var(--sc-drill-border);
  font-size: 12px;
  line-height: 1.5;
  color: var(--sc-drill-text);
}

.card-drill .el-icon {
  margin-top: 1px;
  flex-shrink: 0;
}

:global(html.dark) .shooting-correction,
:global(html.theme-dark) .shooting-correction,
:global(body.dark) .shooting-correction,
:global(body.theme-dark) .shooting-correction,
:global(.dark) .shooting-correction,
:global(.theme-dark) .shooting-correction {
  --sc-surface: linear-gradient(160deg, rgba(8, 9, 11, 0.96), rgba(18, 18, 22, 0.92));
  --sc-card: rgba(17, 17, 21, 0.88);
  --sc-bar: rgba(17, 17, 21, 0.9);
  --sc-border: rgba(248, 113, 113, 0.14);
  --sc-card-border: rgba(248, 113, 113, 0.12);
  --sc-title: #ffffff;
  --sc-text: #ffffff;
  --sc-muted: rgba(255, 255, 255, 0.86);
  --sc-soft: rgba(255, 255, 255, 0.72);
  --sc-drill-bg: rgba(239, 68, 68, 0.08);
  --sc-drill-border: rgba(248, 113, 113, 0.2);
  --sc-drill-text: #fca5a5;
}

:global(html.dark) .shooting-correction .grade-badge.grade-a,
:global(html.theme-dark) .shooting-correction .grade-badge.grade-a,
:global(body.dark) .shooting-correction .grade-badge.grade-a,
:global(body.theme-dark) .shooting-correction .grade-badge.grade-a,
:global(.dark) .shooting-correction .grade-badge.grade-a,
:global(.theme-dark) .shooting-correction .grade-badge.grade-a {
  background: linear-gradient(135deg, #ef4444, #991b1b);
}

:global(html.dark) .shooting-correction .correction-card.severity-info .severity-dot,
:global(html.theme-dark) .shooting-correction .correction-card.severity-info .severity-dot,
:global(body.dark) .shooting-correction .correction-card.severity-info .severity-dot,
:global(body.theme-dark) .shooting-correction .correction-card.severity-info .severity-dot,
:global(.dark) .shooting-correction .correction-card.severity-info .severity-dot,
:global(.theme-dark) .shooting-correction .correction-card.severity-info .severity-dot {
  background: #f87171;
  box-shadow: 0 0 8px rgba(248, 113, 113, 0.4);
}
</style>
