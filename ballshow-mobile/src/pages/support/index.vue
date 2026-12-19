<script setup lang="ts">
import { computed } from 'vue'
import AppFloatingLayer from '../../components/app-floating/AppFloatingLayer.vue'
import AppMaskIcon from '../../components/icon/AppMaskIcon.vue'
import AuthFieldIcon from '../auth/_components/AuthFieldIcon.vue'
import { appBrandName, appBrandNameEn } from '../../utils/brand'
import {
  supportAboutCards,
  supportHelpCards,
  supportModeOptions,
  supportRecoverNotes,
  type SupportMode
} from './content'
import { useSupportPage } from './useSupportPage'

interface SupportHeroCopy {
  badge: string
  description: string
  titleLines: [string, string]
}

const supportHeroCopyMap: Record<SupportMode, SupportHeroCopy> = {
  help: {
    badge: '快速支持',
    titleLines: ['问题入口', '集中查看'],
    description: '把高频问题、继续动作和可跳转入口收在同一层，不再让你在旧页面里兜圈子。'
  },
  feedback: {
    badge: '建议同步',
    titleLines: ['把问题', '说清楚'],
    description: '登录后可把建议和异常同步到真实社区建议池，后续可以继续追踪。'
  },
  recover: {
    badge: '账号找回',
    titleLines: ['别让密码', '挡住训练'],
    description: '先确认账号名或手机号，再带着信息回到登录页继续尝试。'
  },
  about: {
    badge: '产品说明',
    titleLines: ['移动端产品', '正在成型'],
    description: '这里统一说明产品当前能力、版本状态和接下来会继续收口的方向。'
  }
}

const recoverSteps = [
  '先填写账号名或手机号',
  '点击返回登录页继续尝试',
  '如果只是想先使用功能，也可以直接注册新账号'
]

const {
  activeMode,
  isLoggedIn,
  recoverAccount,
  feedbackSubject,
  feedbackContent,
  feedbackCategory,
  feedbackCategoryOptions,
  introStats,
  submitting,
  latestFeedbackSummary,
  setMode,
  openMode,
  openLogin,
  openRegister,
  returnToLogin,
  openCommunityCenter,
  submitFeedback
} = useSupportPage()

const supportBackIconSrc = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M15 18l-6-6 6-6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>')}`

const activeHero = computed(() => supportHeroCopyMap[activeMode.value])

const activeModeLabel = computed(
  () => supportModeOptions.find((item) => item.key === activeMode.value)?.label || '帮助'
)
const goIndexTab = () => {
  uni.switchTab({
    url: '/pages/index/index',
    fail: () => uni.reLaunch({ url: '/pages/index/index' })
  })
}

const handleBack = () => {
  uni.navigateBack({
    delta: 1,
    fail: () => {
      if (activeMode.value === 'recover') {
        returnToLogin()
        return
      }
      goIndexTab()
    }
  })
}
</script>

