<template>
  <div ref="messageListRef" class="ai-panel-messages" :class="{ 'is-dark': isDark }">
    <div v-if="loading" class="ai-empty">正在加载会话...</div>

    <template v-else-if="messages.length">
      <template v-for="message in messages" :key="message.id">
        <AiFollowUpPrompts
          v-if="message.messageType === 'followUp' && message.followUpPrompts?.length"
          :prompts="message.followUpPrompts"
          :is-dark="isDark"
          @select="emit('pick-prompt', $event)"
        />
        <AiMessageBubble
          v-else-if="message.messageType !== 'followUp'"
          :message="message"
          :is-dark="isDark"
          :resume-disabled="resumeDisabled"
          @resume="emit('resume', $event)"
          @stop-stale-run="emit('stop-stale-run', $event)"
          @confirm-page-action="emit('confirm-page-action', $event)"
        />
      </template>
    </template>

    <div v-else-if="errorMessage" class="ai-empty ai-empty-error">
      <strong>会话加载失败</strong>
      <span>{{ errorMessage }}</span>
    </div>

    <div
      v-else
      class="ai-empty ai-empty-start"
      :class="{
        'ai-empty-start--immersive': immersiveEmpty,
        'ai-empty-start--landing': immersiveEmpty && landingLayout === 'center-stage'
      }"
    >
      <div
        class="ai-empty-sphere"
        :class="{ 'ai-empty-sphere--landing': immersiveEmpty && landingLayout === 'center-stage' }"
        aria-hidden="true"
      >
        <AiOrganicSphere
          :state="activityState"
          :is-dark="isDark"
          :size="96"
        />
      </div>

      <component
        :is="showStarterToggle ? 'button' : 'div'"
        class="ai-empty-hero"
        :class="{
          'ai-empty-hero--landing': immersiveEmpty && landingLayout === 'center-stage',
          'ai-empty-hero--interactive': showStarterToggle,
          'is-expanded': starterExpanded
        }"
        :type="showStarterToggle ? 'button' : undefined"
        @click="toggleStarterPrompts"
      >
        <span class="ai-empty-kicker">{{ AI_BRAND_NAME_EN }}</span>
        <strong class="ai-empty-title">
          {{ immersiveEmpty && landingLayout === 'center-stage' ? AI_BRAND_NAME_CN : '今天我能帮你做什么？' }}
        </strong>
        <span class="ai-empty-copy">
          {{
            immersiveEmpty && landingLayout === 'center-stage'
              ? '从这里开始一段对话，或先点下方快捷入口，直接进入你想聊的主题。'
              : '直接输入问题、需求或任务，也可以展开下方快捷指令，选择一个入口开始。'
          }}
        </span>
        <span v-if="showStarterToggle" class="ai-empty-toggle">
          <span>{{ starterExpanded ? '收起快捷指令' : '展开快捷指令' }}</span>
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <path d="M4.5 7 9 11.5 13.5 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
      </component>

      <AiStarterPrompts
        v-if="showStarterPrompts"
        :prompts="starterPrompts"
        :disabled="starterPromptsDisabled"
        :is-dark="isDark"
        :layout="starterLayout"
        @select="emit('pick-prompt', $event)"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import AiOrganicSphere from '../AiOrganicSphere.vue'
import AiFollowUpPrompts from './AiFollowUpPrompts.vue'
import AiMessageBubble from './AiMessageBubble.vue'
import AiStarterPrompts from './AiStarterPrompts.vue'
import {
  AI_BRAND_NAME_CN,
  AI_BRAND_NAME_EN
} from '../support/aiBrand.js'

const props = defineProps({
  loading: { type: Boolean, default: false },
  isDark: { type: Boolean, default: false },
  errorMessage: { type: String, default: '' },
  messages: { type: Array, default: () => [] },
  starterPrompts: { type: Array, default: () => [] },
  starterPromptsDisabled: { type: Boolean, default: false },
  immersiveEmpty: { type: Boolean, default: false },
  landingLayout: { type: String, default: 'default' },
  starterLayout: { type: String, default: 'grouped' },
  starterCollapsible: { type: Boolean, default: false },
  activityState: { type: String, default: 'idle' },
  resumeDisabled: { type: Boolean, default: false }
})

const emit = defineEmits(['pick-prompt', 'resume', 'stop-stale-run', 'confirm-page-action'])
const messageListRef = ref(null)
const starterExpanded = ref(false)

const isEmptyReady = computed(() => !props.loading && !props.errorMessage && props.messages.length === 0)
const showStarterToggle = computed(() => props.starterCollapsible && isEmptyReady.value && props.starterPrompts.length > 0)
const showStarterPrompts = computed(() => props.starterPrompts.length > 0 && (!showStarterToggle.value || starterExpanded.value))

function toggleStarterPrompts() {
  if (!showStarterToggle.value) return
  starterExpanded.value = !starterExpanded.value
}

function scrollToBottom() {
  nextTick(() => {
    if (!messageListRef.value) return
    messageListRef.value.scrollTop = messageListRef.value.scrollHeight
  })
}

// 监听消息数量变化（而非引用），确保新消息、加载历史消息都能触发滚动
watch(() => props.messages.length, scrollToBottom, { immediate: true })

