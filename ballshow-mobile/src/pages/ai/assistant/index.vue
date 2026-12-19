<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { onLoad, onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../../_components/AppPageHeader.vue'
import MobileStateCard from '../../_components/MobileStateCard.vue'
import { AI_PAGE_ROUTES } from '../../../utils/pageRoutes'
import { getCurrentPageUrl, openLoginPage } from '../../../utils/auth'
import { extractExplicitMobileRouteCommand, navigateByMobileAgent } from '../../../utils/ai/mobile-agent'
import { resolveErrorMessage } from '../../../utils/format'
import {
  buildLobsterAssistantHandoffReply,
  clearLobsterAssistantHandoff,
  createLobsterAssistantHandoffAgentContext,
  loadLobsterAssistantHandoff,
  type StoredLobsterAssistantHandoff
} from '../../../hooks/ai/mobile-agent/lobsterAssistantHandoff'
import { useAssistantPage } from './useAssistantPage'
import { assistantConversationHint, createAssistantAgentContext } from './content'
import { createLocalAssistantMessage } from './model'
import AssistantSessionStrip from './_components/AssistantSessionStrip.vue'
import AssistantThread from './_components/AssistantThread.vue'
import AssistantComposer from './_components/AssistantComposer.vue'
import ReportRun from './_components/ReportRun.vue'
import './index.scss'

const {
  loading,
  sending,
  errorMessage,
  inputText,
  sessions,
  activeSession,
  messages,
  latestPlan,
  actionSteps,
  followUpPrompts,
  isLoggedIn,
  hasConversation,
  canSend,
  starterPrompts,
  refreshPage,
  createNewConversation,
  selectSession,
  removeSession,
  sendMessage,
  stopGenerating
} = useAssistantPage()

const pendingHandoff = ref<StoredLobsterAssistantHandoff | null>(null)
const scrollIntoView = ref('')
const scrollTop = ref(0)
let scrollTimer: ReturnType<typeof setTimeout> | null = null

const getLatestMessageAnchor = () => {
  const lastMessage = messages.value[messages.value.length - 1]
  return lastMessage ? `assistant-msg-${lastMessage.id}` : ''
}

const scrollToLatestMessage = () => {
  if (scrollTimer) {
    clearTimeout(scrollTimer)
  }
  scrollTimer = setTimeout(async () => {
    const anchor = getLatestMessageAnchor()
    if (!anchor) {
      return
    }
    scrollIntoView.value = ''
    await nextTick()
    scrollIntoView.value = anchor
    scrollTop.value = 100000 + messages.value.length * 1000 + (Date.now() % 1000)
  }, 80)
}

const sessionPreview = computed(() => {
  if (loading.value) {
    return '正在同步训练管家会话...'
  }

  if (activeSession.value?.lastMessagePreview) {
    return activeSession.value.lastMessagePreview
  }

  if (hasConversation.value) {
    return '继续当前训练对话'
  }

  return '开始新的训练对话，追问训练、姿态、球探和 ReID。'
})

const composerHint = computed(() => {
  if (sending.value) {
    return '训练管家正在整理建议'
  }

  if (errorMessage.value) {
    return errorMessage.value
  }

  return assistantConversationHint
})

const openLogin = () => {
  openLoginPage({ redirect: getCurrentPageUrl() })
}

const openRoute = async (path: string) => {
  if (!path) {
    return
  }

  try {
    await navigateByMobileAgent(path)
  } catch (error) {
    uni.showToast({ title: resolveErrorMessage(error, '页面暂时无法打开'), icon: 'none' })
  }
}

const handleSend = async () => {
  const explicitRoute = extractExplicitMobileRouteCommand(inputText.value)
  if (explicitRoute) {
    inputText.value = ''
    await openRoute(explicitRoute)
    return
  }

  const handoff = pendingHandoff.value
  await sendMessage(
    undefined,
    handoff ? createLobsterAssistantHandoffAgentContext(handoff, createAssistantAgentContext()) : undefined
  )
  pendingHandoff.value = null
  await nextTick()
  scrollToLatestMessage()
}

const handleSendPrompt = async (prompt: string) => {
  const handoff = pendingHandoff.value
  await sendMessage(
    prompt,
    handoff ? createLobsterAssistantHandoffAgentContext(handoff, createAssistantAgentContext()) : undefined
  )
  pendingHandoff.value = null
  await nextTick()
  scrollToLatestMessage()
}

const decodeQueryValue = (value: unknown) => {
  try {
    return decodeURIComponent(String(value || '')).trim()
  } catch {
    return String(value || '').trim()
  }
}

const applyPendingHandoff = async () => {
  const handoff = pendingHandoff.value
  if (!handoff) {
    return
  }

  const assistantMessageId = `lobster-handoff-${handoff.id}-assistant`
  if (messages.value.some((item) => item.id === assistantMessageId)) {
    return
  }

  const assistantMessage = {
    ...createLocalAssistantMessage('assistant', buildLobsterAssistantHandoffReply(handoff)),
    id: assistantMessageId,
    modelName: 'OpenClaw',
    streamStatus: 'done'
  }

  messages.value = [...messages.value, assistantMessage]
  if (!inputText.value.trim()) {
    inputText.value = handoff.prompt
  }
  await nextTick()
  scrollToLatestMessage()
}

const refreshPageWithHandoff = async () => {
  await refreshPage()
  await applyPendingHandoff()
}

const refreshPageWithHandoffAndScroll = async () => {
  await refreshPageWithHandoff()
  await nextTick()
  scrollToLatestMessage()
}

onLoad((query) => {
  const handoffId = decodeQueryValue(query?.handoffId)
  const handoff = handoffId ? loadLobsterAssistantHandoff(handoffId) : null
  if (handoff) {
    pendingHandoff.value = handoff
    inputText.value = handoff.prompt
    clearLobsterAssistantHandoff(handoff.id)
    return
  }

  const prompt = decodeQueryValue(query?.prompt)
  if (prompt) {
    inputText.value = prompt
  }
})

onShow(() => {
  void refreshPageWithHandoffAndScroll()
})

onPullDownRefresh(async () => {
  await refreshPageWithHandoffAndScroll()
  uni.stopPullDownRefresh()
})

watch(
  () => {
    const lastMessage = messages.value[messages.value.length - 1]
    return `${messages.value.length}:${lastMessage?.id || ''}:${lastMessage?.content?.length || 0}:${loading.value ? 1 : 0}`
  },
  scrollToLatestMessage,
  { flush: 'post' }
)

onUnmounted(() => {
  if (scrollTimer) {
    clearTimeout(scrollTimer)
  }
})
</script>

<template>
  <view class="assistant-page">
    <AppPageHeader subtitle="训练管家" :back-url="AI_PAGE_ROUTES.center" />

    <view class="assistant-page__body">
      <template v-if="!isLoggedIn">
        <view class="assistant-state">
          <MobileStateCard
            title="登录后使用训练管家"
            message="登录后可继续训练对话、查看历史会话，并直接跳去互动训练、姿态报告、球探对标和 ReID 页面。"
            button-text="去登录"
            @action="openLogin"
          />
        </view>
      </template>

      <template v-else>
        <AssistantSessionStrip
          :sessions="sessions"
          :active-session="activeSession"
          :preview="sessionPreview"
          @new="createNewConversation"
          @select="selectSession"
          @remove="removeSession"
        />

        <view v-if="errorMessage && !hasConversation" class="assistant-state">
          <MobileStateCard title="训练管家提示" :message="errorMessage" tone="error" />
        </view>

        <AssistantThread
          :loading="loading"
          :has-conversation="hasConversation"
          :latest-plan="latestPlan"
          :action-steps="actionSteps"
          :messages="messages"
          :follow-up-prompts="followUpPrompts"
          :starter-prompts="starterPrompts"
          :scroll-into-view="scrollIntoView"
          :scroll-top="scrollTop"
          @send-prompt="handleSendPrompt"
          @open-route="openRoute"
        />
        <ReportRun :session-id="activeSession?.sessionId" :streaming="sending" />
      </template>
    </view>

    <AssistantComposer
      v-if="isLoggedIn"
      v-model="inputText"
      :sending="sending"
      :can-send="canSend"
      :hint="composerHint"
      @send="handleSend"
      @stop="stopGenerating"
    />
  </view>
</template>
