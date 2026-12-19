<template>
  <section class="hero-panel" :class="{ 'is-dark': isDarkTheme }">
    <div class="hero-copy">
      <StageFlipLabel class="hero-badge hero-badge--flip" text="HOOP PUPIL AI" />
      <p class="hero-kicker">AI 展示台</p>
      <ReidAnimatedTitle
        class="hero-title"
        text="HOOP PUPIL AI 联动演示"
        size="clamp(2rem, 3vw, 2.375rem)"
        tracking="0.015em"
      />
      <p class="hero-desc">
        从 ST-GCN 动作识别、DTW 投篮实验室，到视频展示和互动体验，这里集中呈现 HOOP PUPIL AI 的核心能力。
      </p>
      <div class="hero-points">
        <StageFlipLabel v-for="point in heroPointLabels" :key="point" class="hero-point-tag" :text="point" />
      </div>
    </div>

    <div class="hero-actions">
      <button
        v-for="action in actions"
        :key="action.title"
        type="button"
        class="hero-action"
        :class="[`tone-${action.tone}`, { 'is-dark': isDarkTheme }]"
        @click="emit('select', action.path)"
      >
        <div class="hero-action__top">
          <span class="hero-action__eyebrow">{{ action.eyebrow }}</span>
          <span class="hero-action__icon">
            <component :is="action.icon" />
          </span>
        </div>
        <div class="hero-action__body">
          <h3>{{ action.title }}</h3>
          <p>{{ action.summary }}</p>
        </div>
        <div class="hero-action__footer">
          <strong>{{ action.cta }}</strong>
        </div>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import StageFlipLabel from '@/components/ui/StageFlipLabel.vue'
import useSettingsStore from '@/store/modules/settings'
import ReidAnimatedTitle from '@/views/reid/components/ReidAnimatedTitle.vue'
import type { OverviewHeroAction } from '../overviewContent'

defineProps<{ actions: OverviewHeroAction[] }>()

const emit = defineEmits<{ select: [path: string] }>()

const settingsStore = useSettingsStore()
const isDarkTheme = computed(() => settingsStore.isDark || settingsStore.sideTheme === 'theme-dark')
const heroPointLabels = ['ST-GCN 识别', 'DTW 实验室', '精选体验']
</script>

<style scoped lang="scss">
.hero-panel {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(340px, 0.95fr);
  gap: 24px;
  padding: 30px;
  overflow: hidden;
  border: 1px solid rgba(32, 60, 118, 0.08);
  border-radius: 30px;
  background:
    radial-gradient(circle at right top, rgba(37, 99, 235, 0.1), transparent 28%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.94), rgba(248, 251, 255, 0.94));
  box-shadow: 0 24px 60px rgba(16, 34, 71, 0.08);
}

.hero-panel.is-dark {
  border-color: rgba(255, 77, 77, 0.14);
  background:
    radial-gradient(circle at right top, rgba(255, 77, 77, 0.14), transparent 30%),
    linear-gradient(180deg, rgba(20, 20, 26, 0.96), rgba(10, 10, 12, 0.96));
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
}

.hero-copy {
  display: grid;
  align-content: start;
  gap: 14px;
}

.hero-badge,
.hero-kicker {
  width: fit-content;
  margin: 0;
}

.hero-badge {
  display: inline-flex;
}

.hero-badge--flip {
  min-height: 32px;
  padding: 0 14px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.12em;
}

.hero-badge--flip :deep(.stage-flip-label__char) {
  min-width: 0.74em;
}

.hero-kicker {
  color: #51617c;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.hero-panel.is-dark .hero-kicker {
  color: #c4b0b0;
}

.hero-title {
  max-width: 760px;
  margin: 0;
}

.hero-desc {
  max-width: 720px;
  margin: 0;
  color: #5d6d86;
  font-size: 15px;
  line-height: 1.82;
}

.hero-panel.is-dark .hero-desc {
  color: #afafb6;
}

.hero-points {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 4px;
}

.hero-point-tag {
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 0 14px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.hero-point-tag :deep(.stage-flip-label__char) {
  min-width: 0.88em;
}

.hero-panel.is-dark .hero-point-tag {
  border-color: color-mix(in srgb, #ff6a6a 22%, rgba(255, 255, 255, 0.2));
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.02) 58%),
    linear-gradient(135deg, rgba(113, 12, 12, 0.68), rgba(18, 19, 24, 0.86));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 10px 22px rgba(70, 8, 8, 0.34);
  color: color-mix(in srgb, #ffe3e3 86%, #ff8f8f);
}

.hero-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  align-items: stretch;
}

.hero-action {
  --hero-tone-rgb: 255, 77, 77;
  --hero-tone-start: #ff4d4d;
  --hero-tone-end: #cc0000;
  --hero-tone-soft: rgba(255, 77, 77, 0.08);
  width: 100%;
  display: grid;
  gap: 12px;
  height: 100%;
  padding: 18px;
  border: 1px solid rgba(var(--hero-tone-rgb), 0.12);
  border-radius: 24px;
  background:
    radial-gradient(circle at right top, rgba(var(--hero-tone-rgb), 0.14), transparent 36%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(246, 248, 252, 0.96));
  cursor: pointer;
  text-align: left;
  transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;
}

.hero-action:hover {
  transform: translateY(-2px);
  box-shadow: 0 18px 34px rgba(var(--hero-tone-rgb), 0.12);
}

.hero-action.is-dark {
  background:
    radial-gradient(circle at right top, rgba(var(--hero-tone-rgb), 0.18), transparent 36%),
    linear-gradient(180deg, rgba(24, 18, 20, 0.96), rgba(15, 15, 18, 0.96));
}

.hero-action__top,
.hero-action__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.hero-action__eyebrow,
.hero-action__icon {
  display: inline-flex;
  align-items: center;
}

.hero-action__eyebrow {
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--hero-tone-soft);
  color: var(--hero-tone-start);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.hero-action__icon {
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: var(--hero-tone-soft);
  color: var(--hero-tone-start);
}

.hero-action__icon :deep(svg) {
  width: 18px;
  height: 18px;
}

.hero-action__body {
  display: grid;
  gap: 8px;
}

.hero-action__body h3,
.hero-action__body p,
.hero-action__footer strong {
  margin: 0;
}

.hero-action__body h3,
.hero-action__footer strong {
  color: #142744;
}

.hero-action__body p {
  color: #5e6d84;
  line-height: 1.72;
}

.hero-action.is-dark .hero-action__body h3,
.hero-action.is-dark .hero-action__footer strong {
  color: #fff4f4;
}

.hero-action.is-dark .hero-action__body p {
  color: #b4b4ba;
}

.tone-ember {
  --hero-tone-rgb: 249, 115, 22;
  --hero-tone-start: #f97316;
  --hero-tone-end: #c2410c;
  --hero-tone-soft: rgba(249, 115, 22, 0.1);
}

.tone-teal {
  --hero-tone-rgb: 20, 184, 166;
  --hero-tone-start: #14b8a6;
  --hero-tone-end: #0f766e;
  --hero-tone-soft: rgba(20, 184, 166, 0.1);
}

@media (max-width: 1180px) {
  .hero-panel {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .hero-panel {
    padding: 18px;
  }

  .hero-actions {
    grid-template-columns: 1fr;
  }

  .hero-title {
    max-width: none;
  }
}
</style>
