<template>
  <div class="stage-timeline">
    <h4 class="timeline-title">
      <el-icon><Timer /></el-icon>
      分阶段评估
    </h4>

    <div class="timeline-scroll">
      <el-timeline>
        <el-timeline-item
          v-for="stage in stages"
          :key="stage.stageIndex"
          :type="stageType(stage)"
          :hollow="stage.stageIndex !== currentStage"
          :timestamp="'阶段 ' + stage.stageIndex"
          placement="top"
        >
          <div class="stage-card" :class="{ active: stage.stageIndex === currentStage }">
            <div class="stage-header">
              <span class="stage-name">{{ stage.stageName }}</span>
              <span class="stage-score" :style="{ color: scoreColor(stage.userScore) }">
                {{ stage.userScore.toFixed(1) }}
              </span>
            </div>

            <!-- 得分对比条 -->
            <div class="score-compare">
              <div class="score-row">
                <span class="score-label">你的表现</span>
                <el-progress
                  :percentage="Math.min(100, Math.round(stage.userScore))"
                  :stroke-width="10"
                  :color="scoreColor(stage.userScore)"
                  :show-text="false"
                />
                <span class="score-val">{{ stage.userScore.toFixed(0) }}</span>
              </div>
              <div class="score-row">
                <span class="score-label">标准动作</span>
                <el-progress
                  :percentage="Math.min(100, Math.round(stage.standardScore))"
                  :stroke-width="10"
                  :color="stageBaselineColor"
                  :show-text="false"
                />
                <span class="score-val">{{ stage.standardScore.toFixed(0) }}</span>
              </div>
            </div>

            <!-- 偏差描述 -->
            <div class="deviation-info">
              <el-icon :style="{ color: deviationColor(stage.userScore) }">
                <component :is="deviationIcon(stage.userScore)" />
              </el-icon>
              <span class="deviation-text">
                {{ stage.deviation || '无偏差数据' }}
              </span>
            </div>

            <!-- 建议 -->
            <div v-if="stage.suggestion" class="stage-suggestion">
              {{ stage.suggestion }}
            </div>
          </div>
        </el-timeline-item>
      </el-timeline>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Timer, CircleCheck, Warning, CircleClose } from '@element-plus/icons-vue'
import useSettingsStore from '@/store/modules/settings'

const props = defineProps({
  stages: { type: Array, default: () => [] },
  currentStage: { type: Number, default: 0 }
})

const settingsStore = useSettingsStore()
const stageBaselineColor = computed(() => (settingsStore.isDark ? '#f87171' : '#60a5fa'))

function scoreColor(score) {
  if (score >= 80) return '#10b981'
  if (score >= 60) return '#f59e0b'
  return '#ef4444'
}

function stageType(stage) {
  if (stage.userScore >= 80) return 'success'
  if (stage.userScore >= 60) return 'warning'
  return 'danger'
}

function deviationColor(score) {
  if (score >= 85) return '#10b981'
  if (score >= 60) return '#f59e0b'
  return '#ef4444'
}

function deviationIcon(score) {
  if (score >= 85) return CircleCheck
  if (score >= 60) return Warning
  return CircleClose
}
</script>

<style scoped>
.stage-timeline {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  background:
    radial-gradient(circle, rgba(148, 163, 184, 0.22) 1.1px, transparent 1.2px),
    linear-gradient(165deg, rgba(255, 255, 255, 0.98), rgba(241, 245, 249, 0.95));
  background-size: 22px 22px, 100% 100%;
  border: 1px solid rgba(191, 219, 254, 0.85);
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 8px 20px rgba(148, 163, 184, 0.22);
}

.timeline-title { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 700; color: #0f172a; margin: 0 0 20px; }
.timeline-title .el-icon { color: #60a5fa; }

.timeline-scroll {
  flex: 1;
  min-height: 0;
  max-height: none;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 6px;
}

.timeline-scroll::-webkit-scrollbar {
  width: 6px;
}

.timeline-scroll::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.7);
  border-radius: 999px;
}

.timeline-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.stage-card {
  padding: 14px;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.95));
  border-radius: 12px;
  border: 1px solid rgba(191, 219, 254, 0.78);
  transition: all 0.3s;
}

.stage-card.active {
  border-color: rgba(125, 211, 252, 0.5);
  background: linear-gradient(160deg, rgba(239, 246, 255, 0.95), rgba(224, 242, 254, 0.9));
  box-shadow: 0 8px 16px rgba(14, 165, 233, 0.16);
}

