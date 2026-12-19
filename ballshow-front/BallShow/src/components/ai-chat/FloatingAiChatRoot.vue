<template>
  <div
    ref="rootRef"
    class="floating-ai-chat-root"
    :class="{
      'has-fixed-header': settingsStore.fixedHeader,
      'has-tags-view': settingsStore.fixedHeader && settingsStore.tagsView
    }"
  >
    <transition name="ai-panel-pop">
      <AiChatWindow
        v-if="chat.open.value"
        class="floating-ai-chat-panel"
        :is-dark="settingsStore.isDark"
        :loading="chat.loading.value"
        :sessions="chat.sessions.value"
        :active-session="chat.activeSession.value"
        :messages="chat.messages.value"
        :error-message="chat.errorMessage.value"
        :starter-prompts="chat.starterPrompts"
        :show-starter-prompts="chat.showStarterPrompts.value"
        immersive-empty
        landing-layout="center-stage"
        starter-layout="rail"
        starter-collapsible
        :model-value="chat.inputText.value"
        :selected-files="chat.pendingAttachments.value"
        :history-open="chat.historyOpen.value"
        :can-send="chat.canSend.value"
        :streaming="chat.streaming.value"
        @update:model-value="chat.inputText.value = $event"
        @update:selected-files="chat.setPendingAttachments"
        @send="chat.sendMessage"
        @stop="chat.stopGenerating"
        @new-session="chat.createNewConversation"
        @delete-session="chat.deleteConversation"
        @select-session="chat.selectSession"
        @history-open="chat.setHistoryOpen"
        @pick-prompt="chat.sendStarterPrompt"
        @resume="chat.resumeMessage"
        @stop-stale-run="chat.stopStaleRun"
        @confirm-page-action="chat.decidePageActionConfirmation"
      />
    </transition>
    <FloatingAiLauncher
      :open="chat.open.value"
      :is-dark="settingsStore.isDark"
      :streaming="chat.streaming.value"
      @toggle="chat.togglePanel"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { onClickOutside } from '@vueuse/core'
import useSettingsStore from '@/store/modules/settings'
import AiChatWindow from './panel/AiChatWindow.vue'
import FloatingAiLauncher from './FloatingAiLauncher.vue'
import { useFloatingAiChat } from './useFloatingAiChat'

const settingsStore = useSettingsStore()
const router = useRouter()
const chat = useFloatingAiChat(router)
const rootRef = ref(null)

onClickOutside(rootRef, () => {
  if (chat.open.value && !chat.streaming.value) {
    chat.closePanel()
  }
})
</script>

<style scoped>
.floating-ai-chat-root {
  --floating-offset: 24px;
  --floating-gap: 14px;
  --floating-launcher-open-size: 124px;
  --floating-launcher-visual-bleed: 8px;
  --floating-panel-max-width: 342px;
  --floating-panel-max-height: 596px;
  --floating-panel-top-safe: 24px;
  --floating-header-clearance: 20px;
  --floating-panel-reserved-height: calc(
    var(--floating-offset)
    + var(--floating-gap)
    + var(--floating-launcher-open-size)
    + var(--floating-launcher-visual-bleed)
  );
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1200;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 14px;
}

.floating-ai-chat-root.has-fixed-header {
  --floating-panel-top-safe: calc(
    var(--bs-navbar-height, 76px)
    + var(--floating-header-clearance)
  );
}

.floating-ai-chat-root.has-fixed-header.has-tags-view {
  --floating-panel-top-safe: calc(
    var(--bs-navbar-height, 76px)
    + var(--bs-tagsview-height, 34px)
    + var(--floating-header-clearance)
  );
}

.floating-ai-chat-panel {
  transform-origin: bottom right;
  width: min(var(--floating-panel-max-width), calc(100vw - 32px));
  max-width: calc(100vw - 32px);
  height: min(var(--floating-panel-max-height), calc(100dvh - var(--floating-panel-top-safe) - var(--floating-panel-reserved-height)));
  max-height: calc(100dvh - var(--floating-panel-top-safe) - var(--floating-panel-reserved-height));
}

