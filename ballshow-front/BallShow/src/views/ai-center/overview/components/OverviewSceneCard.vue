<template>
  <article
    class="scene-card"
    :class="[`tone-${scene.tone}`, { 'is-dark': isDarkTheme, 'scene-card--featured': scene.featured }]"
  >
    <div class="scene-card__top">
      <div class="scene-card__copy">
        <OverviewFlipTag
          v-if="scene.featured"
          :label="scene.eyebrow"
          :is-dark="isDarkTheme"
        />
        <span v-else class="scene-card__eyebrow">{{ scene.eyebrow }}</span>
        <h3>{{ scene.title }}</h3>
      </div>
    </div>

    <p class="scene-card__summary">{{ scene.summary }}</p>

    <div class="scene-flow">
      <span
        v-for="(step, index) in scene.pathway"
        :key="`${scene.title}-${step}`"
        class="scene-flow__segment"
      >
        <small>{{ String(index + 1).padStart(2, '0') }}</small>
        <strong>{{ step }}</strong>
      </span>
    </div>

    <div class="scene-card__footer" :class="{ 'scene-card__footer--links-only': scene.featured }">
      <div
        v-if="scene.featured"
        class="scene-card__links"
        :class="{ 'scene-card__links--featured': scene.featured }"
      >
        <button
          v-for="link in scene.links"
          :key="link.title"
          type="button"
          class="scene-link"
          :class="{ 'scene-link--featured': scene.featured }"
          @click="emit('select', link.path)"
        >
          <span>{{ link.title }}</span>
          <el-icon><ArrowRight /></el-icon>
        </button>
      </div>
      <button
        v-if="!scene.featured"
        type="button"
        class="scene-card__cta"
        @click="emit('select', scene.path)"
      >
        <span>{{ scene.cta }}</span>
        <el-icon><ArrowRight /></el-icon>
      </button>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight } from '@element-plus/icons-vue'
import useSettingsStore from '@/store/modules/settings'
import OverviewFlipTag from './OverviewFlipTag.vue'
import type { OverviewScene } from '../overviewContent'

defineProps<{
  scene: OverviewScene
}>()

const emit = defineEmits<{
  select: [path: string]
}>()

const settingsStore = useSettingsStore()
const isDarkTheme = computed(() => settingsStore.isDark || settingsStore.sideTheme === 'theme-dark')
</script>

<style scoped lang="scss">
.scene-card {
  --scene-tone-rgb: 15, 59, 143;
  --scene-tone-start: #0f3b8f;
  --scene-tone-end: #2563eb;
  --scene-tone-text: #d9e6ff;
  position: relative;
  display: grid;
  gap: 16px;
  min-height: 332px;
  padding: 20px;
  overflow: hidden;
  border: 1px solid rgba(39, 67, 124, 0.1);
  border-radius: 28px;
  background: #fff;
}

.scene-card::after {
  content: '';
  position: absolute;
  top: -24px;
  right: -14px;
  width: 108px;
  height: 108px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.42), transparent 72%);
  pointer-events: none;
}

.scene-card.is-dark {
  --scene-tone-rgb: 255, 77, 77;
  --scene-tone-start: #ff4d4d;
  --scene-tone-end: #cc0000;
  --scene-tone-text: #ffb3b3;
  border-color: rgba(var(--scene-tone-rgb), 0.14);
  box-shadow: 0 18px 36px rgba(0, 0, 0, 0.24);
}

.scene-card.is-dark::after {
  background: radial-gradient(circle, rgba(var(--scene-tone-rgb), 0.18), transparent 72%);
}

.scene-card__copy,
.scene-card__footer {
  display: grid;
  gap: 6px;
}

.scene-card__top,
.scene-card__cta,
.scene-link {
  display: flex;
  align-items: center;
}

