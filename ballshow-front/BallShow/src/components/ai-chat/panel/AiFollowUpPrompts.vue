<template>
  <div v-if="normalizedPrompts.length" class="ai-follow-up" :class="{ 'is-dark': isDark }">
    <p class="ai-follow-up-label">你还可以继续体验：</p>
    <div class="ai-follow-up-buttons">
      <button
        v-for="(prompt, idx) in normalizedPrompts"
        :key="idx"
        class="ai-follow-up-btn"
        @click="$emit('select', stripMarkdownSyntax(prompt))"
      >
        <span v-html="renderInlineMarkdown(prompt)" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  renderInlineMarkdown,
  stripMarkdownSyntax
} from '../support/markdownSupport.js'
import { normalizeFollowUpPrompts } from '../support/assistantDisplayNormalization.js'

const props = defineProps({
  prompts: { type: Array, default: () => [] },
  isDark: { type: Boolean, default: false }
})

defineEmits(['select'])

const normalizedPrompts = computed(() => normalizeFollowUpPrompts(props.prompts))
</script>

<style scoped>
.ai-follow-up {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 6px 0 2px;
}

.ai-follow-up-label {
  margin: 0;
  font-size: 12px;
  color: #6b7d97;
  font-weight: 600;
}

.ai-follow-up-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ai-follow-up-btn {
  display: inline-flex;
  align-items: center;
  padding: 7px 14px;
  border: 1px solid rgba(37, 99, 235, 0.18);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.86);
  color: #224f99;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.18s ease, background-color 0.18s ease, color 0.18s ease, transform 0.18s ease;
}

.ai-follow-up-btn:hover {
  transform: translateY(-1px);
  background: #2d5ea8;
  color: #fff;
  border-color: #2d5ea8;
}

.ai-follow-up-btn:active {
  transform: scale(0.98);
}

.ai-follow-up.is-dark .ai-follow-up-label {
  color: #b4b4bb;
}

.ai-follow-up.is-dark .ai-follow-up-btn {
  border-color: rgba(248, 113, 113, 0.18);
  background: linear-gradient(180deg, rgba(24, 12, 16, 0.98), rgba(12, 8, 10, 0.98));
  color: #fecaca;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.03),
    0 10px 22px rgba(0, 0, 0, 0.18);
}

.ai-follow-up.is-dark .ai-follow-up-btn:hover {
  background: linear-gradient(180deg, #c43c4e, #8d2531);
  color: #fff7f7;
  border-color: rgba(248, 113, 113, 0.28);
}
</style>
