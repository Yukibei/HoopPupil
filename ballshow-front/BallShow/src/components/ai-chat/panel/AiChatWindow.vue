<template>
  <section
    class="ai-panel"
    :class="{
      'is-dark': isDark,
      'ai-panel--immersive-empty': showImmersiveEmpty,
      'ai-panel--landing': showLandingLayout,
      'ai-panel--conversation': showConversationLayout
    }"
  >
    <header class="ai-panel-header">
      <div class="ai-brand">
        <span class="ai-brand-avatar-shell">
          <AiOrganicSphere
            class="ai-brand-sphere"
            :state="sphereState"
            :is-dark="isDark"
            :size="30"
          />
        </span>
        <div class="ai-brand-copy">
          <strong>{{ AI_BRAND_NAME_CN }}</strong>
          <span>{{ AI_BRAND_NAME_EN }}</span>
        </div>
      </div>

      <div
        class="ai-history-anchor"
        @mouseenter="emit('history-open', true)"
        @mouseleave="emit('history-open', false)"
        @focusin="emit('history-open', true)"
        @focusout="handleHistoryFocusOut"
      >
        <button
          type="button"
          class="ai-new-chat-btn"
          :disabled="streaming"
          aria-label="新建对话"
          @click="emit('new-session')"
        >
          <svg viewBox="0 0 24 24">
            <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
        </button>
        <AiSessionDropdown
          :open="historyOpen"
          :sessions="sessions"
          :active-session="activeSession"
          :is-dark="isDark"
          :disabled="streaming"
          @delete="emit('delete-session', $event)"
          @select="emit('select-session', $event)"
        />
      </div>
    </header>

    <AiTaskProgressBar :is-dark="isDark" />

    <AiConversationView
      :loading="loading"
      :is-dark="isDark"
      :messages="messages"
      :error-message="errorMessage"
      :starter-prompts="conversationStarterPrompts"
      :starter-prompts-disabled="streaming"
      :immersive-empty="showImmersiveEmpty"
      :landing-layout="landingLayout"
      :starter-layout="starterLayout"
      :starter-collapsible="starterCollapsible"
      :activity-state="sphereState"
      :resume-disabled="streaming"
      @pick-prompt="emit('pick-prompt', $event)"
      @resume="emit('resume', $event)"
      @stop-stale-run="emit('stop-stale-run', $event)"
      @confirm-page-action="emit('confirm-page-action', $event)"
    />

    <footer class="ai-panel-footer">
      <ReportRun :session-id="activeSession?.sessionId" :streaming="streaming" />
      <AiChatInputBar
        ref="inputBarRef"
        :model-value="modelValue"
        :selected-files="selectedFiles"
        :streaming="streaming"
        :can-send="canSend"
        :is-dark="isDark"
        @update:model-value="emit('update:modelValue', $event)"
        @update:selected-files="emit('update:selectedFiles', $event)"
        @send="emit('send')"
        @stop="emit('stop')"
        @voice-text="emit('voice-text', $event)"
      />

      <transition name="ai-footer-starter">
        <div v-if="showFooterStarterPrompts" class="ai-footer-starter-prompts-shell">
          <AiStarterPrompts
            class="ai-footer-starter-prompts"
            :prompts="starterPrompts"
            :disabled="streaming"
            :is-dark="isDark"
            :layout="starterLayout"
            @select="emit('pick-prompt', $event)"
          />
        </div>
      </transition>
    </footer>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import AiOrganicSphere from '../AiOrganicSphere.vue'
import AiConversationView from './AiConversationView.vue'
import AiStarterPrompts from './AiStarterPrompts.vue'
import AiSessionDropdown from './AiSessionDropdown.vue'
import AiChatInputBar from './AiChatInputBar.vue'
import AiTaskProgressBar from './AiTaskProgressBar.vue'
import ReportRun from '../workspace/ReportRun.vue'
import {
  AI_BRAND_NAME_CN,
  AI_BRAND_NAME_EN
} from '../support/aiBrand.js'

const props = defineProps({
  isDark: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  sessions: { type: Array, default: () => [] },
  activeSession: { type: Object, default: null },
  messages: { type: Array, default: () => [] },
  errorMessage: { type: String, default: '' },
  starterPrompts: { type: Array, default: () => [] },
  showStarterPrompts: { type: Boolean, default: false },
  starterLayout: { type: String, default: 'grouped' },
  starterCollapsible: { type: Boolean, default: false },
  landingLayout: { type: String, default: 'default' },
  modelValue: { type: String, default: '' },
  selectedFiles: { type: Array, default: () => [] },
  historyOpen: { type: Boolean, default: false },
  canSend: { type: Boolean, default: false },
  streaming: { type: Boolean, default: false },
  immersiveEmpty: { type: Boolean, default: false }
})

const emit = defineEmits([
  'update:modelValue',
  'update:selectedFiles',
  'send',
  'stop',
  'new-session',
  'delete-session',
  'select-session',
  'history-open',
  'pick-prompt',
  'resume',
  'stop-stale-run',
  'confirm-page-action',
  'voice-text'
])

const inputBarRef = ref(null)