.scene-card__eyebrow {
  display: inline-flex;
  width: fit-content;
  align-items: center;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.scene-card__copy h3 {
  margin: 10px 0 0;
  color: #112447;
  font-size: 22px;
  line-height: 1.2;
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.scene-card__summary {
  margin: 0;
  color: #5d6d86;
  line-height: 1.72;
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.scene-card.is-dark .scene-card__copy h3,
.scene-card.is-dark .scene-flow__segment strong {
  color: #fff4f4;
}

.scene-card.is-dark .scene-card__summary,
.scene-card.is-dark .scene-flow__segment small {
  color: #aaaaaf;
}

.scene-flow {
  display: flex;
  border-radius: 20px;
  overflow: hidden;
}

.scene-flow__segment {
  position: relative;
  display: grid;
  flex: 1;
  gap: 4px;
  min-height: 76px;
  padding: 14px 16px 14px 18px;
  background: rgba(255, 255, 255, 0.82);
}

.scene-flow__segment:not(:last-child) {
  margin-right: 18px;
}

.scene-flow__segment:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 0;
  right: -18px;
  width: 36px;
  height: 100%;
  background: inherit;
  clip-path: polygon(0 0, 100% 50%, 0 100%);
}

.scene-flow__segment strong {
  color: #112447;
}

.scene-flow__segment small {
  color: #5d6d86;
}

.scene-card__links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.scene-card__footer {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  gap: 10px;
}

.scene-card__footer--links-only {
  display: grid;
  gap: 0;
}

.scene-card--featured .scene-card__cta,
.scene-card__footer--links-only .scene-card__cta {
  display: none !important;
}

.scene-card__links--featured {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 14px;
  width: 100%;
  counter-reset: featured-scene-link;
}

.scene-link,
.scene-card__cta {
  border: none;
  cursor: pointer;
  transition: transform 0.22s ease, box-shadow 0.22s ease, background 0.22s ease;
}

.scene-link {
  gap: 8px;
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.78);
  color: #223a69;
  font-size: 13px;
  font-weight: 700;
}

.scene-link--featured {
  position: relative;
  overflow: visible;
  counter-increment: featured-scene-link;
  display: grid;
  align-content: space-between;
  justify-items: start;
  gap: 14px;
  min-height: 104px;
  padding: 16px 18px;
  border: 1px solid rgba(var(--scene-tone-rgb), 0.12);
  border-radius: 22px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.94), rgba(243, 247, 255, 0.86)),
    rgba(var(--scene-tone-rgb), 0.04);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.78),
    0 16px 26px rgba(17, 36, 71, 0.08);
}

.scene-link--featured::before {
  content: counter(featured-scene-link, decimal-leading-zero);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  height: 36px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(var(--scene-tone-rgb), 0.12);
  color: var(--scene-tone-start);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.scene-link--featured::after {
  content: '';
  position: absolute;
  top: 50%;
  right: -15px;
  width: 30px;
  height: 2px;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(var(--scene-tone-rgb), 0.18), rgba(var(--scene-tone-rgb), 0.42));
  transform: translateY(-50%);
}

.scene-link--featured:last-child::after {
  display: none;
}

.scene-link--featured span {
  max-width: 10ch;
  color: #122545;
  font-size: 14px;
  line-height: 1.45;
}

.scene-link--featured .el-icon {
  position: absolute;
  top: 50%;
  right: -2px;
  z-index: 1;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.96);
  color: var(--scene-tone-start);
  box-shadow:
    0 10px 18px rgba(var(--scene-tone-rgb), 0.14),
    inset 0 0 0 1px rgba(var(--scene-tone-rgb), 0.08);
  transform: translateY(-50%);
}

.scene-link--featured:last-child .el-icon {
  display: none;
}

.scene-card.is-dark .scene-link {
  background: rgba(var(--scene-tone-rgb), 0.1);
  color: var(--scene-tone-text);
}

.scene-card.is-dark .scene-link--featured {
  border-color: rgba(var(--scene-tone-rgb), 0.16);
  background:
    linear-gradient(180deg, rgba(28, 18, 20, 0.92), rgba(20, 13, 16, 0.88)),
    rgba(var(--scene-tone-rgb), 0.08);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.04),
    0 18px 28px rgba(0, 0, 0, 0.24);
}

.scene-card.is-dark .scene-link--featured::before {
  background: rgba(var(--scene-tone-rgb), 0.18);
  color: var(--scene-tone-text);
}

.scene-card.is-dark .scene-link--featured::after {
  background: linear-gradient(90deg, rgba(var(--scene-tone-rgb), 0.18), rgba(var(--scene-tone-rgb), 0.56));
}

.scene-card.is-dark .scene-link--featured span {
  color: #fff4f4;
}

.scene-card.is-dark .scene-link--featured .el-icon {
  background: rgba(24, 15, 18, 0.96);
  color: var(--scene-tone-text);
  box-shadow:
    0 10px 18px rgba(0, 0, 0, 0.28),
    inset 0 0 0 1px rgba(var(--scene-tone-rgb), 0.12);
}

.scene-card__cta {
  gap: 8px;
  justify-content: center;
  width: fit-content;
  max-width: 100%;
  padding: 10px 15px;
  border-radius: 999px;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  box-shadow: 0 12px 22px rgba(17, 36, 71, 0.14);
}

.scene-card__cta .el-icon {
  font-size: 15px;
}

.scene-card.is-dark .scene-card__cta {
  background: linear-gradient(135deg, var(--scene-tone-start), var(--scene-tone-end));
  box-shadow: 0 16px 30px rgba(var(--scene-tone-rgb), 0.2);
}

