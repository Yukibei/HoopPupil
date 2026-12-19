<template>
  <div class="training-quick-entry" :class="{ 'is-dark': isDark }">
    <div class="tqe-head">
      <span class="tqe-eyebrow">TRAINING HUB</span>
    </div>

    <div class="tqe-grid">
      <div class="tqe-action" @click="$router.push({ name: 'PoseTraining' })">
        <span class="tqe-action__icon">🏀</span>
        <span class="tqe-action__label">开始训练</span>
        <span class="tqe-action__arrow">→</span>
      </div>
      <div class="tqe-action" @click="$router.push({ name: 'TrainingPlans' })">
        <span class="tqe-action__icon">📋</span>
        <span class="tqe-action__label">训练计划</span>
        <span class="tqe-action__meta" v-if="activePlanText">{{ activePlanText }}</span>
      </div>
      <div class="tqe-action" @click="$router.push({ name: 'TrainingBattle' })">
        <span class="tqe-action__icon">⚔️</span>
        <span class="tqe-action__label">训练对战</span>
        <span class="tqe-action__meta tqe-action__meta--alert" v-if="pendingChallenges > 0">{{ pendingChallenges }}场待战</span>
      </div>
    </div>

    <div class="tqe-footer">
      <span class="tqe-streak" v-if="streak > 0">🔥 连续训练 {{ streak }} 天</span>
      <span class="tqe-goal" :class="{ 'tqe-goal--done': goalDone }">
        今日目标: {{ goalDone ? '✅ 已完成' : '⬜ 未完成' }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import useSettingsStore from '@/store/modules/settings'
import { getTrainingSummary, getDailyGoal } from '@/api/training'

const settingsStore = useSettingsStore()
const isDark = computed(() => settingsStore.sideTheme === 'theme-dark' || settingsStore.isDark)

const streak = ref(0)
const goalDone = ref(false)
const activePlanText = ref('')
const pendingChallenges = ref(0)

onMounted(async () => {
  // 静默加载，失败不影响展示
  try {
    const res = await getTrainingSummary()
    if (res.code === 200 && res.data) {
      streak.value = res.data.currentStreak || 0
    }
  } catch { /* mock fallback */ streak.value = 0 }

  try {
    const res = await getDailyGoal()
    if (res.code === 200 && res.data) {
      goalDone.value = Boolean(res.data.completed)
    }
  } catch { /* noop */ }
})
</script>

<style scoped lang="scss">
.training-quick-entry {
  padding: 20px 24px;
  border-radius: 22px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  background: linear-gradient(155deg, rgba(255, 255, 255, 0.96), rgba(241, 245, 249, 0.92));
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
}

.tqe-head { margin-bottom: 14px; }
.tqe-eyebrow {
  font-size: 11px; font-weight: 800; letter-spacing: 0.2em; color: #94a3b8;
}

.tqe-grid {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 14px;
}

.tqe-action {
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  padding: 14px 8px; border-radius: 16px; cursor: pointer;
  border: 1px solid rgba(148, 163, 184, 0.12);
  background: rgba(255, 255, 255, 0.7);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.tqe-action:hover { transform: translateY(-2px); box-shadow: 0 8px 18px rgba(15, 23, 42, 0.08); }
.tqe-action__icon { font-size: 26px; }
.tqe-action__label { font-size: 13px; font-weight: 800; color: #0f172a; }
.tqe-action__arrow { font-size: 14px; color: #94a3b8; }
.tqe-action__meta { font-size: 11px; color: #64748b; }
.tqe-action__meta--alert { color: #ef4444; font-weight: 700; }

.tqe-footer {
  display: flex; align-items: center; justify-content: space-between;
  padding-top: 10px; border-top: 1px solid rgba(148, 163, 184, 0.1);
  font-size: 12px; color: #64748b;
}
.tqe-streak { font-weight: 700; }
.tqe-goal--done { color: #16a34a; font-weight: 700; }

/* 暗色主题 */
.training-quick-entry.is-dark {
  background: linear-gradient(155deg, rgba(10, 10, 12, 0.96), rgba(22, 8, 10, 0.94));
  border-color: rgba(248, 113, 113, 0.18);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.2);
}
.is-dark .tqe-eyebrow { color: #fca5a5; }
.is-dark .tqe-action {
  background: rgba(18, 18, 22, 0.8); border-color: rgba(248, 113, 113, 0.14);
}
.is-dark .tqe-action:hover { box-shadow: 0 8px 18px rgba(127, 29, 29, 0.16); }
.is-dark .tqe-action__label { color: #f8fafc; }
.is-dark .tqe-action__meta { color: #94a3b8; }
.is-dark .tqe-footer { border-color: rgba(248, 113, 113, 0.1); color: #94a3b8; }
</style>
