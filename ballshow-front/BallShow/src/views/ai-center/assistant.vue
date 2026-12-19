<template>
  <div class="assistant-page" :class="{ 'assistant-page--dark': isDarkTheme }">
    <section class="assistant-shell">
      <!-- 左侧面板: 助手能力与上下文 -->
      <aside class="assistant-sidebar">
        <div class="sidebar-sphere-zone">
          <AiOrganicSphere :state="sphereState" :is-dark="isDarkTheme" :size="112" />
          <div class="sphere-status-label">
            <span class="sphere-status-dot" :class="`sphere-status-dot--${sphereState}`" />
            <span>{{ sphereStateLabel }}</span>
          </div>
        </div>
        <AssistantWorkspacePanel
          :report-id="requestedReportId"
          @prompt="preparePrompt"
          @close="closeInsight"
          @request-player-search="startPlayerImageSearch"
        />
      </aside>

      <!-- 主区域: 对话与会话管理 -->
      <section class="assistant-stage">
        <div class="assistant-card-shell">
          <header class="assistant-stage__header">
            <div class="assistant-stage__identity">
              <h1>智能体工作区</h1>
              <span class="assistant-stage__status">
                <span class="sphere-status-dot" :class="`sphere-status-dot--${sphereState}`" />
                {{ sphereStateLabel }}
              </span>
            </div>
          <div ref="menuWrapRef" class="assistant-menu">
          <button
            type="button"
            class="assistant-menu__trigger"
            :class="{ 'is-active': menuOpen }"
            :disabled="chat.streaming.value"
            aria-label="会话菜单"
            @click="toggleMenu"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 8h12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
              <path d="M6 12h9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
              <path d="M6 16h12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
            </svg>
          </button>

          <div v-if="menuOpen" class="assistant-menu__panel">
            <button
              type="button"
              class="assistant-menu__item assistant-menu__item--new"
              :disabled="chat.streaming.value"
              @click="handleCreateNewConversation"
            >
              <div class="assistant-menu__item-topline">
                <strong>开始新对话</strong>
              </div>
              <div class="assistant-menu__item-plus">+</div>
            </button>

            <div class="assistant-menu__section-title">历史对话</div>

            <div class="assistant-menu__history-list">
              <template v-if="chat.sessions.value.length">
                <div
                  v-for="session in chat.sessions.value"
                  :key="session.sessionId"
                  class="assistant-menu__item"
                  :class="{
                    'is-active': session.sessionId === chat.activeSession.value?.sessionId,
                    'is-disabled': chat.streaming.value
                  }"
                  @click="handleSelectSession(session)"
                >
                  <div class="assistant-menu__item-topline">
                    <strong>{{ session.title }}</strong>
                    <span>{{ formatTime(session.lastMessageTime) }}</span>
                  </div>
                  <p class="assistant-menu__item-preview">{{ session.lastMessagePreview || '暂无摘要' }}</p>
                  <button
                    type="button"
                    class="assistant-menu__item-delete"
                    :disabled="chat.streaming.value"
                    aria-label="删除会话"
                    @click.stop="handleDeleteSession(session)"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M9 3h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                      <path d="M4 7h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                      <path d="M7 7l1 12h8l1-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
                      <path d="M10 11v4M14 11v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                    </svg>
                  </button>
                </div>
              </template>
              <div v-else class="assistant-menu__empty">暂无历史会话</div>
            </div>
          </div>
        </div>
          </header>

          <div v-if="playerImageSearchActive" class="assistant-player-search-request" role="status">
            <div>
              <strong>请上传一张球员图片</strong>
              <span>支持 JPG 或 PNG，最大 5MB。发送后会跳转到智能检索并自动开始匹配。</span>
            </div>
            <button type="button" aria-label="取消图片检索" @click="playerImageSearchActive = false">取消</button>
          </div>
          <AiChatWindow
            class="assistant-chat-window"
            :is-dark="isDarkTheme"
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
            :model-value="chat.inputText.value"
            :selected-files="chat.pendingAttachments.value"
            :history-open="chat.historyOpen.value"
            :can-send="chat.canSend.value"
            :streaming="chat.streaming.value"
            @update:model-value="chat.inputText.value = $event"
            @update:selected-files="chat.setPendingAttachments"
            @send="handleChatSend"
            @stop="chat.stopGenerating"
            @new-session="chat.createNewConversation"
            @delete-session="chat.deleteConversation"
            @select-session="chat.selectSession"
            @history-open="chat.setHistoryOpen"
            @pick-prompt="chat.sendStarterPrompt"
          />
        </div>
      </section>

      <p class="assistant-sr-only">
        页面保留会话、删除历史与流式返回主链路，默认进入新的聊天窗口。
      </p>
    </section>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AssistantWorkspacePanel from '@/components/ai-chat/workspace/AssistantWorkspacePanel.vue'
