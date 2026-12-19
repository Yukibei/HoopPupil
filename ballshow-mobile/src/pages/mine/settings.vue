<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getUserProfile, type UserProfileDetail } from '../../api/account'
import MobileAccountShell from '../_components/shells/MobileAccountShell.vue'
import MobileSubpageIntroCard from '../_components/shells/MobileSubpageIntroCard.vue'
import MineCenterIcon from './_components/MineCenterIcon.vue'
import { useAuthStore } from '../../store/auth'
import { useMessageStore } from '../../store/message'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { SUPPORT_PAGE_ROUTES } from '../../utils/pageRoutes'
import { getNotificationPreference, setNotificationPreference } from '../../utils/storage'
import { useSettingsPage } from '../../hooks/mine'

const authStore = useAuthStore()
const messageStore = useMessageStore()
const { submitting, oldPassword, newPassword, confirmPassword, submitPassword, clearUnread, logout } =
  useSettingsPage()

const passwordPanelOpen = ref(false)
const profileDetail = ref<UserProfileDetail | null>(null)
const notificationState = reactive(getNotificationPreference())

const isLoggedIn = computed(() => authStore.isLoggedIn)
const accountName = computed(() => authStore.displayName || '未设置')
const unreadHint = computed(() =>
  messageStore.unreadCount > 0 ? `${messageStore.unreadCount} 条未读` : '无未读'
)
const settingsSignals = computed(() => {
  if (!isLoggedIn.value) {
    return [
      { label: '账号', value: '登录后查看' },
      { label: '安全', value: '登录后维护' },
      { label: '提醒', value: '登录后设置' }
    ]
  }

  return [
    { label: '账号', value: accountName.value },
    { label: '手机', value: phoneSummary.value },
    { label: '提醒', value: `${Number(notificationState.recommend) + Number(notificationState.analysis)} 项开启` }
  ]
})
const phoneSummary = computed(() => {
  const phone = profileDetail.value?.phonenumber?.trim() || ''
  if (!phone) return '未绑定'
  return phone.length < 7 ? phone : `${phone.slice(0, 3)}****${phone.slice(-4)}`
})

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })
const openProfile = () => uni.navigateTo({ url: '/pages/mine/edit-profile' })
const togglePasswordPanel = () => { passwordPanelOpen.value = !passwordPanelOpen.value }
const openSupport = (mode: 'help' | 'feedback' | 'about') =>
  uni.navigateTo({
    url: buildPageUrl(SUPPORT_PAGE_ROUTES.center, { mode })
  })

const resolveSwitchValue = (event: Event) => {
  const payload = event as Event & { detail?: { value?: boolean } }
  return Boolean(payload.detail?.value)
}

const updateNotification = (key: 'recommend' | 'analysis', event: Event) => {
  notificationState[key] = resolveSwitchValue(event)
  setNotificationPreference({
    recommend: notificationState.recommend,
    analysis: notificationState.analysis
  })
}

const loadProfileSummary = async () => {
  if (!authStore.isLoggedIn) { profileDetail.value = null; return }
  try {
    const response = await getUserProfile()
    profileDetail.value = response.data || null
  } catch { profileDetail.value = null }
}

onShow(async () => {
  authStore.bootstrap()
  const storedPreference = getNotificationPreference()
  notificationState.recommend = storedPreference.recommend
  notificationState.analysis = storedPreference.analysis
  await Promise.all([messageStore.refreshUnreadCount(), loadProfileSummary()])
})
</script>

