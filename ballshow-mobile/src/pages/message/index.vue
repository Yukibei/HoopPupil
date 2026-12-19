<script setup lang="ts">
import { computed, ref } from 'vue'
import { onHide, onPullDownRefresh, onShow, onUnload } from '@dcloudio/uni-app'
import AppPageHeader from '../_components/AppPageHeader.vue'
import HomeTopBar from '../index/_components/HomeTopBar.vue'
import MobileActionButton from '../_components/MobileActionButton.vue'
import MobileCardSkeleton from '../_components/MobileCardSkeleton.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import MobileTabBar from '../_components/MobileTabBar.vue'
import MessageInlineIcon from './_components/MessageInlineIcon.vue'
import { useAuthStore } from '../../store/auth'
import { useMessageStore } from '../../store/message'
import {
  AI_PAGE_ROUTES,
  COMMUNITY_PAGE_ROUTES,
  resolvePoseTrainingEntry,
  resolvePoseTrainingRoute
} from '../../utils/pageRoutes'
import { resolveRuntimePlatform } from '../../utils/platform'
import { initGlobalCallFloatingWindow } from '../../utils/app/call-floating/service'
import { useMessagePage } from './useMessagePage'

type FilterKey = 'all' | 'unread' | 'pinned'

interface HeroSignal {
  key: string
  label: string
  value: string
  hint: string
}

interface AssistantShortcut {
  key: string
  title: string
  description: string
  action: string
  path: string
}

const authStore = useAuthStore()
const messageStore = useMessageStore()
const {
  loading,
  errorMessage,
  contacts,
  openLogin,
  loadMessagePage,
  startAutoRefresh,
  stopAutoRefresh,
  openContact
} = useMessagePage()
const poseTrainingRoute = resolvePoseTrainingRoute()
const poseTrainingEntry = resolvePoseTrainingEntry()
const isAppPlus = resolveRuntimePlatform() === 'app-plus'

const activeFilter = ref<FilterKey>('all')
const isLoggedIn = computed(() => authStore.isLoggedIn)
const unreadCount = computed(() => messageStore.unreadCount)
const unreadContactCount = computed(() => contacts.value.filter((item) => item.unreadCount > 0).length)
const pinnedContactCount = computed(() => contacts.value.filter((item) => item.isPinned).length)
const latestContact = computed(() => contacts.value[0] || null)

const filterTabs = computed(() => [
  { key: 'all' as const, label: '全部', count: contacts.value.length },
  { key: 'unread' as const, label: '未读', count: unreadContactCount.value },
  { key: 'pinned' as const, label: '置顶', count: pinnedContactCount.value }
])

const visibleContacts = computed(() => {
  if (activeFilter.value === 'unread') return contacts.value.filter((item) => item.unreadCount > 0)
  if (activeFilter.value === 'pinned') return contacts.value.filter((item) => item.isPinned)
  return contacts.value
})

const heroDescription = computed(() => 'Synthesizing drill metrics. Optimal release path calculated.')

const heroSignals = computed<HeroSignal[]>(() => [
  {
    key: 'reply',
    label: '待处理',
    value: !isLoggedIn.value ? '登录后查看' : `${unreadCount.value}`,
    hint: !isLoggedIn.value ? '登录后开启会话分流' : `${unreadContactCount.value} 个会话需要优先处理`
  },
  {
    key: 'coach',
    label: 'AI 提醒',
    value: !isLoggedIn.value ? '待登录' : '已同步',
    hint: !isLoggedIn.value ? '登录后同步训练建议' : '今日训练建议已进入消息流'
  },
  {
    key: 'latest',
    label: '最新会话',
    value: latestContact.value?.name || '等待新消息',
    hint: latestContact.value?.sendTime ? `${latestContact.value.sendTime} 更新` : '当前还没有新的会话更新'
  }
])

