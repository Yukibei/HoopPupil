<script setup lang="ts">
import HomeInsightCard from './home-insights/HomeInsightCard.vue'
import type { HomeInsightSection } from './home-insights/homeInsight.types'

defineProps<{ sections: HomeInsightSection[] }>()
const emit = defineEmits<{ refresh: [] }>()
</script>

<template>
  <div class="insight-section">
    <HomeInsightCard v-for="section in sections" :key="section.key" :section="section" @refresh="emit('refresh')" />
  </div>
</template>
