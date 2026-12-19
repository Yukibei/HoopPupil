<script setup lang="ts">
import AppMaskIcon from '../../../components/icon/AppMaskIcon.vue'

const props = defineProps<{
  name:
    | 'back'
    | 'phone'
    | 'more'
    | 'camera'
    | 'album'
    | 'mic'
    | 'send'
    | 'arrow'
    | 'mute'
    | 'layers'
    | 'search'
    | 'video'
    | 'close'
    | 'minus'
    | 'accept'
    | 'hangup'
    | 'bot'
    | 'analytics'
    | 'chat'
    | 'plus'
}>()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const iconMaskMap = {
  back: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M15 19 8 12l7-7" stroke="#000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  phone: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.52 19.52 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72l.35 2.84a2 2 0 0 1-.57 1.72l-1.9 1.9a16 16 0 0 0 6 6l1.9-1.9a2 2 0 0 1 1.72-.57l2.84.35A2 2 0 0 1 22 16.92z" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  more: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="6" r="1.5" fill="#000"/><circle cx="12" cy="12" r="1.5" fill="#000"/><circle cx="12" cy="18" r="1.5" fill="#000"/></svg>`),
  camera: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="13" r="4" stroke="#000" stroke-width="1.6"/></svg>`),
  album: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="2" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.5" cy="8.5" r="1.5" fill="#000"/><path d="M21 15l-5-5L5 21" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  mic: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 10v2a7 7 0 0 1-14 0v-2" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 19v4M8 23h8" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  send: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M22 2 11 13" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="m22 2-7 20-4-9-9-4 20-7z" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  arrow: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M5 12h14M14 7l5 5-5 5" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  mute: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" fill="none"><path d="M1 1l10 10" stroke="#000" stroke-width="1.3" stroke-linecap="round"/><path d="M9.5 5A3.5 3.5 0 0 0 6 1.5M3 6.5A3.5 3.5 0 0 0 9 8" stroke="#000" stroke-width="1.3" stroke-linecap="round"/></svg>`),
  layers: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M12 2 2 7l10 5 10-5-10-5Z" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/><path d="M2 17l10 5 10-5" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/><path d="M2 12l10 5 10-5" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/></svg>`),
  search: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="#000" stroke-width="1.8"/><path d="m16 16 4 4" stroke="#000" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  video: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="m23 7-7 5 7 5V7z" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><rect x="1" y="5" width="15" height="14" rx="2" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  close: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M18 6 6 18M6 6l12 12" stroke="#000" stroke-width="2" stroke-linecap="round"/></svg>`),
  minus: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M5 12h14" stroke="#000" stroke-width="2" stroke-linecap="round"/></svg>`),
  accept: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.52 19.52 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72l.35 2.84a2 2 0 0 1-.57 1.72l-1.9 1.9a16 16 0 0 0 6 6l1.9-1.9a2 2 0 0 1 1.72-.57l2.84.35A2 2 0 0 1 22 16.92z" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  hangup: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M4 15c4.5-4 11.5-4 16 0" stroke="#000" stroke-width="2" stroke-linecap="round"/><path d="m7 13-3 3m13-3 3 3" stroke="#000" stroke-width="2" stroke-linecap="round"/></svg>`),
  bot: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><rect x="5" y="7" width="14" height="11" rx="3" stroke="#000" stroke-width="1.8"/><path d="M12 4v3M8.5 12h.01M15.5 12h.01" stroke="#000" stroke-width="1.8" stroke-linecap="round"/><path d="M9 15.5h6" stroke="#000" stroke-width="1.8" stroke-linecap="round"/></svg>`),
  analytics: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M4.5 18.5h15" stroke="#000" stroke-width="1.8" stroke-linecap="round"/><rect x="6.2" y="11.2" width="2.8" height="5.6" rx="1.1" fill="#000"/><rect x="10.7" y="8.2" width="2.8" height="8.6" rx="1.1" fill="#000" opacity=".82"/><rect x="15.2" y="5.2" width="2.8" height="11.6" rx="1.1" fill="#000" opacity=".62"/></svg>`),
  plus: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="#000" stroke-width="2" stroke-linecap="round"/></svg>`),
  chat: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="M6 7.2A2.2 2.2 0 0 1 8.2 5h7.6A2.2 2.2 0 0 1 18 7.2v4.7A2.2 2.2 0 0 1 15.8 14H12l-4 4v-4H8.2A2.2 2.2 0 0 1 6 11.8V7.2Z" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`)
} as const

</script>

<template>
  <AppMaskIcon class="message-inline-icon" :src="iconMaskMap[props.name]" />
</template>

<style scoped lang="scss">
.message-inline-icon {
  display: block;
  width: 1em;
  height: 1em;
  flex: none;
  color: currentColor;
}
</style>