<template>
  <view class="support-page">
    <view class="support-topbar">
      <view class="support-topbar__back" @tap="handleBack">
        <AppMaskIcon class="support-topbar__back-icon" :src="supportBackIconSrc" />
      </view>

      <view class="support-topbar__title-group">
        <text class="support-topbar__title">{{ activeModeLabel }}</text>
        <text class="support-topbar__subtitle">{{ appBrandName }} · {{ appBrandNameEn }}</text>
      </view>

      <view class="support-topbar__action-spacer" />
    </view>

    <view class="support-hero" :class="`support-hero--${activeMode}`">
      <view class="support-hero__mesh" />
      <view class="support-hero__orb support-hero__orb--primary" />
      <view class="support-hero__orb support-hero__orb--secondary" />
      <view class="support-hero__mark" />

      <view class="support-hero__content">
        <text class="support-hero__badge">{{ activeHero.badge }}</text>
        <text class="support-hero__title">{{ activeHero.titleLines[0] }}</text>
        <text class="support-hero__title">{{ activeHero.titleLines[1] }}</text>
        <text class="support-hero__desc">{{ activeHero.description }}</text>

        <view class="support-hero__stats">
          <view v-for="item in introStats" :key="item.label" class="support-hero__stat">
            <text class="support-hero__stat-label">{{ item.label }}</text>
            <text class="support-hero__stat-value">{{ item.value }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="support-panel">
      <view class="support-tabs">
        <view
          v-for="item in supportModeOptions"
          :key="item.key"
          class="support-tab"
          :class="{ 'support-tab--active': activeMode === item.key }"
          @tap="setMode(item.key)"
        >
          <text class="support-tab__label">{{ item.label }}</text>
          <text class="support-tab__desc">{{ item.description }}</text>
        </view>
      </view>

      <template v-if="activeMode === 'recover'">
        <view class="support-card support-card--focus">
          <text class="support-card__title">带着账号信息回到登录页</text>
          <text class="support-card__desc">如果你还记得账号名或手机号，先填在这里，返回登录页后会自动带回输入框。</text>

          <view class="support-field">
            <view class="support-field__icon">
              <AuthFieldIcon name="user" />
            </view>
            <input v-model.trim="recoverAccount" class="support-field__input" placeholder="请输入账号名或手机号" />
          </view>

          <view class="support-actions">
            <button class="support-button support-button--primary" hover-class="none" @tap="returnToLogin">
              返回登录页
            </button>
            <button class="support-button support-button--ghost" hover-class="none" @tap="openRegister">
              注册新账号
            </button>
          </view>
        </view>

        <view class="support-card">
          <text class="support-card__title">推荐处理顺序</text>
          <view class="support-step-list">
            <view v-for="item in recoverSteps" :key="item" class="support-step">
              <view class="support-step__dot" />
              <text class="support-step__text">{{ item }}</text>
            </view>
          </view>
        </view>

        <view class="support-card">
          <text class="support-card__title">找回说明</text>
          <view class="support-note-list">
            <view v-for="item in supportRecoverNotes" :key="item" class="support-note">
              <view class="support-note__icon">
                <AuthFieldIcon name="shield" />
              </view>
              <text class="support-note__text">{{ item }}</text>
            </view>
          </view>
        </view>
      </template>

      <template v-else-if="activeMode === 'help'">
        <view v-for="item in supportHelpCards" :key="item.title" class="support-card">
          <text class="support-card__title">{{ item.title }}</text>
          <text class="support-card__desc">{{ item.description }}</text>
          <button
            v-if="item.actionLabel && item.mode"
            class="support-button support-button--primary support-button--inline"
            hover-class="none"
            @tap="openMode(item.mode)"
          >
            {{ item.actionLabel }}
          </button>
        </view>
      </template>

      <template v-else-if="activeMode === 'feedback'">
        <view class="support-card">
          <text class="support-card__title">建议会同步到社区建议池</text>
          <text class="support-card__desc">这里不再做假提交。登录后会把建议以帖子形式同步到真实社区链路，方便集中查看与跟进。</text>
        </view>

        <template v-if="!isLoggedIn">
          <view class="support-card support-card--focus">
            <text class="support-card__title">先登录，再提交反馈</text>
            <text class="support-card__desc">登录后可把问题与建议同步到社区建议池，当前不会再假装提交成功。</text>
            <button class="support-button support-button--primary" hover-class="none" @tap="openLogin">
              去登录
            </button>
          </view>
        </template>

        <template v-else>
          <view class="support-card">
            <text class="support-card__title">反馈类型</text>
            <view class="support-chip-row">
              <text
                v-for="item in feedbackCategoryOptions"
                :key="item.key"
                class="support-chip"
                :class="{ 'support-chip--active': feedbackCategory === item.key }"
                @tap="feedbackCategory = item.key"
              >
                {{ item.label }}
              </text>
            </view>
          </view>

          <view class="support-card">
            <text class="support-card__title">反馈标题</text>
            <input v-model.trim="feedbackSubject" class="support-plain-input" placeholder="用一句话描述问题或建议" />
            <text class="support-card__title support-card__title--sub">详细说明</text>
            <textarea
              v-model.trim="feedbackContent"
              class="support-plain-textarea"
              maxlength="400"
              placeholder="建议写明页面、操作步骤和期望结果，方便后续回看。"
            />
            <button class="support-button support-button--primary" hover-class="none" :loading="submitting" @tap="submitFeedback">
              提交到社区建议池
            </button>
          </view>

          <view v-if="latestFeedbackSummary" class="support-card support-card--focus">
            <text class="support-card__title">{{ latestFeedbackSummary }}</text>
            <text class="support-card__desc">你可以继续去社区查看，也可以留在当前页继续补充下一条建议。</text>
            <button class="support-button support-button--ghost" hover-class="none" @tap="openCommunityCenter">
              去社区查看
            </button>
          </view>
        </template>
      </template>

      <template v-else>
        <view v-for="item in supportAboutCards" :key="item.title" class="support-card">
          <text class="support-card__title">{{ item.title }}</text>
          <text class="support-card__desc">{{ item.description }}</text>
        </view>
      </template>
    </view>
    <AppFloatingLayer />
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
