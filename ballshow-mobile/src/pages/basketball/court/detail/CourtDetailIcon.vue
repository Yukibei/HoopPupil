<script setup lang="ts">
import AppMaskIcon from '../../../../components/icon/AppMaskIcon.vue'

const props = defineProps<{
  name:
    | 'fire'
    | 'location'
    | 'star'
    | 'floor'
    | 'light'
    | 'shower'
    | 'parking'
    | 'cool'
    | 'crowd'
    | 'court'
}>()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const iconSrcMap = {
  fire: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12.2 4.5c1.8 2 2.6 3.7 2.6 5.2 0 1.4-.6 2.7-1.8 3.8-.2-2.1-1.2-3.8-2.8-5.1-2 1.9-3 4-3 6.1 0 2.8 2.2 4.9 5 4.9 2.9 0 5.1-2.1 5.1-5 0-3.2-1.8-6.2-5.1-9.9Z" stroke-width="1.8" stroke-linejoin="round"/></svg>`),
  location: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 20c3.2-3.6 4.8-6.3 4.8-8.3A4.8 4.8 0 1 0 7.2 11.7c0 2 1.6 4.7 4.8 8.3Z" stroke-width="1.8"/><circle cx="12" cy="11.4" r="1.8" fill="currentColor" stroke="none"/></svg>`),
  star: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m12 4.8 2.1 4.4 4.8.7-3.4 3.4.8 4.9-4.3-2.4-4.3 2.4.8-4.9-3.4-3.4 4.8-.7L12 4.8Z" stroke-width="1.8" stroke-linejoin="round"/></svg>`),
  floor: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="4.8" y="6" width="14.4" height="12" rx="2.4" stroke-width="1.8"/><path d="M8.8 6v12M12 6v12M15.2 6v12" stroke-width="1.4"/></svg>`),
  light: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5.5v2.2M6.8 7.6l1.6 1.6M17.2 7.6l-1.6 1.6" stroke-width="1.8" stroke-linecap="round"/><path d="M8.4 13a3.6 3.6 0 1 1 7.2 0c0 1.4-.8 2.3-1.7 3.1-.5.4-.7.8-.8 1.3h-2.2c-.1-.5-.3-.9-.8-1.3-.9-.8-1.7-1.7-1.7-3.1Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M10.4 19h3.2" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  shower: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 8.2a3 3 0 0 1 6 0v2.1" stroke-width="1.8" stroke-linecap="round"/><path d="M6.2 10.5h9.2" stroke-width="1.8" stroke-linecap="round"/><path d="M9 13.4v1.3M12 13.4v2.1M15 13.4v1.3" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  parking: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="5.2" y="4.8" width="13.6" height="14.4" rx="2.8" stroke-width="1.8"/><path d="M10 17V7.8h3.2a2.2 2.2 0 1 1 0 4.4H10" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  cool: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5.2v13.6M6.4 8.4l11.2 7.2M17.6 8.4 6.4 15.6" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>`),
  crowd: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="9" cy="9" r="2.4" stroke-width="1.8"/><circle cx="15.4" cy="10.4" r="1.9" stroke-width="1.8"/><path d="M5.6 17.4a3.7 3.7 0 0 1 6.8 0M12.8 17.4a3 3 0 0 1 5.4 0" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  court: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="4.8" y="5.2" width="14.4" height="13.6" rx="2.8" stroke-width="1.8"/><path d="M12 5.2v13.6M12 9.2a3.2 3.2 0 1 0 0 5.6" stroke-width="1.8"/></svg>`)
} as const
</script>

<template>
  <AppMaskIcon class="court-detail-icon" :src="iconSrcMap[props.name]" aria-hidden="true" />
</template>

<style scoped lang="scss">
.court-detail-icon {
  display: block;
  width: 1em;
  height: 1em;
  color: inherit;
  flex: none;
}
</style>
