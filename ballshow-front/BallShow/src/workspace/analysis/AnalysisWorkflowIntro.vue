<script setup lang="ts">
import { computed } from 'vue'
import { analysisIntros, type AnalysisIntroPage } from './content'
const props = defineProps<{ page: AnalysisIntroPage }>()
const content = computed(() => analysisIntros[props.page])
</script>

<template>
  <section class="analysis-intro" :aria-label="content.english">
    <div class="analysis-intro__copy"><span>{{ content.english }}</span><h2>{{ content.title }}</h2><p>{{ content.description }}</p></div>
    <ol><li v-for="(step, index) in content.steps" :key="step.title"><span>0{{ index + 1 }}</span><strong>{{ step.title }}</strong><small>{{ step.description }}</small></li></ol>
  </section>
</template>

<style scoped>
.analysis-intro { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); align-items: center; gap: 2rem; padding: 1.625rem 1.75rem; border-radius: 1.75rem; background: #3ea2e8; color: #fff; }
.analysis-intro__copy > span { display: inline-flex; align-items: center; gap: .5rem; color: #e0f2ff; font-size: .625rem; letter-spacing: .1em; }
.analysis-intro__copy > span::before { content: ''; width: .375rem; height: .375rem; border-radius: 50%; background: #d2e659; }
.analysis-intro h2 { margin: .625rem 0 .5rem; font-size: clamp(1.375rem, 2vw, 1.875rem); font-weight: 550; letter-spacing: -.03em; line-height: 1.3; }
.analysis-intro p { margin: 0; max-width: 34rem; color: #edf7ff; font-size: .75rem; line-height: 1.8; }
.analysis-intro ol { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; padding: 0; margin: 0; list-style: none; }
.analysis-intro li { display: flex; flex-direction: column; gap: .5rem; border-left: 1px solid rgb(255 255 255 / .26); padding-left: 1rem; min-width: 0; }
.analysis-intro li > span { color: #d2e659; font-size: 1.375rem; font-weight: 300; letter-spacing: -.05em; }
.analysis-intro strong { font-size: .8125rem; font-weight: 550; }
.analysis-intro small { color: #edf7ff; font-size: .625rem; line-height: 1.7; }
@media (max-width: 1180px) { .analysis-intro { gap: 1.25rem; padding: 1.5rem; } .analysis-intro ol { gap: .75rem; } .analysis-intro li { padding-left: .75rem; } }
@media (max-width: 760px) { .analysis-intro { grid-template-columns: minmax(0, 1fr); gap: 1.25rem; padding: 1.25rem; } }
</style>
