<script setup lang="ts">
import AppMaskIcon from '../../../components/icon/AppMaskIcon.vue'

const props = defineProps<{
  name:
    | 'avatar'
    | 'pose'
    | 'reid'
    | 'clip'
    | 'scout'
    | 'report'
    | 'history'
    | 'template'
    | 'advice'
    | 'message'
    | 'train'
    | 'arrow'
}>()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const iconSrcMap = {
  avatar: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="8" r="3.2" stroke-width="1.8"/><path d="M6.8 18.4a5.2 5.2 0 0 1 10.4 0" stroke-width="1.8" stroke-linecap="round"/><path d="M18.2 7.2 19.3 8.3 21.2 6.4" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  pose: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="5.5" r="2.2" stroke-width="1.8"/><path d="M12 8v5.2M12 10.2l-4 2.5M12 10.2l4 2.5M12 13.2l-3.2 5M12 13.2l3.2 5" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  reid: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="10" cy="10" r="4.5" stroke-width="1.8"/><path d="M13.3 13.3 19 19" stroke-width="1.8" stroke-linecap="round"/><path d="M8.4 10h3.2M10 8.4v3.2" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  clip: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="5" y="6" width="14" height="12" rx="2.4" stroke-width="1.8"/><path d="m10 9.2 5 2.8-5 2.8V9.2Z" fill="currentColor" stroke="none"/></svg>`),
  scout: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6 18.5h12" stroke-width="1.8" stroke-linecap="round"/><rect x="6.5" y="11.5" width="2.6" height="5" rx="1.1" fill="currentColor" stroke="none"/><rect x="10.7" y="8.2" width="2.6" height="8.3" rx="1.1" fill="currentColor" opacity=".8" stroke="none"/><rect x="14.9" y="5.5" width="2.6" height="11" rx="1.1" fill="currentColor" opacity=".55" stroke="none"/></svg>`),
  report: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 4.8h7.8L18 8v10a1.8 1.8 0 0 1-1.8 1.8H8.8A1.8 1.8 0 0 1 7 18V4.8Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M14.8 4.8V8H18" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 12h5M10 15h5" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  history: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5.8 12a6.2 6.2 0 1 0 2-4.6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.8 6.8v3.6h3.6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 8.8V12l2.2 1.6" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  template: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="5" y="5.2" width="14" height="13.6" rx="2.4" stroke-width="1.8"/><path d="M9 9h6M9 12h6M9 15h3.4" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  advice: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8.2 9.6a3.8 3.8 0 1 1 7.6 0c0 1.4-.6 2.2-1.7 3.1-.9.7-1.4 1.3-1.4 2.3" stroke-width="1.8" stroke-linecap="round"/><path d="M10 18.5h4" stroke-width="1.8" stroke-linecap="round"/><path d="M10.6 21h2.8" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  message: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6.2 7.6A2.6 2.6 0 0 1 8.8 5h6.4a2.6 2.6 0 0 1 2.6 2.6v4.8A2.6 2.6 0 0 1 15.2 15H12l-3.7 3v-3H8.8a2.6 2.6 0 0 1-2.6-2.6V7.6Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.4 9.6h5.2M9.4 12.1h3.4" stroke-width="1.8" stroke-linecap="round"/><circle cx="17.7" cy="7.1" r="1.5" fill="currentColor" stroke="none"/></svg>`),
  train: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="6.2" stroke-width="1.8"/><path d="M12 5.8v12.4M5.8 12h12.4" stroke-width="1.8" stroke-linecap="round"/><path d="M7.7 7.7c2.3 2.1 6.3 2.1 8.6 0M7.7 16.3c2.3-2.1 6.3-2.1 8.6 0" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  arrow: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8.5 6.5 15 12l-6.5 5.5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`)
} as const
</script>

<template>
  <AppMaskIcon
    class="ai-workbench-icon"
    :src="iconSrcMap[props.name]"
  />
</template>

<style scoped lang="scss">
.ai-workbench-icon {
  display: block;
  width: 1em;
  height: 1em;
  color: currentColor;
  flex: none;
}
</style>
