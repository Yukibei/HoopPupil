<template>
  <article class="scene-map" :class="[`tone-${scene.tone}`, { 'is-dark': isDarkTheme }]">
    <div class="scene-map__header">
      <div class="scene-map__copy">
        <span class="scene-map__eyebrow">{{ scene.eyebrow }}</span>
        <div class="scene-map__title">
          <h3>{{ scene.title }}</h3>
        </div>
        <p>{{ scene.summary }}</p>
      </div>
    </div>

    <div class="scene-rail">
      <button
        v-for="node in nodes"
        :key="node.order"
        type="button"
        class="scene-node"
        @click="emit('select', node.path)"
      >
        <span class="scene-node__index">{{ node.order }}</span>
        <strong>{{ node.title }}</strong>
        <small>{{ node.caption }}</small>
      </button>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import useSettingsStore from '@/store/modules/settings'
import type { OverviewScene } from '../overviewContent'

const props = defineProps<{
  scene: OverviewScene
}>()

const emit = defineEmits<{
  select: [path: string]
}>()

const settingsStore = useSettingsStore()
const isDarkTheme = computed(() => settingsStore.isDark || settingsStore.sideTheme === 'theme-dark')

const nodes = computed(() =>
  props.scene.pathway.map((step, index) => ({
    order: String(index + 1).padStart(2, '0'),
    title: step,
    caption: props.scene.links[index]?.title ?? step,
    path: props.scene.links[index]?.path ?? props.scene.path
  }))
)
</script>

<style scoped lang="scss">
.scene-map {
  --scene-connector: rgba(15, 59, 143, 0.36);
  position: relative;
  display: grid;
  gap: 22px;
  padding: 22px;
  overflow: hidden;
  border: 1px solid rgba(39, 67, 124, 0.1);
  border-radius: 28px;
}

.scene-map::after {
  content: '';
  position: absolute;
  top: -34px;
  right: -24px;
  width: 132px;
  height: 132px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.46), transparent 72%);
  pointer-events: none;
}

.scene-map.is-dark {
  --scene-map-rgb: 255, 77, 77;
  --scene-map-start: #ff4d4d;
  --scene-map-end: #cc0000;
  --scene-map-text: #ffb3b3;
  --scene-connector: rgba(255, 77, 77, 0.58);
  border-color: rgba(var(--scene-map-rgb), 0.14);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.24);
}

.scene-map.is-dark::after {
  background: radial-gradient(circle, rgba(var(--scene-map-rgb), 0.18), transparent 72%);
}

.scene-map__copy {
  display: grid;
  gap: 6px;
}

.scene-map__header {
  display: grid;
  gap: 18px;
}

.scene-map__eyebrow {
  display: inline-flex;
  width: fit-content;
  align-items: center;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.scene-map__title {
  margin-top: 10px;
}

.scene-map__title h3 {
  margin: 0;
  color: #112447;
  font-size: 28px;
  line-height: 1.2;
}

.scene-map__copy p {
  margin: 0;
  color: #5d6d86;
  line-height: 1.72;
}

.scene-map.is-dark .scene-map__title h3,
.scene-map.is-dark .scene-node strong {
  color: #fff4f4;
}

.scene-map.is-dark .scene-map__copy p,
.scene-map.is-dark .scene-node small {
  color: #aaaaaf;
}

.scene-node {
  border: none;
  cursor: pointer;
  transition: transform 0.22s ease, box-shadow 0.22s ease, background 0.22s ease;
}

.scene-rail {
  position: relative;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 28px;
  align-items: start;
  padding: 8px 2px 16px;
}

.scene-node {
  position: relative;
  z-index: 1;
  display: grid;
  align-content: start;
  justify-items: start;
  gap: 12px;
  min-height: 142px;
  padding: 18px 18px 16px;
  border: 1px solid rgba(var(--scene-map-rgb), 0.12);
  border-radius: 26px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.95), rgba(244, 248, 255, 0.88)),
    rgba(var(--scene-map-rgb), 0.04);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.78),
    0 16px 28px rgba(17, 36, 71, 0.1);
  text-align: left;
  backdrop-filter: blur(10px);
}

