<script setup lang="ts">
import AppMaskIcon from '../../../components/icon/AppMaskIcon.vue'

const props = defineProps<{
  name: 'message' | 'settings' | 'verified' | 'play' | 'edit' | 'post' | 'favorite' | 'order' | 'community' | 'help' | 'feedback' | 'share' | 'logout' | 'arrow' | 'user' | 'phone' | 'lock' | 'bell' | 'clock' | 'alert' | 'info' | 'plus' | 'camera'
}>()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const iconSrcMap = {
  message: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5.2 8.4A3.2 3.2 0 0 1 8.4 5.2h7.2a3.2 3.2 0 0 1 3.2 3.2v4a3.2 3.2 0 0 1-3.2 3.2h-3.1L8 19.2v-3.6H8.4a3.2 3.2 0 0 1-3.2-3.2v-4Z" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.3" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="14.7" cy="10.5" r="1" fill="currentColor" stroke="none"/></svg>`),
  settings: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="2.7" stroke-width="1.9"/><path d="M12 4.8v2.1" stroke-width="1.9" stroke-linecap="round"/><path d="M12 17.1v2.1" stroke-width="1.9" stroke-linecap="round"/><path d="M19.2 12h-2.1" stroke-width="1.9" stroke-linecap="round"/><path d="M6.9 12H4.8" stroke-width="1.9" stroke-linecap="round"/><path d="m17.1 6.9-1.5 1.5" stroke-width="1.9" stroke-linecap="round"/><path d="m8.4 15.6-1.5 1.5" stroke-width="1.9" stroke-linecap="round"/><path d="m17.1 17.1-1.5-1.5" stroke-width="1.9" stroke-linecap="round"/><path d="M8.4 8.4 6.9 6.9" stroke-width="1.9" stroke-linecap="round"/></svg>`),
  verified: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m8.7 12 2.1 2.1 4.6-4.6" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 4.8 14 6l2.4-.1 1 2.1 1.9 1.4-.8 2.2.8 2.2-1.9 1.4-1 2.1-2.4-.1-2 1.2-2-1.2-2.4.1-1-2.1-1.9-1.4.8-2.2-.8-2.2L6 8l1-2.1 2.4.1 2-1.2Z" stroke-width="1.7" stroke-linejoin="round"/></svg>`),
  play: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M9 7.8v8.4a.8.8 0 0 0 1.2.7l6.5-4.2a.8.8 0 0 0 0-1.4l-6.5-4.2a.8.8 0 0 0-1.2.7Z" fill="currentColor"/></svg>`),
  edit: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6.8 15.9 15.6 7a1.5 1.5 0 0 1 2.1 2.1L8.8 18H6.5v-2.1Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M13.8 8.8 16 11" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  post: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="5.2" y="4.8" width="13.6" height="14.4" rx="2.8" stroke-width="1.8"/><path d="M8.7 9h6.6M8.7 12h6.6M8.7 15h4.1" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  favorite: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 18.3s-5.8-3.6-7.1-6.9A4 4 0 0 1 12 7.2a4 4 0 0 1 7.1 4.2c-1.3 3.3-7.1 6.9-7.1 6.9Z" stroke-width="1.8" stroke-linejoin="round"/></svg>`),
  order: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8.2 8.3V7.5a3.8 3.8 0 1 1 7.6 0v.8" stroke-width="1.8" stroke-linecap="round"/><path d="M6.2 8.3h11.6l-.9 9.3a1.8 1.8 0 0 1-1.8 1.6H9.1a1.8 1.8 0 0 1-1.8-1.6l-.9-9.3Z" stroke-width="1.8" stroke-linejoin="round"/></svg>`),
  community: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="8.2" cy="9" r="2.7" stroke-width="1.7"/><circle cx="15.8" cy="9.5" r="2.2" stroke-width="1.7"/><path d="M4.8 18.3c.8-2.5 2.8-3.9 5.4-3.9s4.6 1.4 5.4 3.9" stroke-width="1.7" stroke-linecap="round"/><path d="M14.1 18.1c.5-1.6 1.7-2.6 3.5-2.6.9 0 1.7.2 2.3.7" stroke-width="1.7" stroke-linecap="round"/></svg>`),
  share: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="17.8" cy="5.6" r="2.3" stroke-width="1.7"/><circle cx="6.4" cy="12" r="2.3" stroke-width="1.7"/><circle cx="17.8" cy="18.4" r="2.3" stroke-width="1.7"/><path d="M8.5 11 15.5 7M8.5 13l7 4" stroke-width="1.7" stroke-linecap="round"/></svg>`),
  help: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="8" stroke-width="1.8"/><path d="M9.9 9.4a2.4 2.4 0 1 1 3.4 2.2c-.8.4-1.3 1-1.3 1.8" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="16.4" r="1" fill="currentColor" stroke="none"/></svg>`),
  feedback: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6.5 6.2h11a1.7 1.7 0 0 1 1.7 1.7v6.8a1.7 1.7 0 0 1-1.7 1.7H12l-3.8 3v-3H6.5a1.7 1.7 0 0 1-1.7-1.7V7.9a1.7 1.7 0 0 1 1.7-1.7Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.9 10.1h6.2M8.9 13.1h4.1" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  user: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="8.4" r="3.8" stroke-width="1.8"/><path d="M4.8 20c1.2-3.8 3.9-5.9 7.2-5.9s6 2.1 7.2 5.9" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  phone: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="6" y="4.8" width="12" height="14.4" rx="2.6" stroke-width="1.8"/><path d="M9 2.8v4M15 2.8v4" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  lock: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="6.4" y="10.2" width="11.2" height="8" rx="2.2" stroke-width="1.8"/><path d="M8.8 10.2V8a3.2 3.2 0 0 1 6.4 0v2.2" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  bell: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 4.6a5.2 5.2 0 0 0-5.2 5.2v3.5L5 16.2h14l-1.8-2.9V9.8A5.2 5.2 0 0 0 12 4.6Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M10.3 16.2v.6a1.7 1.7 0 0 0 3.4 0v-.6" stroke-width="1.8"/></svg>`),
  clock: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="7.2" stroke-width="1.8"/><path d="M12 8.3v3.6l2.4 2.4" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  alert: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="7.2" stroke-width="1.8"/><path d="M12 8.4v4.8" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="16.3" r="1" fill="currentColor" stroke="none"/></svg>`),
  info: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="7.2" stroke-width="1.8"/><path d="M12 10.8v4.6" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="8" r="1" fill="currentColor" stroke="none"/></svg>`),
  plus: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 5v14M5 12h14" stroke-width="2.2" stroke-linecap="round"/></svg>`),
  camera: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7.8 6.2 9 4h6l1.2 2.2h2A2.8 2.8 0 0 1 21 9v7.2a2.8 2.8 0 0 1-2.8 2.8H5.8A2.8 2.8 0 0 1 3 16.2V9a2.8 2.8 0 0 1 2.8-2.8h2Z" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.2" stroke-width="1.8"/></svg>`),
  logout: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M10 5.5H7.8A2.3 2.3 0 0 0 5.5 7.8v8.4a2.3 2.3 0 0 0 2.3 2.3H10" stroke-width="1.8" stroke-linecap="round"/><path d="M13.2 8.3 17.1 12l-3.9 3.7" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.7 12h7.2" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  arrow: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 6.5 15.2 12 9 17.5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`)
} as const

</script>

<template>
  <AppMaskIcon class="mine-center-icon" :src="iconSrcMap[props.name]" />
</template>

<style scoped lang="scss">
.mine-center-icon {
  display: block;
  width: 1em;
  height: 1em;
  color: inherit;
  flex: none;
}
</style>
