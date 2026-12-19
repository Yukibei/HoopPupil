<script setup lang="ts">
import { computed } from 'vue'
import AppMaskIcon from '../../../components/icon/AppMaskIcon.vue'

const props = defineProps<{
  name: 'news' | 'bell' | 'message' | 'pose' | 'stats' | 'court' | 'market' | 'booking' | 'growth'
}>()

const svgToDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
const fallbackLabel = computed(() => props.name.slice(0, 1).toUpperCase())
const bellIconSrc = svgToDataUri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8.4 17.2h7.2c.8 0 1.3-.8.9-1.5l-1.1-1.8v-3a3.4 3.4 0 1 0-6.8 0v3l-1.1 1.8c-.4.7.1 1.5.9 1.5Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M10.4 19a1.8 1.8 0 0 0 3.2 0" stroke-width="1.8" stroke-linecap="round"/></svg>')
</script>

<template>
  <AppMaskIcon
    v-if="props.name === 'bell'"
    class="home-glyph-icon"
    :src="bellIconSrc"
  />
  <text v-else class="home-glyph-icon home-glyph-icon--fallback">{{ fallbackLabel }}</text>
</template>

<style scoped lang="scss">
.home-glyph-icon {
  display: block;
  color: currentColor;
}

.home-glyph-icon--fallback {
  width: 1em;
  height: 1em;
  font-size: 1em;
  font-weight: 900;
  line-height: 1em;
  text-align: center;
}
</style>