// 面板打开/组件挂载时，确保滚动到最新消息
onMounted(() => {
  // 双重 nextTick: 等待 DOM 渲染 + 消息列表高度计算完成
  nextTick(() => nextTick(scrollToBottom))
})
watch(
  () => `${isEmptyReady.value}:${props.starterCollapsible}:${props.starterPrompts.length}`,
  () => {
    starterExpanded.value = props.starterCollapsible ? false : true
  },
  { immediate: true }
)
</script>

<style scoped>
.ai-panel-messages {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  overflow-y: auto;
  background:
    radial-gradient(circle at top, rgba(191, 219, 254, 0.48), transparent 30%),
    linear-gradient(180deg, rgba(249, 251, 255, 0.94), rgba(240, 246, 255, 0.86));
}

.ai-panel-messages.is-dark {
  background:
    radial-gradient(circle at top, rgba(127, 29, 29, 0.18), transparent 32%),
    linear-gradient(180deg, rgba(6, 6, 8, 0.98), rgba(9, 9, 11, 0.99) 42%, rgba(12, 12, 14, 0.99));
}

.ai-panel-messages::-webkit-scrollbar {
  width: 6px;
}

.ai-panel-messages::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.36);
}

.ai-panel-messages.is-dark::-webkit-scrollbar-thumb {
  background: rgba(248, 113, 113, 0.24);
}

.ai-empty {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #5d6d86;
  text-align: center;
}

.ai-empty strong {
  color: #11213c;
  font-size: 16px;
}

.ai-empty span {
  font-size: 13px;
  line-height: 1.64;
}

.ai-empty-start {
  width: 100%;
  min-height: unset;
  align-items: stretch;
  justify-content: flex-start;
  gap: 20px;
  text-align: left;
  padding-top: 2px;
}

.ai-empty-start--immersive {
  gap: 24px;
}

.ai-empty-start--landing {
  align-items: center;
  justify-content: center;
  text-align: center;
}

.ai-empty-sphere {
  width: 100%;
  display: flex;
  justify-content: center;
}

.ai-empty-sphere--landing {
  margin-top: 4px;
}

.ai-empty-hero {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  border: 1px solid rgba(37, 99, 235, 0.12);
  border-radius: 18px;
  background:
    radial-gradient(circle at top right, rgba(191, 219, 254, 0.3), transparent 48%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(244, 248, 255, 0.92));
}

.ai-empty-hero--interactive {
  width: 100%;
  margin: 0;
  font: inherit;
  color: inherit;
  box-sizing: border-box;
  cursor: pointer;
  text-align: left;
  appearance: none;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}

.ai-empty-hero--interactive:hover,
.ai-empty-hero--interactive:focus-visible {
  transform: translateY(-1px);
  border-color: rgba(37, 99, 235, 0.2);
  box-shadow: 0 16px 28px rgba(37, 99, 235, 0.08);
  outline: none;
}

.ai-empty-hero--landing {
  align-items: center;
  width: 100%;
  max-width: 840px;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
}

.ai-empty-title,
.ai-empty-hero strong {
  font-size: 18px;
  line-height: 1.35;
  color: #10213f;
}

.ai-empty-kicker {
  max-width: none;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.16em;
  color: #3b6ac2;
}

.ai-empty-copy {
  max-width: none;
  color: #55657f;
}

.ai-empty-toggle {
  display: inline-flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 4px;
  color: #3562b3;
  font-size: 12px;
  font-weight: 700;
}

.ai-empty-toggle svg {
  width: 16px;
  height: 16px;
  transition: transform 0.18s ease;
}

.ai-empty-hero.is-expanded .ai-empty-toggle svg {
  transform: rotate(180deg);
}

.ai-empty-error strong {
  color: #b42318;
}

.ai-empty-error span {
  max-width: 300px;
  color: #8b1e16;
}

.ai-panel-messages.is-dark .ai-empty {
  color: #c8cbd3;
}

.ai-panel-messages.is-dark .ai-empty strong {
  color: #f7f7f8;
}

.ai-panel-messages.is-dark .ai-empty-hero {
  border-color: rgba(248, 113, 113, 0.1);
  background:
    radial-gradient(circle at top right, rgba(127, 29, 29, 0.18), transparent 48%),
    linear-gradient(180deg, rgba(18, 18, 22, 0.96), rgba(10, 10, 12, 0.99));
}

.ai-panel-messages.is-dark .ai-empty-hero--landing {
  background: transparent;
}

.ai-panel-messages.is-dark .ai-empty-hero--interactive:hover,
.ai-panel-messages.is-dark .ai-empty-hero--interactive:focus-visible {
  border-color: rgba(248, 113, 113, 0.2);
  box-shadow: 0 16px 28px rgba(127, 29, 29, 0.18);
}

.ai-panel-messages.is-dark .ai-empty-kicker,
.ai-panel-messages.is-dark .ai-empty-toggle {
  color: #fca5a5;
}

.ai-panel-messages.is-dark .ai-empty-copy {
  color: #b4b4bb;
}

.ai-panel-messages.is-dark .ai-empty-error strong {
  color: #fecaca;
}

.ai-panel-messages.is-dark .ai-empty-error span {
  color: #fca5a5;
}
</style>
