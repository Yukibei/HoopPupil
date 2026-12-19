<template>
  <button
    type="button"
    class="showcase-card"
    :class="[
      `tone-${item.tone}`,
      `showcase-card--${item.variant}`,
      item.visual ? `showcase-card--visual-${item.visual}` : '',
      { 'is-dark': isDark, 'showcase-card--visual': isVisualCard }
    ]"
    @click="emit('select', item.path)"
  >
    <div class="showcase-card__halo"></div>

    <div class="showcase-card__top">
      <div class="showcase-card__meta">
        <span class="showcase-card__eyebrow">{{ item.eyebrow }}</span>
        <span v-if="item.badge" class="showcase-card__badge">{{ item.badge }}</span>
      </div>

      <span class="showcase-card__icon">
        <component :is="item.icon" />
      </span>
    </div>

    <OverviewShowcaseVisual v-if="item.visual" :kind="item.visual" :is-dark="isDark" />

    <div v-if="!isVisualCard" class="showcase-card__body">
      <p v-if="item.spotlight && !isVisualCard" class="showcase-card__highlight">{{ item.spotlight }}</p>
      <h4>{{ item.title }}</h4>
      <p class="showcase-card__summary">{{ item.summary }}</p>
    </div>

    <div v-if="item.stats?.length && !isVisualCard" class="showcase-card__stats">
      <div v-for="stat in item.stats" :key="`${item.title}-${stat.label}`" class="showcase-card__stat">
        <strong>{{ stat.value }}</strong>
        <span>{{ stat.label }}</span>
      </div>
    </div>

    <div v-if="item.chips?.length && !isVisualCard" class="showcase-card__chips">
      <OverviewFlipTag
        v-for="chip in item.chips"
        :key="chip"
        :label="chip"
        :is-dark="isDark"
      />
    </div>

    <div v-if="!isVisualCard" class="showcase-card__footer">
      <span class="showcase-card__cta">{{ item.cta }}</span>
      <span class="showcase-card__action-arrow" aria-hidden="true">
        <span class="showcase-card__action-box">
          <span class="showcase-card__action-elem">
            <svg viewBox="0 0 46 40" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M46 20.038c0-.7-.3-1.5-.8-2.1l-16-17c-1.1-1-3.2-1.4-4.4-.3-1.2 1.1-1.2 3.3 0 4.4l11.3 11.9H3c-1.7 0-3 1.3-3 3s1.3 3 3 3h33.1l-11.3 11.9c-1 1-1.2 3.3 0 4.4 1.2 1.1 3.3.8 4.4-.3l16-17c.5-.5.8-1.1.8-1.9z"
              ></path>
            </svg>
          </span>
          <span class="showcase-card__action-elem">
            <svg viewBox="0 0 46 40" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M46 20.038c0-.7-.3-1.5-.8-2.1l-16-17c-1.1-1-3.2-1.4-4.4-.3-1.2 1.1-1.2 3.3 0 4.4l11.3 11.9H3c-1.7 0-3 1.3-3 3s1.3 3 3 3h33.1l-11.3 11.9c-1 1-1.2 3.3 0 4.4 1.2 1.1 3.3.8 4.4-.3l16-17c.5-.5.8-1.1.8-1.9z"
              ></path>
            </svg>
          </span>
        </span>
      </span>
      <span class="showcase-card__arrow">→</span>
    </div>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import OverviewFlipTag from './OverviewFlipTag.vue'
import OverviewShowcaseVisual from './OverviewShowcaseVisual.vue'
import type { OverviewShowcaseItem } from '../overviewContent'

const props = defineProps<{
  item: OverviewShowcaseItem
  isDark: boolean
}>()

const emit = defineEmits<{
  select: [path: string]
}>()

const isVisualCard = computed(() => Boolean(props.item.visual))
</script>

