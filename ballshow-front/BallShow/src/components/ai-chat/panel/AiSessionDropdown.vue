<template>
  <transition name="ai-fade">
    <div v-if="open" class="ai-history-dropdown" :class="{ 'is-dark': isDark }">
      <div class="ai-history-title">历史会话</div>
      <div v-if="sessions.length" class="ai-history-list">
        <div
          v-for="session in sessions"
          :key="session.sessionId"
          class="ai-history-item"
          :class="{ active: session.sessionId === activeSession?.sessionId, 'is-disabled': disabled }"
          @click="handleSelect(session)"
        >
          <div class="ai-history-topline">
            <strong>{{ session.title }}</strong>
            <span>{{ formatAssistantSessionTime(session.lastMessageTime) }}</span>
          </div>
          <p>{{ session.lastMessagePreview || '暂无摘要' }}</p>
          <button
            type="button"
            class="ai-history-delete"
            :disabled="disabled"
            aria-label="删除历史会话"
            @click.stop="handleDelete(session)"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 3h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
              <path d="M4 7h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
              <path d="M7 7l1 12h8l1-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
              <path d="M10 11v4M14 11v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </div>
      <div v-else class="ai-history-empty">暂无历史会话</div>
    </div>
  </transition>
</template>

<script setup>
import { formatAssistantSessionTime } from '@/api/ai/assistantSupport'

const props = defineProps({
  open: { type: Boolean, default: false },
  sessions: { type: Array, default: () => [] },
  activeSession: { type: Object, default: null },
  isDark: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits(['select', 'delete'])

function handleSelect(session) {
  if (props.disabled) {
    return
  }
  emit('select', session)
}

function handleDelete(session) {
  if (props.disabled) {
    return
  }
  const sessionTitle = session?.title || '该会话'
  if (!window.confirm(`确认删除“${sessionTitle}”吗？`)) {
    return
  }
  emit('delete', session)
}
</script>

<style scoped>
.ai-history-dropdown {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  width: 268px;
  padding: 10px;
  max-height: 332px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.98);
  box-shadow:
    0 22px 40px rgba(15, 23, 42, 0.14),
    0 8px 18px rgba(37, 99, 235, 0.08);
  backdrop-filter: blur(18px);
  overflow: hidden;
}

.ai-history-dropdown.is-dark {
  border-color: rgba(248, 113, 113, 0.1);
  background: rgba(10, 10, 12, 0.98);
  box-shadow:
    0 22px 42px rgba(0, 0, 0, 0.34),
    0 0 0 1px rgba(248, 113, 113, 0.05);
}

.ai-history-title {
  margin-bottom: 8px;
  padding: 0 4px;
  font-size: 12px;
  font-weight: 700;
  color: #607089;
}

.ai-history-dropdown.is-dark .ai-history-title {
  color: #fca5a5;
}

.ai-history-list {
  max-height: 276px;
  overflow-y: auto;
  padding-right: 4px;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}

.ai-history-list::-webkit-scrollbar {
  width: 6px;
}

.ai-history-list::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.32);
}

.ai-history-dropdown.is-dark .ai-history-list::-webkit-scrollbar-thumb {
  background: rgba(248, 113, 113, 0.22);
}

.ai-history-item {
  position: relative;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0 0 6px;
  padding: 12px 40px 12px 12px;
  border-radius: 14px;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.18s ease, transform 0.18s ease;
}

.ai-history-item:last-of-type {
  margin-bottom: 0;
}

.ai-history-item:hover:not(.is-disabled),
.ai-history-item.active {
  background: rgba(37, 99, 235, 0.08);
  transform: translateY(-1px);
}

.ai-history-dropdown.is-dark .ai-history-item:hover:not(.is-disabled),
.ai-history-dropdown.is-dark .ai-history-item.active {
  background: rgba(127, 29, 29, 0.2);
}

.ai-history-item.is-disabled {
  cursor: not-allowed;
  opacity: 0.56;
}

.ai-history-delete {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 8px;
  background: rgba(148, 163, 184, 0.08);
  color: #7b8ba5;
  cursor: pointer;
  opacity: 0.72;
  transition: opacity 0.16s ease, background-color 0.16s ease, color 0.16s ease;
}

.ai-history-delete svg {
  width: 15px;
  height: 15px;
}

.ai-history-delete:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.1);
  color: #b91c1c;
  opacity: 1;
}

.ai-history-dropdown.is-dark .ai-history-delete {
  background: rgba(248, 113, 113, 0.08);
  color: #b4b4bb;
}

.ai-history-dropdown.is-dark .ai-history-delete:hover:not(:disabled) {
  background: rgba(248, 113, 113, 0.14);
  color: #fecaca;
  opacity: 1;
}

.ai-history-delete:disabled {
  cursor: not-allowed;
  opacity: 0.52;
}

.ai-history-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.ai-history-topline strong,
.ai-history-topline span,
.ai-history-item p {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ai-history-topline strong {
  flex: 1;
  font-size: 13px;
  color: #10213d;
}

.ai-history-dropdown.is-dark .ai-history-topline strong {
  color: #fafafa;
}

.ai-history-topline span,
.ai-history-item p,
.ai-history-empty {
  margin: 0;
  font-size: 11px;
  color: #71839d;
}

.ai-history-dropdown.is-dark .ai-history-topline span,
.ai-history-dropdown.is-dark .ai-history-item p,
.ai-history-dropdown.is-dark .ai-history-empty {
  color: #b4b4bb;
}

.ai-fade-enter-active,
.ai-fade-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.ai-fade-enter-from,
.ai-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