<template>
  <MobileAccountShell class="settings-shell" title="设置" variant="settings">
    <MobileSubpageIntroCard
      eyebrow="账号中心"
      title="把账号、安全和提醒放在一个地方处理"
      :description="isLoggedIn ? '先看账号、手机和提醒状态，再决定要修改哪一项。' : '登录后可编辑资料、管理提醒并维护账号安全。'"
      :stats="settingsSignals"
    />

    <!-- 未登录 -->
    <view v-if="!isLoggedIn" class="login-prompt">
      <view class="login-prompt__icon">
        <MineCenterIcon name="user" />
      </view>
      <text class="login-prompt__title">登录后管理设置</text>
      <text class="login-prompt__desc">编辑资料、管理提醒并安全退出账号</text>
      <button class="settings-btn" hover-class="none" @tap="openLogin">去登录</button>
    </view>

    <template v-else>
      <!-- 账号与安全 -->
      <text class="group-label">账号与安全</text>
      <view class="group-card">
        <view class="setting-row" @tap="openProfile">
          <view class="setting-row__icon setting-row__icon--blue">
            <MineCenterIcon name="user" />
          </view>
          <view class="setting-row__body">
            <text class="setting-row__title">个人资料</text>
            <text class="setting-row__meta">{{ accountName }}</text>
          </view>
          <MineCenterIcon name="arrow" class="setting-row__arrow" />
        </view>

        <view class="setting-row" @tap="openProfile">
          <view class="setting-row__icon setting-row__icon--cyan">
            <MineCenterIcon name="phone" />
          </view>
          <view class="setting-row__body">
            <text class="setting-row__title">手机绑定</text>
            <text class="setting-row__meta">{{ phoneSummary }}</text>
          </view>
          <MineCenterIcon name="arrow" class="setting-row__arrow" />
        </view>

        <view class="setting-row" @tap="togglePasswordPanel">
          <view class="setting-row__icon setting-row__icon--amber">
            <MineCenterIcon name="lock" />
          </view>
          <view class="setting-row__body">
            <text class="setting-row__title">修改密码</text>
            <text class="setting-row__meta">{{ passwordPanelOpen ? '收起面板' : '点击展开' }}</text>
          </view>
          <MineCenterIcon name="arrow" class="setting-row__arrow" :class="{ 'setting-row__arrow--open': passwordPanelOpen }" />
        </view>

        <!-- 密码修改面板 -->
        <view v-if="passwordPanelOpen" class="pwd-panel">
          <input v-model="oldPassword" class="pwd-input" type="password" password placeholder="旧密码" />
          <input v-model="newPassword" class="pwd-input" type="password" password placeholder="新密码（至少 6 位）" />
          <input v-model="confirmPassword" class="pwd-input" type="password" password placeholder="确认新密码" />
          <button class="settings-btn settings-btn--sm" hover-class="none" :loading="submitting" @tap="submitPassword">保存密码</button>
        </view>
      </view>

      <!-- 消息通知 -->
      <text class="group-label">消息通知</text>
      <view class="group-card">
        <view class="setting-row setting-row--switch">
          <view class="setting-row__icon setting-row__icon--green">
            <MineCenterIcon name="bell" />
          </view>
          <view class="setting-row__body">
            <text class="setting-row__title">推送通知</text>
            <text class="setting-row__meta">赛事与推荐内容</text>
          </view>
          <switch :checked="notificationState.recommend" color="#0846ed" @change="(e: Event) => updateNotification('recommend', e)" />
        </view>

        <view class="setting-row setting-row--switch">
          <view class="setting-row__icon setting-row__icon--purple">
            <MineCenterIcon name="clock" />
          </view>
          <view class="setting-row__body">
            <text class="setting-row__title">AI 分析提醒</text>
            <text class="setting-row__meta">任务完成后通知</text>
          </view>
          <switch :checked="notificationState.analysis" color="#0846ed" @change="(e: Event) => updateNotification('analysis', e)" />
        </view>

        <view class="setting-row" @tap="clearUnread">
          <view class="setting-row__icon setting-row__icon--red">
            <MineCenterIcon name="alert" />
          </view>
          <view class="setting-row__body">
            <text class="setting-row__title">社区互动</text>
            <text class="setting-row__meta">{{ unreadHint }}</text>
          </view>
          <MineCenterIcon name="arrow" class="setting-row__arrow" />
        </view>
      </view>

      <!-- 支持 -->
      <text class="group-label">支持</text>
      <view class="group-card">
        <view class="setting-row" @tap="openSupport('help')">
          <view class="setting-row__icon setting-row__icon--gray">
            <MineCenterIcon name="help" />
          </view>
          <view class="setting-row__body">
            <text class="setting-row__title">帮助中心</text>
          </view>
          <MineCenterIcon name="arrow" class="setting-row__arrow" />
        </view>

        <view class="setting-row" @tap="openSupport('feedback')">
          <view class="setting-row__icon setting-row__icon--gray">
            <MineCenterIcon name="feedback" />
          </view>
          <view class="setting-row__body">
            <text class="setting-row__title">意见反馈</text>
          </view>
          <MineCenterIcon name="arrow" class="setting-row__arrow" />
        </view>

        <view class="setting-row" @tap="openSupport('about')">
          <view class="setting-row__icon setting-row__icon--gray">
            <MineCenterIcon name="info" />
          </view>
          <view class="setting-row__body">
            <text class="setting-row__title">关于智瞳篮途</text>
            <text class="setting-row__meta">v2.4.0</text>
          </view>
          <MineCenterIcon name="arrow" class="setting-row__arrow" />
        </view>
      </view>

      <!-- 退出 -->
      <button class="logout-btn" hover-class="none" @tap="logout">退出登录</button>
      <text class="settings-footer">智瞳篮途 · 账号与安全中心</text>
    </template>
  </MobileAccountShell>
</template>

<style scoped src="./settings.scss" lang="scss"></style>
