<template>
  <div class="ai-message-markdown" :class="{ 'is-dark': isDark }" v-html="renderedHtml" />
</template>

<script setup>
import { computed } from 'vue'
import { renderChatMarkdown } from '../support/markdownSupport.js'

const props = defineProps({
  content: { type: String, default: '' },
  isDark: { type: Boolean, default: false }
})

const renderedHtml = computed(() => renderChatMarkdown(props.content))
</script>

<style scoped>
.ai-message-markdown {
  font-size: 13px;
  line-height: 1.7;
  word-break: break-word;
}

.ai-message-markdown :deep(*) {
  margin: 0;
}

.ai-message-markdown :deep(p + p),
.ai-message-markdown :deep(p + ul),
.ai-message-markdown :deep(p + ol),
.ai-message-markdown :deep(p + pre),
.ai-message-markdown :deep(ul + p),
.ai-message-markdown :deep(ol + p),
.ai-message-markdown :deep(pre + p),
.ai-message-markdown :deep(blockquote + p),
.ai-message-markdown :deep(h1 + p),
.ai-message-markdown :deep(h2 + p),
.ai-message-markdown :deep(h3 + p),
.ai-message-markdown :deep(h4 + p) {
  margin-top: 10px;
}

.ai-message-markdown :deep(h1),
.ai-message-markdown :deep(h2),
.ai-message-markdown :deep(h3),
.ai-message-markdown :deep(h4) {
  font-size: 14px;
  font-weight: 700;
  line-height: 1.45;
  color: inherit;
}

.ai-message-markdown :deep(ul),
.ai-message-markdown :deep(ol) {
  padding-left: 18px;
}

.ai-message-markdown :deep(li + li) {
  margin-top: 4px;
}

.ai-message-markdown :deep(code) {
  padding: 1px 5px;
  border-radius: 6px;
  background: rgba(15, 23, 42, 0.08);
  font-size: 12px;
}

.ai-message-markdown :deep(pre) {
  overflow-x: auto;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.06);
}

.ai-message-markdown :deep(pre code) {
  padding: 0;
  background: transparent;
}

.ai-message-markdown :deep(.ai-md-table-wrap) {
  overflow-x: auto;
}

.ai-message-markdown :deep(table) {
  width: 100%;
  border-collapse: collapse;
  min-width: 360px;
  font-size: 12px;
}

.ai-message-markdown :deep(th),
.ai-message-markdown :deep(td) {
  padding: 8px 10px;
  text-align: left;
  border: 1px solid rgba(148, 163, 184, 0.18);
  vertical-align: top;
}

.ai-message-markdown :deep(th) {
  font-weight: 700;
  background: rgba(15, 23, 42, 0.05);
}

.ai-message-markdown :deep(blockquote) {
  padding-left: 12px;
  border-left: 3px solid rgba(59, 130, 246, 0.35);
  color: #4b5b74;
}

.ai-message-markdown :deep(a) {
  color: #2563eb;
  text-decoration: underline;
}

.ai-message-markdown.is-dark :deep(code) {
  color: #f4f4f5;
  background: rgba(39, 39, 42, 0.96);
}

.ai-message-markdown.is-dark :deep(pre) {
  border: 1px solid rgba(248, 113, 113, 0.08);
  background: rgba(9, 9, 11, 0.92);
}

.ai-message-markdown.is-dark :deep(th),
.ai-message-markdown.is-dark :deep(td) {
  border-color: rgba(248, 113, 113, 0.1);
}

.ai-message-markdown.is-dark :deep(th) {
  background: rgba(127, 29, 29, 0.16);
}

.ai-message-markdown.is-dark :deep(blockquote) {
  color: #d4d4d8;
  border-left-color: rgba(248, 113, 113, 0.42);
}

.ai-message-markdown.is-dark :deep(a) {
  color: #fca5a5;
}
</style>
