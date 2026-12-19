<script setup lang="ts">
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import type { AssistantActionStep } from '../../../../api/ai/assistant/index'
import type { AssistantViewMessage } from '../model'
import AssistantConversationPanel from './AssistantConversationPanel.vue'
import AssistantLandingPanel from './AssistantLandingPanel.vue'

const props = defineProps<{
  loading: boolean
  hasConversation: boolean
  latestPlan: string
  actionSteps: AssistantActionStep[]
  messages: AssistantViewMessage[]
  followUpPrompts: string[]
  starterPrompts: readonly string[]
  scrollIntoView: string
  scrollTop: number
}>()

const emit = defineEmits<{
  (event: 'send-prompt', prompt: string): void
  (event: 'open-route', path: string): void
}>()
</script>

<template>
  <scroll-view
    class="assistant-thread"
    :class="{ 'assistant-thread--conversation': props.hasConversation }"
    scroll-y
    :scroll-into-view="props.scrollIntoView"
    :scroll-top="props.scrollTop"
    scroll-with-animation
    :show-scrollbar="false"
  >
    <view class="assistant-thread__content">
      <view v-if="props.loading && !props.hasConversation" class="assistant-state assistant-state--loading">
        <MobileStateCard message="训练管家正在同步会话..." />
      </view>

      <AssistantLandingPanel
        v-else-if="!props.hasConversation"
        :starter-prompts="props.starterPrompts"
        @send-prompt="emit('send-prompt', $event)"
      />

      <AssistantConversationPanel
        v-else
        :latest-plan="props.latestPlan"
        :action-steps="props.actionSteps"
        :messages="props.messages"
        :follow-up-prompts="props.followUpPrompts"
        @send-prompt="emit('send-prompt', $event)"
        @open-route="emit('open-route', $event)"
      />
    </view>
  </scroll-view>
</template>
