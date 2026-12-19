<template>
  <article class="ai-message-row" :class="[rowClass, eventRowClass, { 'is-dark': isDark }]">
    <span v-if="showAssistantAvatar" class="ai-message-avatar-shell" aria-hidden="true">
      <img
        class="ai-message-avatar"
        :src="AI_BRAND_AVATAR_URL"
        :alt="AI_BRAND_NAME_CN"
      >
    </span>
    <div class="ai-message-bubble" :class="[eventBubbleClass, actionStateClass]">
      <header v-if="isAgentEvent" class="ai-event-header">
        <span class="ai-event-badge">{{ eventTitle }}</span>
        <span class="ai-event-status">{{ eventStatusLabel }}</span>
      </header>
      <div v-if="messageAttachments.length" class="ai-message-attachments">
        <span
          v-for="attachment in messageAttachments"
          :key="attachment.attachmentId || attachment.name"
          class="ai-message-attachment-chip"
        >
          {{ formatAttachmentLabel(attachment) }}
        </span>
      </div>
      <AssistantToolTraceList v-if="message.toolTraces?.length" :traces="message.toolTraces" />
      <PageActionConfirmation
        v-if="message.actionConfirmation?.status === 'pending'"
        :confirmation="message.actionConfirmation"
        @decide="emit('confirm-page-action', { actionMessageId: message.id, approved: $event })"
      />
      <p v-else-if="message.actionConfirmation?.message" class="page-action-confirmation__notice">
        {{ message.actionConfirmation.message }}
      </p>
      <div class="ai-message-content">
        <span v-if="isNarration" class="ai-narration-icon" aria-hidden="true">&#x1F4AD;</span>
        <AiMessageMarkdown
          v-if="useMarkdown"
          :content="displayContent"
          :is-dark="isDark"
        />
        <span v-else class="ai-message-text">{{ displayContent }}</span>
        <span v-if="showCursor" class="ai-stream-cursor" aria-hidden="true" />
      </div>
      <small>
        <button v-if="isTrainingPlan(message)" type="button" class="ai-message-resume"
          @click="savePlan(message.content, router)">保存到训练计划（本机）</button>
        {{ formatAssistantSessionTime(message.createTime) }}
        <template v-if="message.streamStatus === 'streaming'"> · 生成中</template>
        <template v-else-if="message.streamStatus === 'failed'"> · 失败</template>
        <template v-else-if="message.streamStatus === 'stopped'"> · 已停止</template>
        <button
          v-if="canContinueOrStop"
          class="ai-message-resume"
          type="button"
          :disabled="resumeDisabled"
          :aria-label="message.streamStatus === 'streaming' ? '停止此任务' : '继续此任务'"
          @click="handleTaskAction"
        >{{ message.streamStatus === 'streaming' ? '停止任务' : '继续任务' }}</button>
      </small>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { isTrainingPlan, savePlan } from '@/views/ai-pose/training/plans/assistantPlans'
import { formatAssistantSessionTime } from '@/api/ai/assistantSupport'
import AiMessageMarkdown from './AiMessageMarkdown.vue'
import AssistantToolTraceList from '../workspace/AssistantToolTraceList.vue'
import PageActionConfirmation from './PageActionConfirmation.vue'
import {
  AI_BRAND_AVATAR_URL,
  AI_BRAND_NAME_CN
} from '../support/aiBrand.js'

const router = useRouter()
const props = defineProps({
  message: { type: Object, required: true },
  isDark: { type: Boolean, default: false },
  resumeDisabled: { type: Boolean, default: false }
})
const emit = defineEmits(['resume', 'stop-stale-run', 'confirm-page-action'])

const rowClass = computed(() => (
  props.message.role === 'user' ? 'is-user' : 'is-assistant'
))

const messageType = computed(() => props.message.messageType || 'chat')
const isAgentEvent = computed(() => ['plan', 'action', 'action_result'].includes(messageType.value))
const isNarration = computed(() => messageType.value === 'narration')
const showCursor = computed(() => (
  props.message.role === 'assistant' &&
  messageType.value === 'chat' &&
  props.message.streamStatus === 'streaming'
))
const showAssistantAvatar = computed(() => props.message.role === 'assistant')

const useMarkdown = computed(() => (
  props.message.role === 'assistant' &&
  !isAgentEvent.value &&
  Boolean(displayContent.value)
))
const messageAttachments = computed(() => (
  Array.isArray(props.message.attachments) ? props.message.attachments : []
))
const canContinueOrStop = computed(() => props.message.role === 'assistant'
  && Number.isSafeInteger(Number(props.message.serverMessageId))
  && ['failed', 'stopped', 'streaming'].includes(props.message.streamStatus))