.floating-ai-chat-panel.ai-panel--landing {
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr) auto;
}

.floating-ai-chat-panel:not(.is-dark) {
  border-color: rgba(148, 163, 184, 0.2);
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 20px 48px rgba(15, 23, 42, 0.13), 0 4px 14px rgba(15, 23, 42, 0.05);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}

.floating-ai-chat-panel.is-dark {
  border-color: rgba(248, 113, 113, 0.14);
  background: rgba(18, 18, 22, 0.96);
  box-shadow: 0 28px 58px rgba(0, 0, 0, 0.42);
}

.floating-ai-chat-panel :deep(.ai-panel-header) {
  padding: 16px 16px 14px;
  border-bottom-color: rgba(148, 163, 184, 0.16);
  background: rgba(255, 255, 255, 0.72);
}

.floating-ai-chat-panel.is-dark :deep(.ai-panel-header) {
  border-bottom-color: rgba(248, 113, 113, 0.12);
  background: rgba(20, 20, 24, 0.76);
}

.floating-ai-chat-panel :deep(.ai-new-chat-btn) {
  width: 36px;
  height: 36px;
  border: 1px solid rgba(148, 163, 184, 0.3);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.84);
  color: #334155;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
}

.floating-ai-chat-panel :deep(.ai-new-chat-btn:hover:not(:disabled), .ai-new-chat-btn:focus-visible) {
  border-color: rgba(59, 130, 246, 0.3);
  background: #f8fafc;
  color: #1d4ed8;
}

.floating-ai-chat-panel.is-dark :deep(.ai-new-chat-btn) {
  border-color: rgba(248, 113, 113, 0.2);
  background: rgba(36, 28, 30, 0.72);
  color: #fca5a5;
}

.floating-ai-chat-panel :deep(.ai-panel-footer) {
  padding: 12px 14px 14px;
  border-top-color: rgba(148, 163, 184, 0.14);
  background: rgba(255, 255, 255, 0.72);
}

.floating-ai-chat-panel.is-dark :deep(.ai-panel-footer) {
  border-top-color: rgba(248, 113, 113, 0.12);
  background: rgba(20, 20, 24, 0.84);
}

.floating-ai-chat-panel :deep(.ai-input-shell) {
  border-color: rgba(148, 163, 184, 0.22);
  background: rgba(255, 255, 255, 0.9);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.92), 0 4px 14px rgba(15, 23, 42, 0.04);
}

.floating-ai-chat-panel :deep(.ai-input-shell:focus-within) {
  border-color: rgba(59, 130, 246, 0.32);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.08), 0 6px 16px rgba(15, 23, 42, 0.05);
}

.floating-ai-chat-panel.is-dark :deep(.ai-input-shell) {
  border-color: rgba(248, 113, 113, 0.16);
  background: rgba(16, 16, 20, 0.96);
}

