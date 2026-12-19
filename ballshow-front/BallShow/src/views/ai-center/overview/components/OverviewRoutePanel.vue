<template>
  <section class="scene-panel" :class="{ 'is-dark': isDarkTheme }">
    <div class="section-head">
      <span>能力联动版图</span>
      <p>把识别、研判、生成和传播排成一张能点击的产品地图，而不是再堆一组说明型卡片。</p>
    </div>

    <OverviewSceneMap
      v-if="featuredScene"
      :scene="featuredScene"
      @select="emit('select', $event)"
    />

    <div class="scene-grid">
      <OverviewSceneCard
        v-for="scene in regularScenes"
        :key="scene.title"
        :scene="scene"
        @select="emit('select', $event)"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import useSettingsStore from '@/store/modules/settings'
import OverviewSceneCard from './OverviewSceneCard.vue'
import OverviewSceneMap from './OverviewSceneMap.vue'
import type { OverviewScene } from '../overviewContent'

const props = defineProps<{
  scenes: OverviewScene[]
}>()

const emit = defineEmits<{
  select: [path: string]
}>()

const settingsStore = useSettingsStore()
const isDarkTheme = computed(() => settingsStore.isDark || settingsStore.sideTheme === 'theme-dark')

const featuredScene = computed(() => props.scenes.find((scene) => scene.featured) ?? props.scenes[0])

const regularScenes = computed(() =>
  props.scenes.filter((scene) => scene !== featuredScene.value)
)
</script>

<style scoped lang="scss">
.scene-panel {
  display: grid;
  gap: 18px;
  padding: 24px;
  border: 1px solid rgba(32, 60, 118, 0.08);
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 24px 60px rgba(16, 34, 71, 0.08);
  backdrop-filter: blur(12px);
}

.scene-panel.is-dark {
  border-color: rgba(255, 77, 77, 0.14);
  background: linear-gradient(180deg, rgba(20, 20, 26, 0.96), rgba(10, 10, 12, 0.96));
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
}

.section-head {
  display: grid;
  gap: 6px;
}

.section-head span {
  margin: 0;
  color: #112447;
  font-size: 20px;
  font-weight: 800;
}

.section-head p {
  margin: 0;
  color: #5d6d86;
  line-height: 1.72;
}

.scene-panel.is-dark .section-head span {
  color: #fff4f4;
}

.scene-panel.is-dark .section-head p {
  color: #a8a8ae;
}

.scene-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

@media (max-width: 1180px) {
  .scene-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .scene-panel {
    padding: 14px;
  }
}
</style>
