<template>
  <div class="daily-goal-widget" :class="{ 'is-loading': loading }">
    <div class="goal-header">
      <div class="goal-header__left">
        <p class="goal-eyebrow">TODAY'S GOAL</p>
        <p class="goal-date">{{ todayLabel }}</p>
      </div>
      <div class="goal-streak" v-if="goalData.streakDays > 0">
        <span class="streak-fire">&#x1F525;</span>
        <span class="streak-count">{{ goalData.streakDays }}天</span>
      </div>
    </div>

    <div v-if="loading" class="goal-skeleton">
      <div class="skeleton-line skeleton-line--long"></div>
      <div class="skeleton-line skeleton-line--medium"></div>
      <div class="skeleton-line skeleton-line--short"></div>
    </div>

    <template v-else-if="goalData.goals.length > 0">
      <div class="goal-list">
        <div
          v-for="(goal, idx) in goalData.goals"
          :key="idx"
          class="goal-item"
          :class="{ 'goal-item--done': goal.completed }"
        >
          <span class="goal-bullet" :class="goal.completed ? 'goal-bullet--done' : 'goal-bullet--todo'">
            <svg v-if="goal.completed" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span v-else class="goal-bullet__ring"></span>
          </span>
          <span class="goal-text">{{ goal.description }}</span>
          <span class="goal-status" :class="goal.completed ? 'goal-status--done' : 'goal-status--pending'">
            {{ goal.completed ? '已完成' : '进行中' }}
          </span>
        </div>
      </div>

      <div class="goal-or" v-if="goalData.goals.length > 1 && goalData.goalType === 'any'">
        <span>满足任意一项即可</span>
      </div>

      <div class="goal-progress">
        <div class="goal-progress__bar">
          <div class="goal-progress__fill" :style="{ width: `${completionPercent}%` }"></div>
        </div>
        <span class="goal-progress__text">{{ completionPercent }}%</span>
      </div>
    </template>

    <div v-else class="goal-empty">
      <p>今天还没有生成训练目标</p>
    </div>
  </div>
</template>

<script setup name="DailyGoalWidget">
import { computed, onMounted, ref } from 'vue'
import { getDailyGoal, getTrainingSummary } from '@/api/training'
import { getTrainingModeLabel } from '../trainingModeConfig.js'

const loading = ref(true)
const goalData = ref({
  goals: [],
  streakDays: 0,
  goalType: 'any',
})

const todayLabel = computed(() => {
  const date = new Date()
  const weekdays = ['日', '一', '二', '三', '四', '五', '六']
  return `${date.getMonth() + 1}月${date.getDate()}日 周${weekdays[date.getDay()]}`
})

const completionPercent = computed(() => {
  const goals = goalData.value.goals
  if (!goals.length) {
    return 0
  }

  if (goalData.value.goalType === 'any') {
    return goals.some(goal => goal.completed) ? 100 : 0
  }

  const doneCount = goals.filter(goal => goal.completed).length
  return Math.round((doneCount / goals.length) * 100)
})

function parseGoalTarget(goalTarget) {
  if (!goalTarget) {
    return {}
  }
  if (typeof goalTarget === 'object') {
    return goalTarget
  }
  try {
    return JSON.parse(goalTarget)
  } catch {
    return {}
  }
}

function buildGoalView(goal) {
  const completed = Number(goal?.completed) === 1
  const target = parseGoalTarget(goal?.goalTarget)

  if (goal?.goalType === 'mode_score') {
    const mode = target.mode || 'free_practice'
    const score = Number(target.score || target.targetScore || target.value || 100)
    return {
      goalType: 'all',
      goals: [{
        description: `${getTrainingModeLabel(mode)}单次得分达到 ${score} 分`,
        completed,
      }],
    }
  }

  if (goal?.goalType === 'shot_pct') {
    const mode = target.mode || 'shooting_form'
    const accuracy = Number(target.accuracy || target.targetAccuracy || target.value || 80)
    return {
      goalType: 'all',
      goals: [{
        description: `${getTrainingModeLabel(mode)}命中率达到 ${accuracy}%`,
        completed,
      }],
    }
  }

  return {
    goalType: 'any',
    goals: [{
      description: '完成 1 次互动训练',
      completed,
    }],
  }
}

