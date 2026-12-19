<template>
  <section class="showcase-board" :class="{ 'is-dark': isDarkTheme }">
    <div class="showcase-board__head">
      <span class="showcase-board__eyebrow">AI 产品矩阵</span>
      <h2>内容产品 · 动作产品</h2>
      <p>AI 视频 / AI 头像 / 姿态匹配 / 球探对标 / 互动训练</p>
    </div>

    <div class="showcase-board__grid">
      <OverviewShowcaseGroup
        v-for="group in groups"
        :key="group.title"
        :group="group"
        :is-dark="isDarkTheme"
        @select="emit('select', $event)"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import useSettingsStore from '@/store/modules/settings'
import OverviewShowcaseGroup from './OverviewShowcaseGroup.vue'
import type { OverviewShowcaseGroup as ShowcaseGroup } from '../overviewContent'

defineProps<{
  groups: ShowcaseGroup[]
}>()

const emit = defineEmits<{
  select: [path: string]
}>()

const settingsStore = useSettingsStore()
const isDarkTheme = computed(() => settingsStore.isDark || settingsStore.sideTheme === 'theme-dark')
</script>

<style scoped lang="scss">
.showcase-board {
  display: grid;
  gap: 20px;
  padding: 26px;
  border: 1px solid rgba(32, 60, 118, 0.08);
  border-radius: 32px;
  background:
    radial-gradient(circle at top left, rgba(86, 125, 255, 0.06), transparent 24%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(248, 250, 255, 0.94));
  box-shadow: 0 24px 60px rgba(16, 34, 71, 0.08);
  backdrop-filter: blur(12px);
}

.showcase-board.is-dark {
  border-color: rgba(154, 106, 120, 0.18);
  background:
    radial-gradient(circle at top left, rgba(196, 107, 127, 0.16), transparent 24%),
    radial-gradient(circle at top right, rgba(214, 132, 67, 0.08), transparent 22%),
    linear-gradient(180deg, rgba(24, 17, 21, 0.96), rgba(14, 10, 13, 0.96));
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.32);
}

.showcase-board__head {
  display: grid;
  gap: 8px;
  max-width: 720px;
}

.showcase-board__eyebrow {
  width: fit-content;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(52, 92, 255, 0.1);
  color: #345cff;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.1em;
}

.showcase-board__head h2,
.showcase-board__head p {
  margin: 0;
}

.showcase-board__head h2 {
  color: #102245;
  font-size: 30px;
  line-height: 1.12;
  letter-spacing: -0.03em;
}

.showcase-board__head p {
  color: #5d6d86;
  font-size: 15px;
  line-height: 1.72;
}

.showcase-board.is-dark .showcase-board__eyebrow {
  background: rgba(196, 107, 127, 0.16);
  color: #f3c7d3;
}

.showcase-board.is-dark .showcase-board__head h2 {
  color: #f6f8ff;
}

.showcase-board.is-dark .showcase-board__head p {
  color: #a9afc5;
}

.showcase-board__grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
  align-items: start;
}

@media (max-width: 720px) {
  .showcase-board {
    padding: 16px;
    border-radius: 24px;
  }

  .showcase-board__head h2 {
    font-size: 24px;
  }
}
</style>