.scene-link:hover,
.scene-card__cta:hover {
  transform: translateY(-2px);
}

.tone-cobalt {
  --scene-tone-rgb: 15, 59, 143;
  --scene-tone-start: #0f3b8f;
  --scene-tone-end: #2563eb;
  --scene-tone-text: #d9e6ff;
  background: linear-gradient(135deg, rgba(242, 247, 255, 0.98), #ffffff);
}

.tone-cobalt .scene-card__eyebrow,
.tone-cobalt .scene-flow__segment {
  color: #0f3b8f;
  background: rgba(15, 59, 143, 0.08);
}

.tone-cobalt .scene-card__cta {
  background: linear-gradient(135deg, #0f3b8f, #2563eb);
}

.tone-ember {
  --scene-tone-rgb: 194, 65, 12;
  --scene-tone-start: #c2410c;
  --scene-tone-end: #f97316;
  --scene-tone-text: #ffd1ab;
  background: linear-gradient(135deg, rgba(255, 248, 241, 0.98), #ffffff);
}

.tone-ember .scene-card__eyebrow,
.tone-ember .scene-flow__segment {
  color: #b45309;
  background: rgba(180, 83, 9, 0.08);
}

.tone-ember .scene-card__cta {
  background: linear-gradient(135deg, #c2410c, #f97316);
}

.tone-teal {
  --scene-tone-rgb: 15, 118, 110;
  --scene-tone-start: #0f766e;
  --scene-tone-end: #14b8a6;
  --scene-tone-text: #b7f4eb;
  background: linear-gradient(135deg, rgba(240, 253, 250, 0.98), #ffffff);
}

.tone-teal .scene-card__eyebrow,
.tone-teal .scene-flow__segment {
  color: #0f766e;
  background: rgba(15, 118, 110, 0.08);
}

.tone-teal .scene-card__cta {
  background: linear-gradient(135deg, #0f766e, #14b8a6);
}

.scene-card.is-dark.tone-cobalt,
.scene-card.is-dark.tone-ember,
.scene-card.is-dark.tone-teal,
.scene-card.is-dark.tone-slate {
  background:
    radial-gradient(circle at top right, rgba(var(--scene-tone-rgb), 0.18), transparent 34%),
    linear-gradient(135deg, #181114, #0f0f12);
}

.scene-card.is-dark .scene-card__eyebrow,
.scene-card.is-dark .scene-flow__segment {
  color: var(--scene-tone-text);
  background: rgba(var(--scene-tone-rgb), 0.12);
}

.scene-card.is-dark.tone-cobalt {
  --scene-tone-rgb: 255, 77, 77;
  --scene-tone-start: #ff4d4d;
  --scene-tone-end: #cc0000;
  --scene-tone-text: #ffbaba;
  background:
    radial-gradient(circle at top right, rgba(255, 77, 77, 0.2), transparent 34%),
    linear-gradient(135deg, #211214, #120d10);
}

.scene-card.is-dark.tone-ember {
  --scene-tone-rgb: 249, 115, 22;
  --scene-tone-start: #f97316;
  --scene-tone-end: #c2410c;
  --scene-tone-text: #ffd1ab;
  background:
    radial-gradient(circle at top right, rgba(249, 115, 22, 0.2), transparent 34%),
    linear-gradient(135deg, #21150f, #14100e);
}

.scene-card.is-dark.tone-teal {
  --scene-tone-rgb: 20, 184, 166;
  --scene-tone-start: #14b8a6;
  --scene-tone-end: #0f766e;
  --scene-tone-text: #b7f4eb;
  background:
    radial-gradient(circle at top right, rgba(20, 184, 166, 0.2), transparent 34%),
    linear-gradient(135deg, #0f1b1a, #0c1011);
}

.scene-card.is-dark.tone-slate {
  --scene-tone-rgb: 100, 116, 139;
  --scene-tone-start: #64748b;
  --scene-tone-end: #475569;
  --scene-tone-text: #d7deea;
  background:
    radial-gradient(circle at top right, rgba(100, 116, 139, 0.18), transparent 34%),
    linear-gradient(135deg, #171a20, #101216);
}

@media (max-width: 1180px) {
  .scene-flow {
    flex-direction: column;
    gap: 10px;
  }

  .scene-flow__segment:not(:last-child) {
    margin-right: 0;
  }

  .scene-flow__segment:not(:last-child)::after {
    display: none;
  }

  .scene-card__links--featured {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .scene-link--featured::after,
  .scene-link--featured .el-icon {
    display: none;
  }
}

@media (max-width: 720px) {
  .scene-card {
    min-height: auto;
    padding: 16px;
  }

  .scene-card__links--featured {
    grid-template-columns: 1fr;
  }
}
</style>