const assistantShortcuts = computed<AssistantShortcut[]>(() => [
  {
    key: 'coach',
    title: 'AI 管家建议',
    description: isLoggedIn.value ? '直接进入训练管家对话页，继续问今日训练重点和动作纠偏。' : '登录后进入训练管家，查看 AI 建议。',
    action: '查看建议',
    path: AI_PAGE_ROUTES.assistant
  },
  {
    key: 'training',
    title: poseTrainingEntry.title === '训练校验' ? '继续训练校验' : '继续互动训练',
    description: poseTrainingEntry.description,
    action: poseTrainingEntry.title === '训练校验' ? '去校验' : '继续训练',
    path: poseTrainingRoute
  },
  {
    key: 'community',
    title: '社区互动提醒',
    description: '把热聊、回复和消息入口连起来，减少从社区回消息的跳转成本。',
    action: '打开社区',
    path: COMMUNITY_PAGE_ROUTES.center
  }
])

const setFilter = (filter: FilterKey) => {
  activeFilter.value = filter
}

const openUserPicker = () => {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }

  uni.navigateTo({ url: '/pages/message/users' })
}

const openShortcut = (path: string) => {
  if (!isLoggedIn.value && path !== COMMUNITY_PAGE_ROUTES.center) {
    openLogin()
    return
  }

  if (path === COMMUNITY_PAGE_ROUTES.center) {
    authStore.switchTab('community', path)
    return
  }

  uni.navigateTo({ url: path })
}

const refreshPage = async (force = false) => {
  authStore.bootstrap()
  authStore.setActiveTab('message')
  await loadMessagePage({ force })
  startAutoRefresh()
}

const getAvatarText = (name: string) => name.slice(0, 1) || '聊'

const initFloatingWindowSafely = () => {
  try {
    initGlobalCallFloatingWindow()
  } catch (error) {
    console.warn('[ballshow-mobile][message] init call floating failed', error)
  }
}

onShow(() => {
  void refreshPage()
  initFloatingWindowSafely()
  setTimeout(initFloatingWindowSafely, 260)
})
onHide(() => { stopAutoRefresh() })
onUnload(() => { stopAutoRefresh() })