<style scoped lang="scss">
.showcase-card {
  --card-tone-rgb: 52, 92, 255;
  --card-tone-start: #345cff;
  --card-tone-text: #dae1ff;
  position: relative;
  isolation: isolate;
  width: 100%;
  display: grid;
  gap: 16px;
  padding: 20px;
  border: 1px solid rgba(var(--card-tone-rgb), 0.14);
  border-radius: 26px;
  background:
    linear-gradient(135deg, rgba(var(--card-tone-rgb), 0.08), transparent 58%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(246, 249, 255, 0.96));
  cursor: pointer;
  text-align: left;
  overflow: hidden;
  transition:
    transform 0.22s ease,
    box-shadow 0.22s ease,
    border-color 0.22s ease,
    background-position 0.22s ease;
}

.showcase-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 20px 40px rgba(var(--card-tone-rgb), 0.18);
  border-color: rgba(var(--card-tone-rgb), 0.24);
}

.showcase-card.is-dark {
  background:
    linear-gradient(135deg, rgba(var(--card-tone-rgb), 0.14), transparent 58%),
    linear-gradient(180deg, rgba(19, 23, 37, 0.96), rgba(11, 14, 24, 0.96));
}

.showcase-card__halo {
  position: absolute;
  inset: auto -10% -35% 35%;
  height: 180px;
  border-radius: 999px;
  background: radial-gradient(circle, rgba(var(--card-tone-rgb), 0.22), transparent 68%);
  pointer-events: none;
  opacity: 0.9;
  transition: transform 0.22s ease, opacity 0.22s ease;
}

.showcase-card:hover .showcase-card__halo {
  transform: translate3d(-12px, -10px, 0) scale(1.04);
  opacity: 1;
}

.showcase-card__top,
.showcase-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.showcase-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.showcase-card__eyebrow,
.showcase-card__badge,
.showcase-card__chips span {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  font-weight: 800;
}

.showcase-card__eyebrow {
  padding: 6px 11px;
  background: rgba(var(--card-tone-rgb), 0.1);
  color: var(--card-tone-start);
  font-size: 11px;
  letter-spacing: 0.08em;
}

.showcase-card__badge {
  padding: 6px 10px;
  background: rgba(15, 23, 42, 0.06);
  color: #122545;
  font-size: 12px;
}

.showcase-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 14px;
  background: rgba(var(--card-tone-rgb), 0.12);
  color: var(--card-tone-start);
  box-shadow: inset 0 0 0 1px rgba(var(--card-tone-rgb), 0.08);
}

.showcase-card__icon :deep(svg) {
  width: 19px;
  height: 19px;
}

.showcase-card--visual .showcase-card__body {
  gap: 6px;
}

.showcase-card--visual {
  gap: 6px;
  padding: 4px 16px 16px;
}

.showcase-card--visual .showcase-card__top {
  transform: translateY(-20px);
  margin-bottom: -16px;
}

.showcase-card--visual .showcase-visual {
  margin-top: -10px;
}

.showcase-card--visual-video {
  width: min(100%, 500px);
  justify-self: start;
}

.showcase-card--visual-video .showcase-card__top {
  display: none;
}

.showcase-card--visual-video .showcase-card__icon {
  width: 32px;
  height: 32px;
  border-radius: 11px;
}

.showcase-card--visual-video .showcase-card__icon :deep(svg) {
  width: 15px;
  height: 15px;
}

.showcase-card--visual-avatar {
  width: min(100%, 500px);
  justify-self: end;
}

.showcase-card--visual-avatar .showcase-card__top {
  display: none;
}

.showcase-card--visual-avatar .showcase-visual {
  margin-top: 0;
}

.showcase-card--visual .showcase-card__summary {
  max-width: none;
  max-width: 28ch;
  color: #66758d;
  line-height: 1.65;
}

.showcase-card__body {
  position: relative;
  display: grid;
  gap: 8px;
  z-index: 1;
}

.showcase-card__highlight,
.showcase-card__body h4,
.showcase-card__summary,
.showcase-card__cta {
  margin: 0;
}

.showcase-card__highlight {
  color: var(--card-tone-start);
  font-size: 14px;
  font-weight: 800;
  letter-spacing: -0.01em;
}

.showcase-card__body h4 {
  color: #142744;
  font-size: 30px;
  line-height: 1.04;
  letter-spacing: -0.04em;
}

.showcase-card__summary {
  color: #5d6d86;
  font-size: 14px;
  line-height: 1.75;
  max-width: 44ch;
}