/* ---- 布局状态计算 ---- */
const showImmersiveEmpty = computed(() => props.immersiveEmpty
  && !props.loading
  && !props.errorMessage
  && props.messages.length === 0)
const showLandingLayout = computed(() => showImmersiveEmpty.value && props.landingLayout === 'center-stage')
const showConversationLayout = computed(() => props.immersiveEmpty && props.messages.length > 0)
const showFooterStarterPrompts = computed(() => showImmersiveEmpty.value
  && props.showStarterPrompts
  && props.starterPrompts.length > 0)
const sphereState = computed(() => {
  if (props.streaming) return 'streaming'
  if (props.loading) return 'thinking'
  return 'idle'
})
const conversationStarterPrompts = computed(() => {
  if (showFooterStarterPrompts.value) {
    return []
  }
  return props.showStarterPrompts ? props.starterPrompts : []
})

function handleHistoryFocusOut(event) {
  if (event.currentTarget?.contains(event.relatedTarget)) return
  emit('history-open', false)
}

/* 会话切换时通知 InputBar 清空附件 */
watch(() => props.activeSession?.sessionId, () => {
  inputBarRef.value?.resetFiles()
})
</script>

<style scoped>
.ai-panel {
  position: relative;
  width: 408px;
  height: 628px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(37, 99, 235, 0.16);
  border-radius: 24px;
  background:
    radial-gradient(circle at top, rgba(191, 219, 254, 0.52), transparent 36%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.99), rgba(244, 248, 255, 0.96));
  box-shadow:
    0 28px 58px rgba(15, 23, 42, 0.18),
    0 10px 28px rgba(37, 99, 235, 0.1);
  backdrop-filter: blur(20px);
  transition: border-radius 0.28s ease, box-shadow 0.28s ease, background 0.28s ease;
}

.ai-panel.is-dark {
  border-color: rgba(248, 113, 113, 0.12);
  background:
    radial-gradient(circle at top, rgba(127, 29, 29, 0.22), transparent 32%),
    linear-gradient(180deg, rgba(6, 6, 8, 0.99), rgba(10, 10, 12, 0.99) 42%, rgba(14, 14, 18, 0.99));
  box-shadow:
    0 30px 62px rgba(0, 0, 0, 0.54),
    0 0 0 1px rgba(248, 113, 113, 0.04),
    0 0 38px rgba(127, 29, 29, 0.16);
  color: #f3f4f6;
}

.ai-panel-header,
.ai-panel-footer {
  position: relative;
  z-index: 1;
}

.ai-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 18px 18px 16px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.18);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.68), rgba(255, 255, 255, 0.34));
}

.is-dark .ai-panel-header {
  border-bottom-color: rgba(248, 113, 113, 0.08);
  background:
    linear-gradient(180deg, rgba(18, 18, 22, 0.96), rgba(12, 12, 16, 0.82)),
    radial-gradient(circle at top left, rgba(127, 29, 29, 0.14), transparent 38%);
}

.ai-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ai-brand-avatar-shell {
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.is-dark .ai-brand-avatar-shell {
  background: transparent;
  box-shadow: none;
}

.ai-brand-sphere {
  transform: none;
}

.ai-brand-copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.ai-brand-copy strong {
  font-size: 16px;
  line-height: 1.08;
  color: #091a37;
}

.ai-brand-copy span {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #5371a3;
}

.is-dark .ai-brand-copy strong {
  color: #f3f7ff;
}

.is-dark .ai-brand-copy span {
  color: #d1a5ad;
}

.ai-history-anchor {
  position: relative;
}

.ai-new-chat-btn {
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(59, 130, 246, 0.22);
  border-radius: 14px;
  background: rgba(243, 248, 255, 0.96);
  color: #1d4ed8;
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
}

.ai-new-chat-btn:hover:not(:disabled),
.ai-new-chat-btn:focus-visible {
  transform: translateY(-1px);
  box-shadow: 0 12px 20px rgba(37, 99, 235, 0.14);
}

.ai-new-chat-btn:disabled {
  cursor: not-allowed;
  opacity: 0.58;
}

.ai-new-chat-btn svg {
  width: 18px;
  height: 18px;
}

.is-dark .ai-new-chat-btn {
  border-color: rgba(248, 113, 113, 0.2);
  background: rgba(24, 12, 16, 0.98);
  color: #fecaca;
}

.ai-panel-footer {
  padding: 14px 16px 16px;
  border-top: 1px solid rgba(148, 163, 184, 0.14);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.78), rgba(248, 251, 255, 0.95));
  transition: padding 0.28s ease, border-color 0.28s ease, background 0.28s ease;
}

.is-dark .ai-panel-footer {
  border-top-color: rgba(248, 113, 113, 0.08);
  background:
    linear-gradient(180deg, rgba(9, 9, 11, 0.96), rgba(5, 5, 7, 0.99)),
    radial-gradient(circle at bottom right, rgba(127, 29, 29, 0.14), transparent 42%);
}

.ai-footer-starter-enter-active,
.ai-footer-starter-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}

.ai-footer-starter-enter-from,
.ai-footer-starter-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>