.floating-ai-chat-panel :deep(.ai-send-btn) {
  border-color: #2563eb;
  background: linear-gradient(145deg, #3b82f6, #2563eb);
  box-shadow: 0 4px 10px rgba(37, 99, 235, 0.16);
}

.floating-ai-chat-panel :deep(.ai-send-btn:hover:not(:disabled), .ai-send-btn:focus-visible) {
  border-color: #1d4ed8;
  background: linear-gradient(145deg, #2563eb, #1d4ed8);
}

.floating-ai-chat-panel.is-dark :deep(.ai-send-btn) {
  border-color: #7f2934;
  background: linear-gradient(145deg, #8f303c, #67232d);
}

.floating-ai-chat-panel :deep(.ai-brand-copy strong) {
  font-size: 15px;
}

.floating-ai-chat-panel :deep(.ai-brand-copy span),
.floating-ai-chat-panel :deep(.ai-empty-kicker) {
  font-size: 10px;
}

.floating-ai-chat-panel :deep(.ai-empty-title),
.floating-ai-chat-panel :deep(.ai-empty-hero strong),
.floating-ai-chat-panel :deep(.ai-empty strong) {
  font-size: 16px;
}

.floating-ai-chat-panel :deep(.ai-empty-start) {
  padding-top: 28px;
}

.floating-ai-chat-panel.ai-panel--landing :deep(.ai-panel-messages) {
  grid-row: 3;
  overflow: visible;
  justify-content: center;
  padding: 22px 16px 10px;
}

.floating-ai-chat-panel.ai-panel--landing :deep(.ai-empty-start) {
  min-height: auto;
  gap: 18px;
  padding-top: 12px;
}

.floating-ai-chat-panel.ai-panel--landing :deep(.ai-empty-hero) {
  gap: 10px;
}

.floating-ai-chat-panel.ai-panel--landing :deep(.ai-panel-footer),
.floating-ai-chat-panel :deep(.ai-panel--landing .ai-panel-footer) {
  grid-row: 4;
  width: min(100%, 308px);
  box-sizing: border-box;
  margin: 10px auto 0;
  padding: 0 14px 8px;
  border-top: 0;
  background: transparent;
  box-shadow: none;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
}

.floating-ai-chat-panel.ai-panel--landing :deep(.ai-footer-starter-prompts-shell),
.floating-ai-chat-panel :deep(.ai-panel--landing .ai-footer-starter-prompts-shell),
.floating-ai-chat-panel.ai-panel--landing :deep(.ai-footer-starter-prompts),
.floating-ai-chat-panel :deep(.ai-panel--landing .ai-footer-starter-prompts) {
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
}

.floating-ai-chat-panel.ai-panel--conversation :deep(.ai-panel-footer) {
  width: 100%;
  margin: 0;
  padding: 12px 14px 14px;
  box-sizing: border-box;
}

.floating-ai-chat-panel :deep(.starter-rail-shell) {
  grid-template-columns: 30px minmax(0, 1fr) 30px;
  gap: 8px;
}

.floating-ai-chat-panel :deep(.starter-rail) {
  gap: 8px;
  padding: 1px 1px 4px;
}

.floating-ai-chat-panel :deep(.starter-rail-nav) {
  width: 30px;
  height: 30px;
}

.floating-ai-chat-panel :deep(.starter-rail-nav svg) {
  width: 14px;
  height: 14px;
}

.floating-ai-chat-panel :deep(.starter-prompt--rail) {
  min-height: 36px;
  gap: 6px;
  padding: 0 12px;
}

.floating-ai-chat-panel :deep(.starter-prompt--rail .starter-prompt__label) {
  font-size: 11px;
  font-weight: 650;
}

.floating-ai-chat-panel :deep(.starter-prompt--rail .starter-prompt__arrow) {
  width: 16px;
  height: 16px;
}

.floating-ai-chat-panel :deep(.starter-prompt--rail .starter-prompt__arrow svg) {
  width: 14px;
  height: 14px;
}

.floating-ai-chat-panel :deep(.ai-empty-copy),
.floating-ai-chat-panel :deep(.ai-empty span),
.floating-ai-chat-panel :deep(.starter-prompt__desc),
.floating-ai-chat-panel :deep(.ai-message-bubble small),
.floating-ai-chat-panel :deep(.ai-event-badge),
.floating-ai-chat-panel :deep(.ai-event-status),
.floating-ai-chat-panel :deep(.ai-follow-up-label),
.floating-ai-chat-panel :deep(.starter-group__hint) {
  font-size: 11px;
}

.floating-ai-chat-panel :deep(.starter-group__title),
.floating-ai-chat-panel :deep(.ai-empty-toggle),
.floating-ai-chat-panel :deep(.ai-attachment-chip),
.floating-ai-chat-panel :deep(.ai-send-btn__stop) {
  font-size: 11px;
}

.floating-ai-chat-panel :deep(.starter-prompt__label),
.floating-ai-chat-panel :deep(.ai-follow-up-btn),
.floating-ai-chat-panel :deep(.ai-message-content),
.floating-ai-chat-panel :deep(.ai-message-text) {
  font-size: 12px;
}

.floating-ai-chat-panel :deep(.ai-input-shell) {
  gap: 6px;
  padding: 6px 6px 6px 8px;
}

.floating-ai-chat-panel.ai-panel--landing :deep(.ai-input-shell),
.floating-ai-chat-panel :deep(.ai-panel--landing .ai-input-shell) {
  width: 100%;
  min-height: 92px;
  margin: 0 auto;
  position: relative;
  display: block;
  box-sizing: border-box;
  padding: 10px 56px 10px 82px;
  border-radius: 22px;
}

.floating-ai-chat-panel.ai-panel--conversation :deep(.ai-input-shell) {
  min-height: 50px;
  padding: 7px 7px 7px 10px;
  border-radius: 18px;
}

.floating-ai-chat-panel :deep(.ai-attach-btn),
.floating-ai-chat-panel :deep(.ai-voice-btn) {
  width: 28px;
  height: 28px;
  flex: 0 0 28px;
  border-radius: 9px;
}

.floating-ai-chat-panel :deep(.ai-attach-btn svg),
.floating-ai-chat-panel :deep(.ai-voice-btn svg) {
  width: 14px;
  height: 14px;
}

.floating-ai-chat-panel :deep(.ai-send-btn) {
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
}

.floating-ai-chat-panel :deep(.ai-send-btn.is-stop) {
  min-width: 52px;
  height: 36px;
  padding: 0 10px;
}

.floating-ai-chat-panel :deep(.ai-send-btn svg) {
  width: 22px;
  height: 22px;
}

.floating-ai-chat-panel :deep(.ai-input) {
  min-width: 0;
  min-height: 32px;
  padding: 6px 0;
  font-size: 13px;
  line-height: 1.45;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: break-word;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-width: none;
}

.floating-ai-chat-panel.ai-panel--landing :deep(.ai-input) {
  width: 100%;
  min-height: 54px;
  padding: 6px 0;
}

.floating-ai-chat-panel.ai-panel--conversation :deep(.ai-input) {
  min-height: 34px;
  padding: 7px 0;
}

.floating-ai-chat-panel :deep(.ai-input::-webkit-scrollbar) {
  display: none;
}

.floating-ai-chat-panel :deep(.ai-input::placeholder) {
  font-size: 12px;
  line-height: 1.3;
}

.floating-ai-chat-panel.ai-panel--landing :deep(.ai-attach-btn),
.floating-ai-chat-panel :deep(.ai-panel--landing .ai-attach-btn) {
  position: absolute;
  left: 12px;
  top: 10px;
}

.floating-ai-chat-panel.ai-panel--landing :deep(.ai-voice-btn),
.floating-ai-chat-panel :deep(.ai-panel--landing .ai-voice-btn) {
  position: absolute;
  left: 46px;
  top: 10px;
}

.floating-ai-chat-panel.ai-panel--landing :deep(.ai-send-btn),
.floating-ai-chat-panel :deep(.ai-panel--landing .ai-send-btn) {
  position: absolute;
  right: 12px;
  bottom: 10px;
}\n\n.ai-panel-pop-enter-active,
.ai-panel-pop-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.ai-panel-pop-enter-from,
.ai-panel-pop-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.98);
}

@media (max-width: 640px) {
  .floating-ai-chat-root {
    --floating-offset: 16px;
    --floating-gap: 12px;
    --floating-panel-max-width: 334px;
    --floating-header-clearance: 12px;
    --floating-panel-top-safe: 16px;
    right: 16px;
    bottom: 16px;
  }

  .floating-ai-chat-root.has-fixed-header {
    --floating-panel-top-safe: calc(
      var(--bs-navbar-height, 76px)
      + var(--floating-header-clearance)
    );
  }

  .floating-ai-chat-root.has-fixed-header.has-tags-view {
    --floating-panel-top-safe: calc(
      var(--bs-navbar-height, 76px)
      + var(--bs-tagsview-height, 34px)
      + var(--floating-header-clearance)
    );
  }

  .floating-ai-chat-panel {
    width: min(var(--floating-panel-max-width), calc(100vw - 20px));
    max-width: calc(100vw - 20px);
    height: min(var(--floating-panel-max-height), calc(100dvh - var(--floating-panel-top-safe) - var(--floating-panel-reserved-height)));
    max-height: calc(100dvh - var(--floating-panel-top-safe) - var(--floating-panel-reserved-height));
  }
}
</style>