.showcase-card__stats {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.showcase-card__stat {
  min-width: 110px;
  display: grid;
  gap: 4px;
  padding: 12px 14px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.62);
  box-shadow: inset 0 0 0 1px rgba(var(--card-tone-rgb), 0.08);
}

.showcase-card__stat strong {
  color: #102245;
  font-size: 16px;
}

.showcase-card__stat span {
  color: #64748b;
  font-size: 12px;
  font-weight: 700;
}

.showcase-card__chips {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.showcase-card__chips span {
  padding: 7px 11px;
  background: rgba(var(--card-tone-rgb), 0.1);
  color: var(--card-tone-start);
  font-size: 12px;
}

.showcase-card__footer {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 6px 6px 16px;
  border: 1px solid rgba(var(--card-tone-rgb), 0.14);
  border-radius: 999px;
  background:
    linear-gradient(135deg, rgba(var(--card-tone-rgb), 0.14), rgba(255, 255, 255, 0.86) 58%),
    rgba(255, 255, 255, 0.8);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.78),
    0 14px 24px rgba(var(--card-tone-rgb), 0.12);
  transition:
    transform 0.22s ease,
    box-shadow 0.22s ease,
    border-color 0.22s ease;
}

.showcase-card__cta {
  display: inline-flex;
  align-items: center;
  min-height: 42px;
  padding-left: 2px;
  color: #13284a;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.01em;
}

.showcase-card__footer > .showcase-card__arrow {
  display: none;
}

.showcase-card__action-arrow {
  --action-border-base: rgba(var(--card-tone-rgb), 0.18);
  --action-border-hover: rgba(var(--card-tone-rgb), 0.58);
  --action-fill: var(--card-tone-start);
  display: block;
  position: relative;
  flex: 0 0 auto;
  width: 56px;
  height: 56px;
  margin: 0;
  overflow: hidden;
  border: 0;
  border-radius: 999px;
  outline: none;
  background-color: transparent;
}

.showcase-card__action-arrow::before,
.showcase-card__action-arrow::after {
  content: '';
  position: absolute;
  inset: 7px;
  border-radius: 50%;
}

.showcase-card__action-arrow::before {
  border: 4px solid var(--action-border-base);
  transition:
    opacity 0.4s cubic-bezier(0.77, 0, 0.175, 1) 80ms,
    transform 0.5s cubic-bezier(0.455, 0.03, 0.515, 0.955) 80ms;
}

.showcase-card__action-arrow::after {
  border: 4px solid var(--action-border-hover);
  transform: scale(1.3);
  transition:
    opacity 0.4s cubic-bezier(0.165, 0.84, 0.44, 1),
    transform 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  opacity: 0;
}

.showcase-card__action-box {
  display: flex;
  position: absolute;
  top: 0;
  left: 0;
}

.showcase-card__action-elem {
  display: block;
  width: 20px;
  height: 20px;
  margin: 17px 18px 0 18px;
  transform: rotate(0deg);
  fill: var(--action-fill);
}

.showcase-card__action-elem svg {
  display: block;
  width: 100%;
  height: 100%;
}

.showcase-card__arrow {
  position: relative;
  flex: 0 0 auto;
  width: 42px;
  height: 42px;
  border-radius: 999px;
  background:
    linear-gradient(180deg, rgba(var(--card-tone-rgb), 0.98), rgba(var(--card-tone-rgb), 0.74));
  color: transparent;
  font-size: 0;
  box-shadow:
    0 10px 18px rgba(var(--card-tone-rgb), 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.26);
  transition: transform 0.22s ease, box-shadow 0.22s ease;
}

.showcase-card__arrow::before,
.showcase-card__arrow::after {
  content: '';
  position: absolute;
}

.showcase-card__arrow::before {
  content: none;
}

.showcase-card__arrow::after {
  inset: 10px;
  background: #ffffff;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12h13'/%3E%3Cpath d='m12 5 7 7-7 7'/%3E%3C/svg%3E") center / contain no-repeat;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12h13'/%3E%3Cpath d='m12 5 7 7-7 7'/%3E%3C/svg%3E") center / contain no-repeat;
}