import AiOrganicSphere from '@/components/ai-chat/AiOrganicSphere.vue'
import useSettingsStore from '@/store/modules/settings'
import AiChatWindow from '@/components/ai-chat/panel/AiChatWindow.vue'
import { useFloatingAiChat } from '@/components/ai-chat/useFloatingAiChat'
import { formatAssistantSessionTime } from '@/api/ai/assistantSupport'
import { ElMessage } from '@/utils/element-message'
import {
  clearPlayerImageSearch,
  queuePlayerImageSearch
} from '@/components/ai-chat/reid/playerImageSearchHandoff.js'

const settingsStore = useSettingsStore()
const router = useRouter()
const chat = useFloatingAiChat(router)
const menuWrapRef = ref(null)
const menuOpen = ref(false)
const playerImageSearchActive = ref(false)

const isDarkTheme = computed(() => settingsStore.isDark || settingsStore.sideTheme === 'theme-dark')

// AI 生态球状态: 根据聊天状态动态切换
const sphereState = computed(() => {
  if (chat.streaming.value) return 'streaming'
  if (chat.loading.value) return 'thinking'
  return 'idle'
})

const sphereStateLabel = computed(() => {
  const map = { idle: '待命', thinking: '思考中', streaming: '生成中' }
  return map[sphereState.value] || '待命中'
})

const route = useRoute()
function closeInsight() {
  const { reportId, ...query } = route.query
  if (reportId) router.replace({ path: route.path, query })
}
const requestedReportId = computed(() => {
  const value = Number(route.query.reportId)
  return Number.isSafeInteger(value) && value > 0 ? value : undefined
})
function preparePrompt(content) { chat.inputText.value = content }
function startPlayerImageSearch() {
  playerImageSearchActive.value = true
  chat.inputText.value = ''
}

async function handleChatSend() {
  if (!playerImageSearchActive.value) {
    await chat.sendMessage()
    return
  }

  const files = chat.pendingAttachments.value
    .map((item) => item instanceof File ? item : item?.file)
    .filter((file) => file instanceof File)
  if (files.length !== 1) {
    ElMessage.warning('请只附加一张球员图片后发送')
    return
  }

  const [file] = files
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    ElMessage.warning('图片检索仅支持 JPG 或 PNG')
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.warning('图片不能超过 5MB')
    return
  }

  queuePlayerImageSearch(file)
  chat.setPendingAttachments([])
  playerImageSearchActive.value = false
  try {
    const navigationFailure = await router.push({ path: '/reid/smart-search', query: { mode: 'image' } })
    if (!navigationFailure && route.path === '/reid/smart-search') return
    clearPlayerImageSearch()
    chat.setPendingAttachments([file])
    playerImageSearchActive.value = true
    ElMessage.error('无法打开智能检索页面，请检查账号权限后重试')
  } catch {
    clearPlayerImageSearch()
    chat.setPendingAttachments([file])
    playerImageSearchActive.value = true
    ElMessage.error('无法打开智能检索页面，请稍后重试')
  }
}

function preparePlayerPrompt() {
  const id = Number(route.query.playerId)
  if (Number.isSafeInteger(id) && id > 0) {
    chat.inputText.value = `请查询球员 ID ${id} 的可用赛季，确认赛季后帮我生成数据解读。`
  }
}
watch(() => route.query.playerId, preparePlayerPrompt)

function handleCreateNewConversation() {
  menuOpen.value = false
  chat.createNewConversation()
}

function handleSelectSession(session) {
  chat.selectSession(session)
  menuOpen.value = false
}

function handleDeleteSession(session) {
  const title = session?.title || '该会话'
  if (!window.confirm(`确认删除"${title}"吗？`)) return
  chat.deleteConversation(session)
}

function formatTime(time) {
  return formatAssistantSessionTime(time)
}

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function handleDocumentPointerDown(event) {
  if (!menuWrapRef.value?.contains(event.target)) {
    menuOpen.value = false
  }
}

onMounted(async () => {
  chat.closePanel()
  await chat.ensureReady()
  if (!chat.activeSession.value && chat.messages.value.length === 0 && !chat.errorMessage.value) {
    chat.createNewConversation()
  }
  preparePlayerPrompt()
  document.addEventListener('mousedown', handleDocumentPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleDocumentPointerDown)
})
</script>

<style scoped lang="scss" src="./assistant.scss"></style>
