<script setup lang="ts">
import AppMaskIcon from '../../components/icon/AppMaskIcon.vue'

const props = defineProps<{
  name: 'search' | 'comment' | 'like'
}>()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const iconSrcMap = {
  search: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="7" stroke-width="2"/><path d="M16 16l4.5 4.5" stroke-width="2" stroke-linecap="round"/></svg>`),
  comment: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M2 4.5C2 3.12 3.12 2 4.5 2h7C12.88 2 14 3.12 14 4.5v5c0 1.38-1.12 2.5-2.5 2.5H6l-3 2v-2h-.5C1.67 12 1 11.33 1 10.5V4.5Z" stroke-width="1.2" stroke-linejoin="round"/></svg>`),
  like: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor"><path d="M8 14s-5.5-3.5-5.5-7A3.5 3.5 0 018 4a3.5 3.5 0 015.5 3c0 3.5-5.5 7-5.5 7z"/></svg>`)
} as const
</script>

<template>
  <AppMaskIcon class="news-icon" :src="iconSrcMap[props.name]" aria-hidden="true" />
</template>

<style scoped lang="scss">
.news-icon {
  display: block;
  width: 1em;
  height: 1em;
  color: inherit;
  flex: none;
}
</style>