.scene-map.is-dark .scene-node {
  border-color: rgba(var(--scene-map-rgb), 0.16);
  background:
    linear-gradient(180deg, rgba(29, 19, 21, 0.92), rgba(19, 13, 15, 0.9)),
    rgba(var(--scene-map-rgb), 0.08);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.04),
    0 16px 28px rgba(0, 0, 0, 0.26);
}

.scene-node:hover {
  transform: translateY(-3px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.82),
    0 22px 34px rgba(17, 36, 71, 0.14);
}

.scene-node__index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 48px;
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
  box-shadow: inset 0 0 0 1px rgba(var(--scene-map-rgb), 0.08);
}

.scene-node strong {
  color: #112447;
  font-size: 16px;
  line-height: 1.45;
  letter-spacing: -0.01em;
}

.scene-node small {
  display: inline-flex;
  align-items: center;
  margin-top: auto;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(var(--scene-map-rgb), 0.08);
  color: #5d6d86;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.6;
}

.scene-node::before {
  content: none;
}

.scene-node::after {
  content: none;
}

.scene-node:nth-child(even) {
  margin-top: 34px;
}

.scene-node:not(:last-child)::before,
.scene-node:not(:last-child)::after {
  content: '';
  position: absolute;
  pointer-events: none;
}

.scene-node:nth-child(odd):not(:last-child)::before,
.scene-node:nth-child(even):not(:last-child)::before {
  right: -29px;
  width: 28px;
  border-right: 3px solid var(--scene-connector);
}

.scene-node:nth-child(odd):not(:last-child)::before {
  top: 50%;
  height: 38px;
  border-bottom: 3px solid var(--scene-connector);
  border-bottom-right-radius: 18px;
}

.scene-node:nth-child(even):not(:last-child)::before {
  top: calc(50% - 38px);
  height: 38px;
  border-top: 3px solid var(--scene-connector);
  border-top-right-radius: 18px;
}

.scene-node:nth-child(odd):not(:last-child)::after,
.scene-node:nth-child(even):not(:last-child)::after {
  right: -34px;
  width: 10px;
  height: 10px;
  border-top: 3px solid var(--scene-map-start);
  border-right: 3px solid var(--scene-map-start);
  border-top-right-radius: 3px;
  transform: rotate(45deg);
}

.scene-node:nth-child(odd):not(:last-child)::after {
  top: calc(50% + 31px);
}

.scene-node:nth-child(even):not(:last-child)::after {
  top: calc(50% - 45px);
}

.scene-map.is-dark .scene-node:hover {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 20px 32px rgba(0, 0, 0, 0.3);
}

.scene-map.is-dark .scene-node:nth-child(odd):not(:last-child)::after,
.scene-map.is-dark .scene-node:nth-child(even):not(:last-child)::after {
  border-top-color: var(--scene-map-text);
  border-right-color: var(--scene-map-text);
}

.scene-map.is-dark .scene-node small {
  background: rgba(var(--scene-map-rgb), 0.14);
  color: var(--scene-map-text);
}

.tone-cobalt {
  background: linear-gradient(135deg, rgba(242, 247, 255, 0.98), #ffffff);
}

.tone-cobalt .scene-map__eyebrow,
.tone-cobalt .scene-node__index {
  color: #0f3b8f;
  background: rgba(15, 59, 143, 0.08);
}

.scene-map.is-dark.tone-cobalt {
  --scene-map-rgb: 255, 77, 77;
  --scene-map-start: #ff4d4d;
  --scene-map-end: #cc0000;
  --scene-map-text: #ffbaba;
  background:
    radial-gradient(circle at top right, rgba(255, 77, 77, 0.2), transparent 34%),
    linear-gradient(135deg, #211214, #120d10);
}

.scene-map.is-dark .scene-map__eyebrow,
.scene-map.is-dark .scene-node__index {
  color: var(--scene-map-text);
  background: rgba(var(--scene-map-rgb), 0.12);
}

@media (max-width: 1180px) {
  .scene-rail {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .scene-node:nth-child(even) {
    margin-top: 0;
  }

  .scene-node::before,
  .scene-node::after {
    display: none;
  }
}

@media (max-width: 720px) {
  .scene-map {
    padding: 16px;
  }

  .scene-map__title {
    align-items: center;
  }

  .scene-map__title h3 {
    font-size: 22px;
  }
}
</style>