.showcase-card:hover .showcase-card__footer {
  border-color: rgba(var(--card-tone-rgb), 0.24);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.82),
    0 18px 30px rgba(var(--card-tone-rgb), 0.16);
}

.showcase-card:hover .showcase-card__action-arrow::before,
.showcase-card:focus-visible .showcase-card__action-arrow::before {
  opacity: 0;
  transform: scale(0.7);
  transition:
    opacity 0.4s cubic-bezier(0.165, 0.84, 0.44, 1),
    transform 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

.showcase-card:hover .showcase-card__action-arrow::after,
.showcase-card:focus-visible .showcase-card__action-arrow::after {
  opacity: 1;
  transform: scale(1);
  transition:
    opacity 0.4s cubic-bezier(0.77, 0, 0.175, 1) 80ms,
    transform 0.5s cubic-bezier(0.455, 0.03, 0.515, 0.955) 80ms;
}

.showcase-card:hover .showcase-card__action-box,
.showcase-card:focus-visible .showcase-card__action-box {
  transition: 0.4s;
  transform: translateX(-56px);
}

.showcase-card:hover .showcase-card__arrow {
  transform: translateX(3px) scale(1.04);
  box-shadow:
    0 14px 24px rgba(var(--card-tone-rgb), 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

.showcase-card.is-dark .showcase-card__badge {
  background: rgba(255, 255, 255, 0.08);
  color: var(--card-tone-text);
}

.showcase-card.is-dark .showcase-card__body h4,
.showcase-card.is-dark .showcase-card__cta,
.showcase-card.is-dark .showcase-card__stat strong,
.showcase-card.is-dark .showcase-card__arrow {
  color: #f5f7ff;
}

.showcase-card.is-dark .showcase-card__summary,
.showcase-card.is-dark .showcase-card__stat span {
  color: #aab2c8;
}

.showcase-card.is-dark .showcase-card__stat {
  background: rgba(255, 255, 255, 0.05);
}

.showcase-card.is-dark .showcase-card__footer {
  border-color: rgba(var(--card-tone-rgb), 0.2);
  background:
    linear-gradient(135deg, rgba(var(--card-tone-rgb), 0.18), rgba(22, 27, 42, 0.88) 58%),
    rgba(16, 20, 32, 0.88);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 18px 30px rgba(0, 0, 0, 0.22);
}

.showcase-card.is-dark .showcase-card__cta {
  color: #f5f7ff;
}

.showcase-card.is-dark .showcase-card__action-arrow {
  --action-border-base: rgba(255, 255, 255, 0.18);
  --action-border-hover: rgba(var(--card-tone-rgb), 0.74);
  --action-fill: #f5f7ff;
}

.showcase-card--featured {
  min-height: 300px;
  padding: 24px;
}

.showcase-card--featured.showcase-card--visual {
  min-height: 0;
  gap: 12px;
}

.showcase-card--featured .showcase-card__body h4 {
  font-size: 38px;
}

.showcase-card--compact .showcase-card__body h4 {
  font-size: 24px;
}

.showcase-card--compact {
  min-height: 240px;
  gap: 14px;
}

.showcase-card--compact.showcase-card--visual {
  min-height: 0;
  gap: 12px;
}

.showcase-card--compact .showcase-card__summary {
  max-width: none;
}

.showcase-card--compact .showcase-card__cta {
  min-height: 40px;
}

.showcase-card--visual .showcase-card__footer {
  margin-top: 2px;
}

.showcase-card--journey {
  --journey-meta-offset: 10px;
  --journey-marker-left: 20px;
  min-height: 210px;
  padding-left: 38px;
}

.showcase-card--journey .showcase-card__top {
  align-items: flex-start;
}

.showcase-card--journey .showcase-card__meta {
  gap: 10px;
  padding-left: var(--journey-meta-offset);
}

.showcase-card--journey .showcase-card__eyebrow {
  min-height: 28px;
  padding: 6px 12px 5px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(var(--card-tone-rgb), 0.16), rgba(var(--card-tone-rgb), 0.06));
  box-shadow: inset 0 0 0 1px rgba(var(--card-tone-rgb), 0.14);
  color: var(--card-tone-start);
  font-size: 12px;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.showcase-card--journey .showcase-card__icon {
  margin-top: 2px;
}

.showcase-card--journey::before {
  content: '';
  position: absolute;
  left: var(--journey-marker-left);
  top: 32px;
  width: 14px;
  height: 14px;
  border-radius: 999px;
  background: var(--card-tone-start);
  box-shadow: 0 0 0 6px rgba(var(--card-tone-rgb), 0.12);
}

.showcase-card--journey .showcase-card__badge {
  padding: 10px 12px;
  border-radius: 16px;
  background: rgba(var(--card-tone-rgb), 0.12);
  color: var(--card-tone-start);
  font-size: 16px;
  letter-spacing: 0.08em;
}

.showcase-card--journey .showcase-card__body h4 {
  font-size: 28px;
}

.showcase-card--journey .showcase-card__stats {
  max-width: 180px;
}

.showcase-card--journey .showcase-card__footer {
  margin-top: auto;
}

.tone-cobalt {
  --card-tone-rgb: 52, 92, 255;
  --card-tone-start: #345cff;
  --card-tone-text: #dae1ff;
}

.tone-ember {
  --card-tone-rgb: 255, 126, 69;
  --card-tone-start: #ff7e45;
  --card-tone-text: #ffd8c8;
}

.tone-teal {
  --card-tone-rgb: 8, 186, 167;
  --card-tone-start: #08baa7;
  --card-tone-text: #cffcf6;
}

.tone-slate {
  --card-tone-rgb: 105, 118, 144;
  --card-tone-start: #697690;
  --card-tone-text: #e0e6f1;
}

.showcase-card.is-dark.tone-cobalt,
.showcase-card.is-dark.tone-ember,
.showcase-card.is-dark.tone-teal,
.showcase-card.is-dark.tone-slate {
  background:
    linear-gradient(135deg, rgba(var(--card-tone-rgb), 0.16), transparent 58%),
    linear-gradient(180deg, rgba(29, 20, 24, 0.96), rgba(17, 12, 15, 0.96));
}

.showcase-card.is-dark.tone-cobalt {
  --card-tone-rgb: 196, 107, 127;
  --card-tone-start: #d27a92;
  --card-tone-text: #ffd8e2;
}

.showcase-card.is-dark.tone-ember {
  --card-tone-rgb: 214, 132, 67;
  --card-tone-start: #e09a57;
  --card-tone-text: #ffe2c7;
}

.showcase-card.is-dark.tone-teal {
  --card-tone-rgb: 74, 156, 137;
  --card-tone-start: #59b39c;
  --card-tone-text: #d6fff3;
}

.showcase-card.is-dark.tone-slate {
  --card-tone-rgb: 148, 120, 170;
  --card-tone-start: #aa89c4;
  --card-tone-text: #eadcf7;
}

@media (max-width: 720px) {
  .showcase-card,
  .showcase-card--featured,
  .showcase-card--journey {
    min-height: unset;
    padding: 18px;
  }

  .showcase-card--journey {
    --journey-meta-offset: 6px;
    padding-left: 18px;
  }

  .showcase-card--journey::before {
    display: none;
  }

  .showcase-card__body h4,
  .showcase-card--featured .showcase-card__body h4,
  .showcase-card--compact .showcase-card__body h4,
  .showcase-card--journey .showcase-card__body h4 {
    font-size: 24px;
  }

  .showcase-card__cta {
    min-height: 38px;
    font-size: 13px;
  }

  .showcase-card__footer {
    padding: 5px 5px 5px 14px;
  }

  .showcase-card__action-arrow {
    width: 52px;
    height: 52px;
  }

  .showcase-card__action-elem {
    margin: 15px 16px 0 16px;
  }

  .showcase-card__arrow {
    width: 38px;
    height: 38px;
  }

  .showcase-card__arrow::after {
    inset: 9px;
  }

  .showcase-card--visual-video,
  .showcase-card--visual-avatar {
    width: 100%;
    justify-self: stretch;
  }
}
</style>
