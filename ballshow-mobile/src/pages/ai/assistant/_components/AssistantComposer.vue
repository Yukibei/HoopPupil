<script setup lang="ts">
const props = defineProps<{
  modelValue: string
  sending: boolean
  canSend: boolean
  hint: string
}>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
  (event: 'send'): void
  (event: 'stop'): void
}>()

const resolveInputValue = (event: Event) => {
  const payload = event as Event & { detail?: { value?: string } }
  return payload.detail?.value ?? ''
}
</script>

<template>
  <view class="assistant-composer">
    <view class="assistant-composer__shell">
      <view class="assistant-composer__toolbar">
        <view class="assistant-composer__hint">
          <text class="assistant-composer__hint-text">{{ sending ? 'AI 正在回复中' : hint }}</text>
        </view>
        <text class="assistant-composer__caption">训练管家</text>
      </view>

      <textarea
        class="assistant-composer__input"
        :value="props.modelValue"
        maxlength="500"
        auto-height
        placeholder="问训练管家：今天先练什么？为什么弧度偏低？"
        @input="emit('update:modelValue', resolveInputValue($event))"
      />

      <view class="assistant-composer__actions">
        <view class="assistant-composer__ghost-chip">
          <text class="assistant-composer__ghost-chip-text">支持追问训练、姿态、球探</text>
        </view>

        <view v-if="sending" class="assistant-composer__button assistant-composer__button--ghost" @tap="emit('stop')">
          <text class="assistant-composer__button-text">停止</text>
        </view>
        <view
          v-else
          class="assistant-composer__button"
          :class="{ 'assistant-composer__button--disabled': !canSend }"
          @tap="canSend && emit('send')"
        >
          <text class="assistant-composer__button-text">发送</text>
        </view>
      </view>
    </view>
  </view>
</template>
