<script setup lang="ts">
import { ref } from 'vue'
import type { AssistantSession } from '../../../../api/ai/assistant/index'
import PoseLabIcon from '../../_components/PoseLabIcon.vue'
import { formatAssistantSessionTime } from '../model'

const props = defineProps<{
  sessions: AssistantSession[]
  activeSession: AssistantSession | null
  preview: string
}>()

const emit = defineEmits<{
  (event: 'new'): void
  (event: 'select', session: AssistantSession): void
  (event: 'remove', session: AssistantSession): void
}>()

const expanded = ref(false)
const pendingDeleteSession = ref<AssistantSession | null>(null)

const toggleExpanded = () => {
  expanded.value = !expanded.value
}

const handleNew = () => {
  expanded.value = false
  emit('new')
}

const handleSelect = (session: AssistantSession) => {
  expanded.value = false
  emit('select', session)
}

const requestRemove = (session: AssistantSession) => {
  pendingDeleteSession.value = session
}

const cancelRemove = () => {
  pendingDeleteSession.value = null
}

const confirmRemove = () => {
  if (!pendingDeleteSession.value) {
    return
  }
  const session = pendingDeleteSession.value
  pendingDeleteSession.value = null
  emit('remove', session)
}
</script>

<template>
  <view class="assistant-session-strip">
    <view class="assistant-session-trigger" @tap="toggleExpanded">
      <view class="assistant-session-trigger__copy">
        <text class="assistant-session-trigger__label">当前会话</text>
        <text class="assistant-session-trigger__title">{{ props.activeSession?.title || '开始新的训练对话' }}</text>
        <text class="assistant-session-trigger__desc">{{ props.preview }}</text>
      </view>
      <view class="assistant-session-trigger__meta">
        <text class="assistant-session-trigger__count">{{ props.sessions.length }} 条</text>
        <view class="assistant-session-trigger__arrow">
          <PoseLabIcon
            name="arrow"
            class="assistant-session-trigger__arrow-icon"
            :class="{ 'assistant-session-trigger__arrow-icon--expanded': expanded }"
          />
        </view>
      </view>
    </view>

    <view v-if="expanded" class="assistant-session-dropdown">
      <view class="assistant-session-dropdown__new" @tap="handleNew">
        <view class="assistant-session-dropdown__new-icon">+</view>
        <view class="assistant-session-dropdown__new-copy">
          <text class="assistant-session-dropdown__new-title">开始新对话</text>
          <text class="assistant-session-dropdown__new-desc">新开一段训练教练会话</text>
        </view>
      </view>

      <scroll-view v-if="props.sessions.length" class="assistant-session-dropdown__scroll" scroll-y :show-scrollbar="false">
        <view class="assistant-session-dropdown__list">
          <view
            v-for="session in props.sessions"
            :key="String(session.sessionId)"
            class="assistant-session-item"
            :class="{
              'assistant-session-item--active': String(session.sessionId || '') === String(props.activeSession?.sessionId || '')
            }"
            @tap="handleSelect(session)"
          >
            <view class="assistant-session-item__copy">
              <text class="assistant-session-item__title">{{ session.title || '训练对话' }}</text>
              <text class="assistant-session-item__desc">{{ session.lastMessagePreview || '继续这段训练问题。' }}</text>
            </view>
            <view class="assistant-session-item__side">
              <text class="assistant-session-item__time">{{ formatAssistantSessionTime(session.lastMessageTime) || '刚刚' }}</text>
              <view class="assistant-session-item__remove" @tap.stop="requestRemove(session)">
                <text class="assistant-session-item__remove-text">×</text>
              </view>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>

    <view v-if="pendingDeleteSession" class="assistant-dialog-mask" @tap="cancelRemove">
      <view class="assistant-dialog" @tap.stop>
        <text class="assistant-dialog__title">删除这段对话？</text>
        <text class="assistant-dialog__desc">“{{ pendingDeleteSession.title || '该会话' }}” 删除后将无法恢复。</text>
        <view class="assistant-dialog__actions">
          <view class="assistant-dialog__button assistant-dialog__button--ghost" @tap="cancelRemove">
            <text class="assistant-dialog__button-text assistant-dialog__button-text--ghost">取消</text>
          </view>
          <view class="assistant-dialog__button assistant-dialog__button--danger" @tap="confirmRemove">
            <text class="assistant-dialog__button-text">删除</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>
