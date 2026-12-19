<script setup lang="ts">
import AppMaskIcon from '../../../components/icon/AppMaskIcon.vue'

const props = defineProps<{
  name: 'bell' | 'search' | 'stats' | 'ranking' | 'court' | 'shop' | 'event' | 'arrow' | 'back' | 'grid'
}>()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const iconSrcMap = {
  bell: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8.5 17.2h7c.8 0 1.3-.8.9-1.5l-1-1.7v-3a3.4 3.4 0 0 0-6.8 0v3l-1 1.7c-.4.7.1 1.5.9 1.5Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M10.3 19a1.9 1.9 0 0 0 3.4 0" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  search: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="10.5" cy="10.5" r="4.8" stroke-width="1.8"/><path d="M14.1 14.1 18.8 18.8" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  stats: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5.5 18.5h13" stroke-width="1.8" stroke-linecap="round"/><rect x="6.2" y="11.6" width="2.8" height="5.2" rx="1.1" fill="currentColor" stroke="none"/><rect x="10.6" y="8.3" width="2.8" height="8.5" rx="1.1" fill="currentColor" opacity=".82" stroke="none"/><rect x="15" y="5.4" width="2.8" height="11.4" rx="1.1" fill="currentColor" opacity=".58" stroke="none"/></svg>`),
  ranking: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7.2 7.8 9 4.8l3 2.2 3-2.2 1.8 3" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 9.2h8.1l-1 7.3a2 2 0 0 1-2 1.7h-2.2a2 2 0 0 1-2-1.7L8 9.2Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 11.4v2.8" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  court: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="4.8" y="5.2" width="14.4" height="13.6" rx="2.8" stroke-width="1.8"/><path d="M12 5.2v13.6M12 9.2a3.2 3.2 0 1 0 0 5.6" stroke-width="1.8"/></svg>`),
  shop: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8.2 8.4V7.6a3.8 3.8 0 1 1 7.6 0v.8" stroke-width="1.8" stroke-linecap="round"/><path d="M6.5 8.4h11l-.8 9.4a1.8 1.8 0 0 1-1.8 1.6H9.1a1.8 1.8 0 0 1-1.8-1.6l-.8-9.4Z" stroke-width="1.8" stroke-linejoin="round"/></svg>`),
  event: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="5" y="6.2" width="14" height="12.8" rx="2.4" stroke-width="1.8"/><path d="M8.5 4.8v2.8M15.5 4.8v2.8M5 10h14" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="14.1" r="1.6" fill="currentColor" stroke="none"/></svg>`),
  grid: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><rect x="5" y="5" width="5.2" height="5.2" rx="1.2" fill="currentColor"/><rect x="13.8" y="5" width="5.2" height="5.2" rx="1.2" fill="currentColor" opacity=".78"/><rect x="5" y="13.8" width="5.2" height="5.2" rx="1.2" fill="currentColor" opacity=".78"/><rect x="13.8" y="13.8" width="5.2" height="5.2" rx="1.2" fill="currentColor"/></svg>`),
  back: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M15.5 6.5 9 12l6.5 5.5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  arrow: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8.5 6.5 15 12l-6.5 5.5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`)
} as const

</script>

<template>
  <AppMaskIcon class="basketball-hub-icon" :src="iconSrcMap[props.name]" />
</template>

<style scoped lang="scss">
.basketball-hub-icon {
  display: block;
  width: 1em;
  height: 1em;
  color: inherit;
  flex: none;
}
</style>
