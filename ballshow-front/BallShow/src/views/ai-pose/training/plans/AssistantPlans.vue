<template>
  <section v-if="plans.length" class="assistant-plans">
    <header><h2>我的 AI 训练计划</h2><span>仅保存在此浏览器</span></header>
    <details v-for="(plan, index) in plans" :key="plan" :open="index === 0">
      <summary>{{ plan.split('\n')[0].replace(/[#*]/g, '').slice(0, 48) }}</summary>
      <AiMessageMarkdown :content="plan" :is-dark="false" />
    </details>
  </section>
  <p v-else-if="failed" role="alert">无法读取此浏览器保存的训练计划。</p>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import useUserStore from '@/store/modules/user'
import AiMessageMarkdown from '@/components/ai-chat/panel/AiMessageMarkdown.vue'
import { planRevision, readPlans } from './assistantPlans'

const plans = ref<string[]>([])
const failed = ref(false)
watch([planRevision, () => useUserStore().id], () => {
  try {
    plans.value = readPlans()
    failed.value = false
  } catch {
    plans.value = []
    failed.value = true
  }
}, { immediate: true })
</script>

<style scoped>
.assistant-plans { padding: 22px; background: white; border-radius: 22px; min-width: 0; color: #243749; }
header { display: flex; flex-wrap: wrap; gap: 12px; align-items: baseline; }
h2 { margin: 0; font-size: 20px; }
header span { color: var(--training-muted); font-size: 14px; }
details { margin-top: 16px; border-top: 1px solid var(--training-line); overflow-x: auto; line-height: 1.75; }
summary { cursor: pointer; padding: 12px 0; color: var(--training-deep); font-weight: 600; }
</style>