function handleTaskAction() {
  if (props.message.streamStatus === 'streaming') {
    emit('stop-stale-run', props.message.serverMessageId)
    return
  }
  emit('resume', props.message.serverMessageId)
}

const displayContent = computed(() => {
  if (props.message.content) return props.message.content
  if (props.message.errorMessage) return props.message.errorMessage
  if (showCursor.value) return '正在组织回复'
  if (messageType.value === 'plan') return '正在整理这次演示的执行计划'
  if (messageType.value === 'action') return '正在执行页面动作'
  if (messageType.value === 'action_result') return '动作已经返回结果'
  return ''
})

const eventTitle = computed(() => {
  if (messageType.value === 'plan') return '执行计划'
  if (messageType.value === 'action') return '页面动作'
  if (messageType.value === 'action_result') return '执行反馈'
  return ''
})

const eventStatusLabel = computed(() => {
  if (messageType.value === 'plan') return '已生成'
  const status = props.message.actionStatus || props.message.streamStatus
  if (status === 'running' || status === 'streaming') return '执行中'
  if (status === 'failed') return '失败'
  if (status === 'stopped') return '已停止'
  return '已完成'
})

const eventRowClass = computed(() => {
  if (isNarration.value) return 'is-narration'
  return isAgentEvent.value ? `is-${messageType.value.replace('_', '-')}` : ''
})

const eventBubbleClass = computed(() => {
  if (isNarration.value) return 'bubble-narration'
  return isAgentEvent.value ? `bubble-${messageType.value.replace('_', '-')}` : ''
})

const actionStateClass = computed(() => {
  if (!isAgentEvent.value) return ''
  const status = props.message.actionStatus || props.message.streamStatus || 'done'
  return `state-${status}`
})

function formatAttachmentLabel(attachment) {
  const prefix = attachment?.kind === 'image' ? '图片' : '附件'
  return `${prefix} · ${attachment?.name || '未命名文件'}`
}
</script>

<style scoped>
.ai-message-row {
  display: flex;
  align-items: flex-end;
  gap: 10px;
}

.ai-message-row.is-user {
  justify-content: flex-end;
}

.ai-message-row.is-assistant {
  justify-content: flex-start;
}

.ai-message-bubble {
  max-width: min(88%, 316px);
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  border-radius: 18px;
  box-shadow: 0 10px 20px rgba(15, 23, 42, 0.06);
}


.ai-message-avatar-shell {
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 6px;
  border-radius: 14px;
  border: 1px solid #e4eff7;
  background: #f4faff;
  box-shadow: 0 3px 10px rgba(48, 110, 158, 0.1);
}

.ai-message-avatar {
  width: 22px;
  height: 22px;
  object-fit: contain;
  filter: drop-shadow(0 4px 8px rgba(37, 99, 235, 0.16));
}

.is-user .ai-message-bubble {
  background: #e7f2ff;
  color: #173c72;
}

.is-assistant .ai-message-bubble {
  background: #fff;
  border: 1px solid #e8edf2;
  color: #0f172a;
}

.bubble-plan,
.bubble-action,
.bubble-action-result {
  border-width: 1px;
  border-style: solid;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(244, 248, 255, 0.94));
}

.bubble-plan {
  border-color: rgba(59, 130, 246, 0.22);
}

.bubble-action {
  border-color: rgba(56, 189, 248, 0.24);
}

.bubble-action-result {
  border-color: rgba(34, 197, 94, 0.2);
}

.bubble-narration {
  border: 1px solid rgba(59, 130, 246, 0.18);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(244, 249, 255, 0.94));
}

.ai-narration-icon {
  margin-right: 4px;
  font-size: 12px;
  vertical-align: -0.05em;
}

.state-running {
  box-shadow: 0 14px 30px rgba(14, 165, 233, 0.12);
}

.state-failed {
  border-color: rgba(239, 68, 68, 0.24);
  background: linear-gradient(180deg, rgba(255, 251, 251, 0.98), rgba(255, 243, 243, 0.94));
}

.ai-event-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.ai-event-badge,
.ai-event-status {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}

.ai-event-badge {
  background: rgba(37, 99, 235, 0.08);
  color: #1d4ed8;
}

.ai-event-status {
  background: rgba(148, 163, 184, 0.12);
  color: #51627c;
}

.state-running .ai-event-status {
  background: rgba(14, 165, 233, 0.12);
  color: #0369a1;
}

.state-failed .ai-event-status {
  background: rgba(239, 68, 68, 0.1);
  color: #b91c1c;
}