async function loadGoal() {
  loading.value = true
  try {
    const [goalRes, summaryRes] = await Promise.allSettled([
      getDailyGoal(),
      getTrainingSummary(),
    ])

    const goal = goalRes.status === 'fulfilled' ? goalRes.value?.data : null
    const summary = summaryRes.status === 'fulfilled' ? summaryRes.value?.data : null
    const goalView = buildGoalView(goal)

    goalData.value = {
      goals: goalView.goals,
      goalType: goalView.goalType,
      streakDays: Number(summary?.currentStreak || 0),
    }
  } catch {
    goalData.value = {
      goals: [],
      streakDays: 0,
      goalType: 'any',
    }
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadGoal()
})
</script>

<style scoped lang="scss">
.daily-goal-widget {
  position: relative;
  padding: 22px 24px 20px;
  border-radius: 22px;
  border: 1px solid color-mix(in srgb, var(--bs-border, rgba(148, 163, 184, 0.24)) 100%, transparent);
  background:
    radial-gradient(circle at top left, color-mix(in srgb, var(--bs-primary, #2563eb) 12%, transparent), transparent 26%),
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--bs-bg-dark, #ffffff) 96%, #ffffff 4%),
      color-mix(in srgb, var(--bs-bg-dark-hover, #f8fafc) 92%, #ffffff 8%)
    );
  box-shadow:
    0 14px 30px rgba(15, 23, 42, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.55);
  backdrop-filter: blur(12px);
  transition: opacity 0.3s ease;

  &.is-loading {
    opacity: 0.72;
  }
}

.goal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.goal-eyebrow {
  margin: 0 0 4px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.22em;
  color: color-mix(in srgb, var(--bs-primary, #2563eb) 78%, #ffffff 22%);
}

.goal-date {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--bs-text-secondary, #64748b);
}

.goal-streak {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.14), rgba(239, 68, 68, 0.08));
  border: 1px solid rgba(245, 158, 11, 0.22);
}

.streak-fire {
  font-size: 16px;
}

.streak-count {
  font-size: 13px;
  font-weight: 800;
  color: #b45309;
}

.goal-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.goal-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, var(--bs-border, rgba(148, 163, 184, 0.2)) 84%, transparent);
  background: color-mix(in srgb, var(--bs-bg-dark, rgba(255, 255, 255, 0.9)) 90%, transparent);
}

.goal-item--done {
  background: rgba(34, 197, 94, 0.08);
  border-color: rgba(34, 197, 94, 0.2);
}

.goal-bullet {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  flex-shrink: 0;
}

.goal-bullet--done {
  border-radius: 999px;
  background: linear-gradient(135deg, #22c55e, #16a34a);
  color: #ffffff;

  svg {
    width: 14px;
    height: 14px;
  }
}

.goal-bullet__ring {
  width: 12px;
  height: 12px;
  border-radius: 999px;
  border: 2px solid color-mix(in srgb, var(--bs-primary, #2563eb) 70%, #ffffff 30%);
}

.goal-text {
  flex: 1;
  font-size: 13px;
  line-height: 1.5;
  color: var(--bs-text-primary, #0f172a);
}

.goal-status {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 700;
}

.goal-status--done {
  color: #16a34a;
}

.goal-status--pending {
  color: var(--bs-text-tertiary, #94a3b8);
}

.goal-or {
  margin-top: 10px;
  font-size: 12px;
  color: var(--bs-text-tertiary, #94a3b8);
}

.goal-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
}

.goal-progress__bar {
  flex: 1;
  height: 8px;
  border-radius: 999px;
  overflow: hidden;
  background: color-mix(in srgb, var(--bs-border, rgba(148, 163, 184, 0.2)) 90%, transparent);
}

.goal-progress__fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--bs-primary, #2563eb), #38bdf8);
  transition: width 0.4s ease;
}

.goal-progress__text {
  min-width: 42px;
  text-align: right;
  font-size: 12px;
  font-weight: 800;
  color: var(--bs-text-secondary, #475569);
}

.goal-empty {
  padding: 10px 0 4px;
  font-size: 13px;
  color: var(--bs-text-tertiary, #94a3b8);
}

.goal-skeleton {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.skeleton-line {
  height: 12px;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(148, 163, 184, 0.12), rgba(148, 163, 184, 0.28), rgba(148, 163, 184, 0.12));
  background-size: 200% 100%;
  animation: skeleton-move 1.2s ease-in-out infinite;
}

.skeleton-line--long {
  width: 100%;
}

.skeleton-line--medium {
  width: 76%;
}

.skeleton-line--short {
  width: 58%;
}

@keyframes skeleton-move {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}
</style>
