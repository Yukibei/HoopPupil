<template>
  <section class="joint-panel">
    <div class="joint-panel__header">
      <div class="joint-panel__heading">
        <h4 class="joint-panel__title">联合动作判断</h4>
        <p class="joint-panel__subtitle">{{ summaryText }}</p>
      </div>
      <span class="joint-panel__badge" :class="{ 'is-offline': !detectorEnabled }">
        {{ detectorEnabled ? '人体+球+篮筐' : '姿态时序' }}
      </span>
    </div>

    <div class="joint-panel__candidates">
      <article
        v-for="item in displayCandidates"
        :key="item.actionType || item.actionLabel"
        class="joint-panel__candidate"
        :class="{ 'is-active': item.actionType === activeActionType }"
      >
        <div class="joint-panel__candidate-head">
          <span class="joint-panel__candidate-name">{{ item.actionLabel || item.actionType }}</span>
          <strong class="joint-panel__candidate-score">{{ item.score.toFixed(1) }}</strong>
        </div>
        <div class="joint-panel__reason-wrap">
          <span
            v-for="reason in item.reasons.slice(0, 2)"
            :key="reason"
            class="joint-panel__reason"
          >
            {{ reason }}
          </span>
        </div>
      </article>
    </div>

    <div v-if="evidenceNotes.length" class="joint-panel__notes">
      <span v-for="note in evidenceNotes" :key="note" class="joint-panel__note">{{ note }}</span>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  candidates: { type: Array, default: () => [] },
  evidence: { type: Object, default: () => null },
  actionType: { type: String, default: '' }
})

const displayCandidates = computed(() => (
  Array.isArray(props.candidates)
    ? props.candidates.slice(0, 4).map((item) => ({
      actionType: item?.actionType || item?.action_type || '',
      actionLabel: item?.actionLabel || item?.action_label || '',
      score: Number(item?.score || 0),
      reasons: Array.isArray(item?.reasons) ? item.reasons : []
    }))
    : []
))

const activeActionType = computed(() => (
  props.actionType ||
  props.evidence?.finalAction ||
  props.evidence?.final_action ||
  ''
))

const detectorEnabled = computed(() => Boolean(
  props.evidence?.detectorEnabled ?? props.evidence?.detector_enabled
))

const summaryText = computed(() => (
  props.evidence?.summary ||
  '当前结果已结合姿态、轨迹与空间关系进行复核。'
))

const evidenceNotes = computed(() => {
  const list = props.evidence?.keyNotes || props.evidence?.key_notes || []
  return Array.isArray(list) ? list.slice(0, 6) : []
})
</script>

<style scoped lang="scss">
.joint-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 18px;
  border-radius: 18px;
  border: 1px solid rgba(var(--bs-primary-rgb, 37, 99, 235), 0.18);
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.94), rgba(248, 250, 252, 0.9));
  box-shadow: 0 18px 34px rgba(148, 163, 184, 0.12);
}

.joint-panel__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.joint-panel__heading {
  min-width: 0;
}

.joint-panel__title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--bs-text-primary, #0f172a);
}

.joint-panel__subtitle {
  margin: 6px 0 0;
  font-size: 12px;
  line-height: 1.7;
  color: var(--bs-text-secondary, #64748b);
}

.joint-panel__badge {
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  color: var(--bs-primary, #2563eb);
  background: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.1);
  border: 1px solid rgba(var(--bs-primary-rgb, 37, 99, 235), 0.18);
  white-space: nowrap;
}

.joint-panel__badge.is-offline {
  color: #64748b;
  background: rgba(148, 163, 184, 0.12);
  border-color: rgba(148, 163, 184, 0.24);
}

.joint-panel__candidates {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 10px;
  row-gap: 30px;
  margin-top: 35px;
}

.joint-panel__candidate {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 12px;
  border-radius: 15px;
  border: 1px solid rgba(226, 232, 240, 0.95);
  background: rgba(255, 255, 255, 0.78);
}

.joint-panel__candidate.is-active {
  border-color: rgba(var(--bs-primary-rgb, 37, 99, 235), 0.28);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 10px 24px rgba(var(--bs-primary-rgb, 37, 99, 235), 0.12);
}

.joint-panel__candidate-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.joint-panel__candidate-name {
  font-size: 13px;
  font-weight: 700;
  color: var(--bs-text-primary, #0f172a);
}

.joint-panel__candidate-score {
  font-size: 15px;
  color: var(--bs-primary, #2563eb);
}

.joint-panel__reason-wrap,
.joint-panel__notes {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.joint-panel__notes {
  margin-top: 30px;
}

.joint-panel__reason,
.joint-panel__note {
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 1;
  color: var(--bs-text-secondary, #475569);
  background: rgba(248, 250, 252, 0.9);
  border: 1px solid rgba(226, 232, 240, 0.92);
}

:global(html.dark) .joint-panel,
:global(body.dark) .joint-panel,
:global(.dark) .joint-panel,
:global(html.theme-dark) .joint-panel,
:global(body.theme-dark) .joint-panel,
:global(.theme-dark) .joint-panel {
  background: linear-gradient(155deg, rgba(17, 19, 24, 0.92), rgba(25, 27, 34, 0.88));
  border-color: rgba(248, 113, 113, 0.24);
  box-shadow: 0 20px 34px rgba(0, 0, 0, 0.28);
}

:global(html.dark) .joint-panel .joint-panel__badge,
:global(body.dark) .joint-panel .joint-panel__badge,
:global(.dark) .joint-panel .joint-panel__badge,
:global(html.theme-dark) .joint-panel .joint-panel__badge,
:global(body.theme-dark) .joint-panel .joint-panel__badge,
:global(.theme-dark) .joint-panel .joint-panel__badge {
  color: #fca5a5;
  background: rgba(127, 29, 29, 0.26);
  border-color: rgba(248, 113, 113, 0.26);
}

:global(html.dark) .joint-panel .joint-panel__candidate,
:global(body.dark) .joint-panel .joint-panel__candidate,
:global(.dark) .joint-panel .joint-panel__candidate,
:global(html.theme-dark) .joint-panel .joint-panel__candidate,
:global(body.theme-dark) .joint-panel .joint-panel__candidate,
:global(.theme-dark) .joint-panel .joint-panel__candidate {
  background: rgba(15, 17, 22, 0.82);
  border-color: rgba(71, 85, 105, 0.3);
}

:global(html.dark) .joint-panel .joint-panel__candidate.is-active,
:global(body.dark) .joint-panel .joint-panel__candidate.is-active,
:global(.dark) .joint-panel .joint-panel__candidate.is-active,
:global(html.theme-dark) .joint-panel .joint-panel__candidate.is-active,
:global(body.theme-dark) .joint-panel .joint-panel__candidate.is-active,
:global(.theme-dark) .joint-panel .joint-panel__candidate.is-active {
  border-color: rgba(248, 113, 113, 0.3);
  box-shadow: 0 12px 26px rgba(127, 29, 29, 0.18);
}

:global(html.dark) .joint-panel .joint-panel__candidate-score,
:global(body.dark) .joint-panel .joint-panel__candidate-score,
:global(.dark) .joint-panel .joint-panel__candidate-score,
:global(html.theme-dark) .joint-panel .joint-panel__candidate-score,
:global(body.theme-dark) .joint-panel .joint-panel__candidate-score,
:global(.theme-dark) .joint-panel .joint-panel__candidate-score {
  color: #fda4af;
}

@media (max-width: 768px) {
  .joint-panel__candidates {
    grid-template-columns: 1fr;
  }
}
</style>
