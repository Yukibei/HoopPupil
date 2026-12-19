<script setup lang="ts">
import AssistantCoachAvatar from './AssistantCoachAvatar.vue'
import { assistantCoachName, assistantCoachRole, assistantWelcomeMessage } from '../content'

const props = defineProps<{
  starterPrompts: readonly string[]
}>()

const emit = defineEmits<{
  (event: 'send-prompt', prompt: string): void
}>()
</script>

<template>
  <view class="assistant-empty">
    <view class="assistant-empty__identity">
      <view class="assistant-empty__avatar">
        <AssistantCoachAvatar />
      </view>
      <text class="assistant-empty__name">{{ assistantCoachName }}</text>
      <text class="assistant-empty__role">{{ assistantCoachRole }}</text>
    </view>

    <view class="assistant-empty__bubble">
      <text class="assistant-empty__bubble-text">{{ assistantWelcomeMessage }}</text>
    </view>

    <view class="assistant-empty__prompts">
      <view
        v-for="prompt in props.starterPrompts"
        :key="prompt"
        class="assistant-empty__prompt"
        @tap="emit('send-prompt', prompt)"
      >
        <text class="assistant-empty__prompt-text">{{ prompt }}</text>
      </view>
    </view>
  </view>
</template>
