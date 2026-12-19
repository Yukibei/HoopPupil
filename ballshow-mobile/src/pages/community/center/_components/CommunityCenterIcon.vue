<script setup lang="ts">
import AppMaskIcon from '../../../../components/icon/AppMaskIcon.vue'

const props = defineProps<{
  name: 'search' | 'bell' | 'menu' | 'poll' | 'post' | 'chat'
    | 'favorite' | 'favorite-fill' | 'share' | 'more' | 'verified' | 'bookmark' | 'photo' | 'arrow-forward'
}>()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const iconSrcMap = {
  search: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="10.5" cy="10.5" r="4.8" stroke-width="1.8"/><path d="M14.1 14.1 18.8 18.8" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  bell: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8.4 17.2h7.2c.8 0 1.3-.8.9-1.5l-1.1-1.8v-3a3.4 3.4 0 1 0-6.8 0v3l-1.1 1.8c-.4.7.1 1.5.9 1.5Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M10.4 19a1.8 1.8 0 0 0 3.2 0" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  menu: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6 8h12M6 12h12M10 16h8" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  poll: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5.5 18.5h13" stroke-width="1.8" stroke-linecap="round"/><rect x="6.3" y="11.8" width="2.8" height="5" rx="1.1" fill="currentColor" stroke="none"/><rect x="10.7" y="8.2" width="2.8" height="8.6" rx="1.1" fill="currentColor" opacity=".82" stroke="none"/><rect x="15.1" y="5.6" width="2.8" height="11.2" rx="1.1" fill="currentColor" opacity=".58" stroke="none"/></svg>`),
  post: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="5" y="4.8" width="14" height="14.4" rx="3" stroke-width="1.8"/><path d="M8.6 9.1h6.8M8.6 12.1h6.8M8.6 15.1h4.2" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  favorite: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" stroke-width="1.6" fill="none"/></svg>`),
  'favorite-fill': svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`),
  share: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="18" cy="5" r="2.5" stroke-width="1.6"/><circle cx="6" cy="12" r="2.5" stroke-width="1.6"/><circle cx="18" cy="19" r="2.5" stroke-width="1.6"/><path d="M8.3 10.9l7.4-4.3M8.3 13.1l7.4 4.3" stroke-width="1.6"/></svg>`),
  more: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/></svg>`),
  verified: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M12 2l2.4 3.6 4.3.6-3.1 3.2.7 4.3L12 11.8 7.7 13.7l.7-4.3-3.1-3.2 4.3-.6L12 2z" fill="currentColor"/><path d="M9 12l2 2 4-4" stroke="white" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  bookmark: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18l-6-3-6 3V4z" stroke-width="1.6"/></svg>`),
  photo: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="5" width="18" height="14" rx="3" stroke-width="1.6"/><circle cx="8.5" cy="10" r="1.8" stroke-width="1.4"/><path d="M3 16l4.5-4 3.5 3 4-5 6 6" stroke-width="1.6" stroke-linejoin="round"/></svg>`),
  'arrow-forward': svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12h14M13 6l6 6-6 6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  chat: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 7.4A3.4 3.4 0 0 1 8.4 4h7.2A3.4 3.4 0 0 1 19 7.4v4.4a3.4 3.4 0 0 1-3.4 3.4H11l-4.2 3.6v-3.6H8.4A3.4 3.4 0 0 1 5 11.8V7.4Z" stroke-width="1.9" stroke-linejoin="round"/><path d="M8.8 8.9h6.4M8.8 11.9h4.8" stroke-width="1.9" stroke-linecap="round"/></svg>`)
} as const
</script>

<template>
  <AppMaskIcon
    class="community-center-icon"
    :src="iconSrcMap[props.name]"
  />
</template>

<style scoped lang="scss">
.community-center-icon {
  display: block;
  width: 1em;
  height: 1em;
  color: currentColor;
  flex: none;
}
</style>