.ai-message-row.is-user.is-dark .ai-message-bubble {
  background: linear-gradient(180deg, rgba(71, 18, 18, 0.94), rgba(38, 10, 10, 0.94));
  border: 1px solid rgba(248, 113, 113, 0.12);
  color: #fff1f2;
}

.ai-message-row.is-assistant.is-dark .ai-message-bubble {
  background: rgba(10, 10, 12, 0.98);
  border-color: rgba(248, 113, 113, 0.08);
  color: #f4f4f5;
  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.28);
}

.ai-message-row.is-assistant.is-dark .ai-message-avatar-shell {
  background: linear-gradient(180deg, rgba(32, 12, 16, 0.98), rgba(18, 18, 22, 0.96));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 10px 18px rgba(0, 0, 0, 0.22),
    0 0 18px rgba(127, 29, 29, 0.14);
}

.ai-message-row.is-assistant.is-dark .ai-message-avatar {
  filter: drop-shadow(0 4px 10px rgba(248, 113, 113, 0.12));
}

.ai-message-row.is-assistant.is-dark .bubble-plan,
.ai-message-row.is-assistant.is-dark .bubble-action,
.ai-message-row.is-assistant.is-dark .bubble-action-result,
.ai-message-row.is-assistant.is-dark .bubble-narration {
  background: linear-gradient(180deg, rgba(22, 22, 26, 0.98), rgba(14, 14, 18, 0.98));
}

.ai-message-row.is-assistant.is-dark .bubble-narration {
  border-color: rgba(248, 113, 113, 0.12);
}

.ai-message-row.is-assistant.is-dark .ai-event-badge {
  background: rgba(127, 29, 29, 0.22);
  color: #fecaca;
}

.ai-message-row.is-assistant.is-dark .ai-event-status {
  background: rgba(39, 39, 42, 0.92);
  color: #d4d4d8;
}

.ai-message-row.is-assistant.is-dark .state-running .ai-event-status {
  background: rgba(127, 29, 29, 0.22);
  color: #fda4af;
}

.ai-message-row.is-assistant.is-dark .state-failed .ai-event-status {
  background: rgba(239, 68, 68, 0.16);
  color: #fecaca;
}

.ai-message-bubble small,
.ai-message-content,
.ai-message-text {
  margin: 0;
}

.ai-message-content {
  font-size: 13px;
  line-height: 1.68;
  white-space: pre-wrap;
  word-break: break-word;
}

.ai-message-attachments {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ai-message-attachment-chip {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 9px;
  border-radius: 999px;
  background: rgba(37, 99, 235, 0.08);
  color: #2850a0;
  font-size: 11px;
  font-weight: 600;
}

.ai-message-content :deep(strong) {
  font-weight: 800;
  color: #0b1f49;
}

.ai-message-row.is-assistant.is-dark .ai-message-content :deep(strong) {
  color: #f8fbff;
}

.ai-message-row.is-dark .ai-message-attachment-chip {
  background: rgba(127, 29, 29, 0.24);
  color: #fecaca;
}

.ai-message-bubble small {
  font-size: 11px;
  color: #6b7d97;
}

.ai-message-resume {
  margin-left: 8px;
  padding: 0;
  border: 0;
  background: none;
  color: #087ac0;
  font: inherit;
  cursor: pointer;
}

.ai-message-resume:disabled {
  cursor: wait;
  opacity: 0.55;
}

.is-user .ai-message-bubble small {
  color: rgba(17, 55, 122, 0.78);
}

.ai-message-row.is-user.is-dark .ai-message-bubble small {
  color: rgba(239, 246, 255, 0.72);
}

.ai-message-row.is-assistant.is-dark .ai-message-bubble small {
  color: #a1a1aa;
}

.ai-message-row.is-assistant.is-dark .ai-message-content :deep(code) {
  background: rgba(39, 39, 42, 0.96);
}

.ai-message-row.is-assistant.is-dark .ai-message-content :deep(pre) {
  background: rgba(9, 9, 11, 0.92);
}

.ai-message-row.is-assistant.is-dark .ai-message-content :deep(blockquote) {
  color: #d4d4d8;
  border-left-color: rgba(248, 113, 113, 0.42);
}

.ai-message-row.is-assistant.is-dark .ai-message-content :deep(a) {
  color: #fca5a5;
}

.ai-stream-cursor {
  display: inline-block;
  width: 7px;
  height: 1em;
  margin-left: 3px;
  border-radius: 999px;
  background: currentColor;
  vertical-align: -0.12em;
  animation: ai-cursor-blink 0.9s ease-in-out infinite;
}

@keyframes ai-cursor-blink {
  0%, 35% { opacity: 1; }
  50%, 100% { opacity: 0.18; }
}
</style>