onPullDownRefresh(async () => {
  await refreshPage(true)
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="msg-page">
    <HomeTopBar v-if="isAppPlus" wordmark="消息中心" @notify="openUserPicker">
      <template #right>
        <MessageInlineIcon name="plus" class="msg-header-action__icon" />
      </template>
    </HomeTopBar>
    <AppPageHeader v-else subtitle="消息中心">
      <view class="msg-header-action">
        <MessageInlineIcon name="plus" class="msg-header-action__icon" />
      </view>
    </AppPageHeader>

    <view class="msg-hero">
      <view class="msg-hero__mesh">
        <svg viewBox="0 0 400 300" preserveAspectRatio="none" class="msg-hero__mesh-svg">
          <defs>
            <pattern id="msgGrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="0.8" />
            </pattern>
          </defs>
          <rect width="400" height="300" fill="url(#msgGrid)" />
        </svg>
      </view>

      <view class="msg-hero__spotlight" />
      <view class="msg-hero__orb msg-hero__orb--primary" />
      <view class="msg-hero__orb msg-hero__orb--accent" />

      <view class="msg-hero__content">
        <view class="msg-hero__badge">
          <text class="msg-hero__badge-dot" />
          <text class="msg-hero__badge-text">AI Active Control</text>
        </view>

        <text class="msg-hero__title">Your AI Command</text>
        <text class="msg-hero__desc">{{ heroDescription }}</text>
      </view>
    </view>

    <view class="msg-stack">
      <view class="msg-copilot-grid">
        <view class="msg-copilot" @tap="openShortcut(assistantShortcuts[0].path)">
          <view class="msg-copilot__ghost-mark">
            <MessageInlineIcon name="bot" class="msg-copilot__ghost-mark-icon" />
          </view>
          <view class="msg-copilot__icon-block">
            <MessageInlineIcon name="bot" class="msg-copilot__icon-svg" />
          </view>
          <text class="msg-copilot__title">Coach AI Copilot</text>
          <text class="msg-copilot__desc">{{ assistantShortcuts[0].description }}</text>
          <view class="msg-copilot__footer">
            <MobileActionButton compact @tap.stop="openShortcut(assistantShortcuts[0].path)">
              <view class="msg-copilot__button-content">
                <MessageInlineIcon name="analytics" class="msg-copilot__button-icon" />
                <text>{{ assistantShortcuts[0].action }}</text>
              </view>
            </MobileActionButton>
            <MobileActionButton compact variant="ghost" @tap.stop="openShortcut(assistantShortcuts[1].path)">
              <view class="msg-copilot__button-content">
                <MessageInlineIcon name="chat" class="msg-copilot__button-icon msg-copilot__button-icon--ghost" />
                <text>{{ assistantShortcuts[1].action }}</text>
              </view>
            </MobileActionButton>
          </view>
        </view>

        <view class="msg-intel">
          <view class="msg-intel__head">
            <text class="msg-intel__eyebrow">Session Intel</text>
            <text class="msg-intel__subcopy">优先看这三条即时判断</text>
          </view>
          <view class="msg-intel__items">
            <view v-for="item in heroSignals" :key="item.key" class="msg-intel__item">
              <view class="msg-intel__item-row">
                <text class="msg-intel__item-label">{{ item.label }}</text>
                <text class="msg-intel__item-value">{{ item.value }}</text>
              </view>
              <text class="msg-intel__item-hint">{{ item.hint }}</text>
            </view>
          </view>
        </view>
      </view>

      <view class="msg-shortcuts">
        <view
          v-for="item in assistantShortcuts.slice(1)"
          :key="item.key"
          class="msg-shortcut"
          @tap="openShortcut(item.path)"
        >
          <text class="msg-shortcut__title">{{ item.title }}</text>
          <text class="msg-shortcut__action">{{ item.action }}</text>
        </view>
      </view>

      <view v-if="isLoggedIn" class="msg-tabs">
        <view class="msg-tabs__track">
          <view
            v-for="item in filterTabs"
            :key="item.key"
            class="msg-tabs__item"
            :class="{ 'msg-tabs__item--active': activeFilter === item.key }"
            @tap="setFilter(item.key)"
          >
            <text class="msg-tabs__item-text">{{ item.label }}</text>
            <text v-if="item.count > 0" class="msg-tabs__item-count">{{ item.count }}</text>
          </view>
        </view>
      </view>

      <view class="msg-list">
        <view v-if="!isLoggedIn" class="msg-list__state">
          <MobileStateCard
            title="登录后查看消息"
            message="登录后可查看联系人、未读消息和继续对话入口。"
            button-text="去登录"
            @action="openLogin"
          />
        </view>

        <view v-else-if="errorMessage" class="msg-list__state">
          <MobileStateCard
            title="加载失败"
            :message="errorMessage"
            tone="error"
            button-text="重试"
            @action="refreshPage"
          />
        </view>

        <view v-else-if="loading && !contacts.length" class="msg-list__skeleton">
          <MobileCardSkeleton :count="4" />
        </view>

        <view v-else-if="!visibleContacts.length" class="msg-list__state msg-list__state--empty">
          <MobileStateCard message="当前筛选下暂无会话" />
        </view>

        <template v-else>
          <view
            v-for="contact in visibleContacts"
            :key="contact.id"
            class="msg-conv"
            @tap="openContact(contact)"
          >
            <view class="msg-conv__avatar-wrap">
              <image
                v-if="contact.avatar"
                class="msg-conv__avatar"
                :src="contact.avatar"
                mode="aspectFill"
                lazy-load
              />
              <view v-else class="msg-conv__avatar msg-conv__avatar--placeholder">
                <text class="msg-conv__avatar-text">{{ getAvatarText(contact.name) }}</text>
              </view>
              <view v-if="contact.isOnline" class="msg-conv__online-dot" />
            </view>

            <view class="msg-conv__body">
              <view class="msg-conv__row">
                <view class="msg-conv__name-group">
                  <text class="msg-conv__name">{{ contact.name }}</text>
                  <text v-if="contact.isPinned" class="msg-conv__role-tag">置顶</text>
                </view>
                <text class="msg-conv__time">{{ contact.sendTime }}</text>
              </view>

              <view class="msg-conv__row msg-conv__row--bottom">
                <text class="msg-conv__preview">{{ contact.content }}</text>
                <view v-if="contact.unreadCount > 0" class="msg-conv__badge">
                  <text class="msg-conv__badge-text">{{ contact.unreadCount > 99 ? '99+' : contact.unreadCount }}</text>
                </view>
                <view v-else-if="contact.isMuted" class="msg-conv__muted">
                  <MessageInlineIcon name="mute" class="msg-conv__muted-icon" />
                </view>
              </view>
            </view>
          </view>
        </template>
      </view>
    </view>
    <MobileTabBar />
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