.stage-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.stage-name { font-size: 14px; font-weight: 700; color: #0f172a; }
.stage-score { font-size: 22px; font-weight: 800; }

.score-compare { display: flex; flex-direction: column; gap: 6px; margin-bottom: 10px; }
.score-row { display: flex; align-items: center; gap: 8px; }
.score-label { font-size: 12px; color: #64748b; width: 60px; flex-shrink: 0; }
.score-val { font-size: 12px; font-weight: 700; color: #334155; width: 28px; text-align: right; flex-shrink: 0; }

.deviation-info { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; }
.deviation-text { font-size: 12px; color: #475569; }

.stage-suggestion {
  font-size: 12px;
  color: #475569;
  line-height: 1.6;
  padding: 8px 10px;
  background: rgba(241, 245, 249, 0.9);
  border-radius: 8px;
  border-left: 2px solid rgba(125, 211, 252, 0.62);
}

:deep(.el-timeline-item__tail) { border-left-color: rgba(255,255,255,0.1); }
:deep(.el-timeline-item__timestamp) { color: #64748b !important; }

:global(html.dark) .stage-timeline,
:global(html.theme-dark) .stage-timeline,
:global(body.dark) .stage-timeline,
:global(body.theme-dark) .stage-timeline,
:global(.dark) .stage-timeline,
:global(.theme-dark) .stage-timeline {
  background:
    radial-gradient(circle, rgba(248, 113, 113, 0.16) 1.1px, transparent 1.2px),
    linear-gradient(160deg, rgba(22, 27, 34, 0.96), rgba(33, 38, 45, 0.9));
  border-color: var(--bs-border, #30363d);
  box-shadow: 0 8px 20px rgba(2, 6, 23, 0.34);
}

:global(html.dark) .timeline-title,
:global(html.dark) .stage-name,
:global(html.dark) .score-val,
:global(html.theme-dark) .timeline-title,
:global(html.theme-dark) .stage-name,
:global(html.theme-dark) .score-val,
:global(body.dark) .timeline-title,
:global(body.dark) .stage-name,
:global(body.dark) .score-val,
:global(body.theme-dark) .timeline-title,
:global(body.theme-dark) .stage-name,
:global(body.theme-dark) .score-val,
:global(.dark) .timeline-title,
:global(.dark) .stage-name,
:global(.dark) .score-val,
:global(.theme-dark) .timeline-title,
:global(.theme-dark) .stage-name,
:global(.theme-dark) .score-val {
  color: var(--bs-text-primary, #e6edf3);
}

:global(html.dark) .score-label,
:global(html.dark) .deviation-text,
:global(html.dark) :deep(.el-timeline-item__timestamp),
:global(html.theme-dark) .score-label,
:global(html.theme-dark) .deviation-text,
:global(html.theme-dark) :deep(.el-timeline-item__timestamp),
:global(body.dark) .score-label,
:global(body.dark) .deviation-text,
:global(body.dark) :deep(.el-timeline-item__timestamp),
:global(body.theme-dark) .score-label,
:global(body.theme-dark) .deviation-text,
:global(body.theme-dark) :deep(.el-timeline-item__timestamp),
:global(.dark) .score-label,
:global(.dark) .deviation-text,
:global(.dark) :deep(.el-timeline-item__timestamp),
:global(.theme-dark) .score-label,
:global(.theme-dark) .deviation-text,
:global(.theme-dark) :deep(.el-timeline-item__timestamp) {
  color: var(--bs-text-secondary, #8b949e) !important;
}

:global(html.dark) .stage-card,
:global(html.theme-dark) .stage-card,
:global(body.dark) .stage-card,
:global(body.theme-dark) .stage-card,
:global(.dark) .stage-card,
:global(.theme-dark) .stage-card {
  background: linear-gradient(160deg, rgba(22, 27, 34, 0.9), rgba(33, 38, 45, 0.82));
  border-color: var(--bs-border, #30363d);
}

:global(html.dark) .stage-card.active,
:global(html.theme-dark) .stage-card.active,
:global(body.dark) .stage-card.active,
:global(body.theme-dark) .stage-card.active,
:global(.dark) .stage-card.active,
:global(.theme-dark) .stage-card.active {
  border-color: rgba(248, 113, 113, 0.56);
  background: linear-gradient(160deg, rgba(127, 29, 29, 0.26), rgba(69, 10, 10, 0.2));
  box-shadow: 0 8px 16px rgba(239, 68, 68, 0.18);
}

:global(html.dark) .stage-suggestion,
:global(html.theme-dark) .stage-suggestion,
:global(body.dark) .stage-suggestion,
:global(body.theme-dark) .stage-suggestion,
:global(.dark) .stage-suggestion,
:global(.theme-dark) .stage-suggestion {
  color: var(--bs-text-secondary, #8b949e);
  background: rgba(15, 23, 42, 0.52);
  border-left-color: rgba(248, 113, 113, 0.62);
}

:global(html.dark) .timeline-scroll::-webkit-scrollbar-thumb,
:global(html.theme-dark) .timeline-scroll::-webkit-scrollbar-thumb,
:global(body.dark) .timeline-scroll::-webkit-scrollbar-thumb,
:global(body.theme-dark) .timeline-scroll::-webkit-scrollbar-thumb,
:global(.dark) .timeline-scroll::-webkit-scrollbar-thumb,
:global(.theme-dark) .timeline-scroll::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.75);
}
</style>
