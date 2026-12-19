<template>
  <nav aria-label="剪辑流程" class="pipeline-step-bar">
    <ol>
      <li v-for="(step, index) in steps" :key="step.key">
        <button type="button" :disabled="busy || index > maxReached" :aria-current="index === current ? 'step' : undefined"
          @click="emit('go', index)">
          <span class="step-dot" aria-hidden="true">
            <el-icon v-if="index < current"><Check /></el-icon>
            <template v-else>{{ index + 1 }}</template>
          </span>
          <span>{{ step.label }}</span>
        </button>
      </li>
    </ol>
  </nav>
</template>

<script setup>
import { Check } from '@element-plus/icons-vue'

defineProps({
  steps: { type: Array, required: true },
  current: { type: Number, required: true },
  maxReached: { type: Number, required: true },
  busy: Boolean
})

const emit = defineEmits(['go'])
</script>

<style scoped lang="scss" src="./styles/step-bar.scss"></style>
