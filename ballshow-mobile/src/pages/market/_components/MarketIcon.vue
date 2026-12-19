<script setup lang="ts">
import { computed } from 'vue'
import AppMaskIcon from '../../../components/icon/AppMaskIcon.vue'

type MarketIconName =
  | 'search'
  | 'publish'
  | 'verify'
  | 'trade'
  | 'favorite'
  | 'share'
  | 'shield'
  | 'clean'
  | 'ship'
  | 'bars'
  | 'heart-outline'
  | 'arrow-right'
  | 'back'
  | 'stamp'
  | 'scan'
  | 'tag'
  | 'insole'
  | 'midsole'
  | 'zoom'

const props = defineProps<{
  name: MarketIconName
}>()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const ICON_SOURCES: Record<MarketIconName, string> = {
  search: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="6.5" stroke-width="1.8"/><path d="M16 16l4 4" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  publish: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 7v10M7 12h10" stroke-width="1.8" stroke-linecap="round"/><rect x="4.5" y="4.5" width="15" height="15" rx="4" stroke-width="1.8"/></svg>`),
  verify: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l7 3v5c0 4.4-3 8.3-7 10-4-1.7-7-5.6-7-10V6l7-3Z" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="m9.5 12.2 1.7 1.7 3.7-3.7" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  trade: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 8h16M4 16h16" stroke-width="1.8" stroke-linecap="round"/><path d="m15 5 3 3-3 3M9 19l-3-3 3-3" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  favorite: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.5A4 4 0 0 1 19 11c0 4.6-7 9-7 9Z" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  share: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="18" cy="5" r="2.2" stroke-width="1.8"/><circle cx="6" cy="12" r="2.2" stroke-width="1.8"/><circle cx="18" cy="19" r="2.2" stroke-width="1.8"/><path d="M8 11l7.7-4.4M8 13l7.7 4.4" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  shield: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l7 3v5c0 4.4-3 8.3-7 10-4-1.7-7-5.6-7-10V6l7-3Z" stroke-width="1.8" stroke-linejoin="round"/><path d="m9.5 12.2 1.7 1.7 3.7-3.7" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  clean: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 12h10M9 8h6M10 16h4" stroke-width="1.8" stroke-linecap="round"/><rect x="5" y="4" width="14" height="16" rx="4" stroke-width="1.8"/></svg>`),
  ship: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 8h16M8 12h8M10 16h4" stroke-width="1.8" stroke-linecap="round"/><rect x="3" y="5" width="18" height="14" rx="3" stroke-width="1.8"/></svg>`),
  bars: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 18V9m7 9V6m7 12v-4" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  'heart-outline': svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 20.2 4.8 13.5a4.6 4.6 0 0 1 6.5-6.5L12 7.7l.7-.7a4.6 4.6 0 0 1 6.5 6.5L12 20.2Z" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  'arrow-right': svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 12h10M12 7l5 5-5 5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  back: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M15 18l-6-6 6-6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  stamp: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l7 3v6c0 4.2-2.9 8-7 9-4.1-1-7-4.8-7-9V6l7-3z" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  scan: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 9V6a2 2 0 0 1 2-2h3M20 9V6a2 2 0 0 0-2-2h-3M4 15v3a2 2 0 0 0 2 2h3M20 15v3a2 2 0 0 1-2 2h-3" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="3" stroke-width="1.8"/></svg>`),
  tag: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 11V5h8l8 8-7 7-8-8Z" stroke-width="1.8" stroke-linejoin="round"/><circle cx="9" cy="9" r="1.5" stroke-width="1.8"/></svg>`),
  insole: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6 18c3-8 6-12 10-12 1.7 0 2 1.6 2 3.2C18 13 14.8 18 9 18H6z" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 13h5M7 16h3" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  midsole: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 15h16M6 11h12M8 7h8" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  zoom: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="10.5" cy="10.5" r="5.5" stroke-width="1.8"/><path d="M15 15l5 5" stroke-width="1.8" stroke-linecap="round"/></svg>`)
}

const iconSrc = computed(() => ICON_SOURCES[props.name])
</script>

<template>
  <AppMaskIcon class="market-icon" :src="iconSrc" aria-hidden="true" />
</template>

<style scoped lang="scss">
.market-icon {
  display: block;
  width: 1em;
  height: 1em;
  flex: none;
}
</style>
