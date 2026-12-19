<script setup lang="ts">
import { computed } from 'vue'
import AppMaskIcon from '../../../components/icon/AppMaskIcon.vue'

type PoseLabIconName = 'back' | 'grid' | 'spark' | 'camera' | 'joint' | 'report' | 'match' | 'train' | 'arrow'

const props = defineProps<{
  name: PoseLabIconName
}>()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const ICON_SOURCES: Record<PoseLabIconName, string> = {
  back: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14.8 6.5 8.5 12l6.3 5.5" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  grid: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="5.2" y="5.2" width="5.5" height="5.5" rx="1.6" stroke-width="1.8"/><rect x="13.3" y="5.2" width="5.5" height="5.5" rx="1.6" stroke-width="1.8"/><rect x="5.2" y="13.3" width="5.5" height="5.5" rx="1.6" stroke-width="1.8"/><rect x="13.3" y="13.3" width="5.5" height="5.5" rx="1.6" stroke-width="1.8"/></svg>`),
  spark: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="m12 4.8 1.7 4.2 4.5 1.4-4.5 1.4L12 16l-1.7-4.2-4.5-1.4 4.5-1.4L12 4.8Z"/><path d="M18.3 16.6 19 18l1.4.7-1.4.7-.7 1.4-.7-1.4-1.4-.7 1.4-.7.7-1.4Z" opacity=".6"/></svg>`),
  camera: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8.3 7.2 9.4 5.5h5.2l1.1 1.7h1.9a2.2 2.2 0 0 1 2.2 2.2v7.4a2.2 2.2 0 0 1-2.2 2.2H6.4a2.2 2.2 0 0 1-2.2-2.2V9.4a2.2 2.2 0 0 1 2.2-2.2h1.9Z" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12.2" r="3.2" stroke-width="1.8"/></svg>`),
  joint: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="8" cy="8" r="2.4" stroke-width="1.8"/><circle cx="16.2" cy="12" r="2.4" stroke-width="1.8"/><circle cx="9.5" cy="17" r="2.1" stroke-width="1.8"/><path d="m9.8 9.4 4.6 1.4M14.2 13.8l-3.1 1.8" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  report: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 4.8h7.8L18 8v10a1.8 1.8 0 0 1-1.8 1.8H8.8A1.8 1.8 0 0 1 7 18V4.8Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M14.8 4.8V8H18" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 12h5M10 15h5" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  match: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="8.3" cy="12" r="4" stroke-width="1.8"/><circle cx="15.7" cy="12" r="4" stroke-width="1.8" opacity=".62"/><path d="M10.9 9.3h2.2M12 8.2v7.6" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  train: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="6.2" r="2.2" stroke-width="1.8"/><path d="M12 8.8v5.2M12 10.6l-4.1 2.5M12 10.6l4.1 2.5M12 14l-3.1 5M12 14l3.1 5" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  arrow: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8.8 6.5 15.2 12l-6.4 5.5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`)
}

const iconSrc = computed(() => ICON_SOURCES[props.name])
</script>

<template>
  <AppMaskIcon class="pose-lab-icon" :src="iconSrc" aria-hidden="true" />
</template>

<style scoped lang="scss">
.pose-lab-icon {
  display: block;
  width: 1em;
  height: 1em;
  flex: none;
}
</style>
