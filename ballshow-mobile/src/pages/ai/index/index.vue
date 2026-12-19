<script setup lang="ts">
import { computed, reactive } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import MobileHubPageShell from '../../_components/MobileHubPageShell.vue'
import MobileTabBar from '../../_components/MobileTabBar.vue'
import AppPageHeader from '../../_components/AppPageHeader.vue'
import HomeTopBar from '../../index/_components/HomeTopBar.vue'
import { useAuthStore } from '../../../store/auth'
import { appGuestAvatar } from '../../../utils/brand'
import { resolveUserAvatarUrl } from '../../../utils/media/avatar'
import { isAppMediaFallbackUrl } from '../../../utils/media/fallback'
import { resolveRuntimePlatform } from '../../../utils/platform'
import AiTaskStrip from './_components/AiTaskStrip.vue'
import AiWorkbenchIcon from './AiWorkbenchIcon.vue'
import {
  aiCenterCopilotEntry,
  aiCenterFeaturedTool,
  aiCenterHero,
  aiCenterModes,
  aiCenterTasks,
  aiCenterToolItems,
  type AiCenterMode,
  type AiCenterTask,
  type AiCenterToolItem
} from './content'

void MobileHubPageShell

const authStore = useAuthStore()
const runtimePlatform = resolveRuntimePlatform()
const isAppPlus = runtimePlatform === 'app-plus'
const isH5 = runtimePlatform === 'h5'

// 训练中枢顶部 / 任务卡 / 形象卡共用一个头像源。
// 游客状态下走 appGuestAvatar PNG，避免模板里 v-else 那一套 CSS 几何占位
// （灰头+灰身两个 div 拼出来的简陋造型）出现在用户面前。
// resolveUserAvatarUrl 会把 legacy 默认路径剥离，再用 appGuestAvatar 兜底。
const profileAvatar = computed(() => resolveUserAvatarUrl(authStore.profile?.avatar?.trim() || '', appGuestAvatar))
const avatarPreviewMonogram = computed(() => authStore.profile?.nickName?.trim().slice(0, 1) || '球')
const toolImageErrorState = reactive<Record<string, boolean>>({})

const openEntry = (path: string) => {
  uni.navigateTo({ url: path })
}

const openMode = (mode: AiCenterMode) => openEntry(mode.path)
const openTask = (task: AiCenterTask) => openEntry(task.path)
const openTool = (item: AiCenterToolItem) => openEntry(item.path)
const openMessageHub = () => openEntry(aiCenterCopilotEntry.path)
const openNotify = () => openEntry('/pages/message/index')
const shouldUseToolFallback = (item: AiCenterToolItem) =>
  isAppMediaFallbackUrl(item.imageUrl) || toolImageErrorState[item.key] === true
const handleToolImageError = (key: string) => {
  toolImageErrorState[key] = true
}

onShow(() => {
  authStore.bootstrap()
  authStore.setActiveTab('training')
})
</script>

<template>
  <view class="ai-page" :class="{ 'ai-page--app-plus': isAppPlus }">
    <HomeTopBar v-if="isAppPlus" wordmark="训练中枢" @notify="openNotify">
      <template #right>
        <view class="ai-topbar__avatar-shell">
          <view class="ai-topbar__avatar">
            <image
              v-if="profileAvatar"
              class="ai-topbar__avatar-img"
              :src="profileAvatar"
              mode="aspectFill"
            />
            <view v-else class="ai-topbar__avatar-placeholder">
              <view class="ai-topbar__avatar-head" />
              <view class="ai-topbar__avatar-body" />
            </view>
          </view>
        </view>
      </template>
    </HomeTopBar>
    <AppPageHeader v-else subtitle="训练中枢">
      <template #default>
        <view class="ai-topbar__avatar">
          <image
            v-if="profileAvatar"
            class="ai-topbar__avatar-img"
            :src="profileAvatar"
            mode="aspectFill"
          />
          <view v-else class="ai-topbar__avatar-placeholder">
            <view class="ai-topbar__avatar-head" />
            <view class="ai-topbar__avatar-body" />
          </view>
        </view>
      </template>
    </AppPageHeader>

    <view class="ai-page__body">
      <view class="ai-hero" @tap="openEntry(aiCenterHero.ctaPath)">
        <image class="ai-hero__image" :src="aiCenterHero.imageUrl" mode="aspectFill" />
        <view class="ai-hero__shade" />
        <view v-if="isAppMediaFallbackUrl(aiCenterHero.imageUrl)" class="ai-hero__fallback">
          <AiWorkbenchIcon name="train" class="ai-hero__fallback-icon" />
        </view>

        <view class="ai-hero__content">
          <view class="ai-hero__copy">
            <view class="ai-hero__badge">
              <text class="ai-hero__badge-text">{{ aiCenterHero.badge }}</text>
            </view>
            <text class="ai-hero__title">{{ aiCenterHero.title }}</text>
            <text class="ai-hero__title ai-hero__title--accent">{{ aiCenterHero.titleAccent }}</text>
            <text class="ai-hero__desc">{{ aiCenterHero.description }}</text>

            <view class="ai-hero__cta" @tap.stop="openEntry(aiCenterHero.ctaPath)">
              <text class="ai-hero__cta-text">{{ aiCenterHero.ctaLabel }}</text>
            </view>
          </view>

          <view class="ai-hero__footer">
            <view class="ai-hero__stats">
              <view v-for="item in aiCenterHero.stats" :key="item.key" class="ai-hero__stat">
                <text class="ai-hero__stat-value">{{ item.value }}</text>
                <text class="ai-hero__stat-label">{{ item.label }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view class="ai-modes">
        <view class="ai-modes__track">
          <view
            v-for="mode in aiCenterModes"
            :key="mode.key"
            class="ai-mode-chip"
            :class="{ 'ai-mode-chip--active': mode.active }"
            @tap="openMode(mode)"
          >
            <text class="ai-mode-chip__text">{{ mode.label }}</text>
          </view>
        </view>
      </view>

      <view class="ai-section-head">
        <text class="ai-section-head__eyebrow">训练任务</text>
        <text class="ai-section-head__title">今天先练什么</text>
      </view>

      <AiTaskStrip :tasks="aiCenterTasks" :is-h5="isH5" @open="openTask" />

      <view class="ai-section-head">
        <text class="ai-section-head__eyebrow">能力入口</text>
        <text class="ai-section-head__title">把工具收进一块</text>
      </view>

      <view class="ai-tool-showcase">
        <view class="ai-avatar-card" @tap="openEntry(aiCenterFeaturedTool.path)">
          <image class="ai-avatar-card__bg" :src="aiCenterFeaturedTool.imageUrl" mode="aspectFill" />
          <view class="ai-avatar-card__shade" />
          <view class="ai-avatar-card__copy">
            <text class="ai-avatar-card__eyebrow">{{ aiCenterFeaturedTool.eyebrow }}</text>
            <text class="ai-avatar-card__title">{{ aiCenterFeaturedTool.title }}</text>
            <text class="ai-avatar-card__desc">{{ aiCenterFeaturedTool.description }}</text>
            <view class="ai-avatar-card__cta">
              <text class="ai-avatar-card__cta-text">{{ aiCenterFeaturedTool.actionLabel }}</text>
            </view>
          </view>

          <view class="ai-avatar-card__preview">
            <text class="ai-avatar-card__preview-label">{{ aiCenterFeaturedTool.previewLabel }}</text>

            <view class="ai-avatar-card__chips">
              <view
                v-for="chip in aiCenterFeaturedTool.chips"
                :key="chip"
                class="ai-avatar-card__chip"
              >
                <text class="ai-avatar-card__chip-text">{{ chip }}</text>
              </view>
            </view>

            <view class="ai-avatar-card__portrait">
              <image
                v-if="profileAvatar"
                class="ai-avatar-card__portrait-img"
                :src="profileAvatar"
                mode="aspectFill"
              />
              <view v-else class="ai-avatar-card__portrait-placeholder">
                <view class="ai-avatar-card__portrait-glow" />
                <view class="ai-avatar-card__portrait-head" />
                <view class="ai-avatar-card__portrait-jersey">
                  <text class="ai-avatar-card__portrait-monogram">{{ avatarPreviewMonogram }}</text>
                </view>
              </view>

              <view class="ai-avatar-card__number">{{ aiCenterFeaturedTool.jerseyNumber }}</view>
            </view>
          </view>
        </view>

        <view class="ai-tool-list">
          <view
            v-for="item in aiCenterToolItems"
            :key="item.key"
            class="ai-tool-item"
            @tap="openTool(item)"
          >
            <view class="ai-tool-item__media">
              <image
                v-if="!shouldUseToolFallback(item)"
                class="ai-tool-item__image"
                :src="item.imageUrl"
                mode="aspectFill"
                @error="handleToolImageError(item.key)"
              />
              <view
                v-else
                class="ai-tool-item__media-fallback"
                :class="`ai-tool-item__media-fallback--${item.key}`"
              >
                <view class="ai-tool-item__media-grid" />

                <view v-if="item.key === 'reid'" class="ai-tool-item__media-scene">
                  <view class="ai-tool-item__media-scan-frame" />
                  <view class="ai-tool-item__media-scan-line" />
                  <view class="ai-tool-item__media-person">
                    <view class="ai-tool-item__media-person-head" />
                    <view class="ai-tool-item__media-person-body" />
                  </view>
                </view>

                <view v-else class="ai-tool-item__media-scene ai-tool-item__media-scene--compare">
                  <view class="ai-tool-item__media-bars">
                    <view class="ai-tool-item__media-bar ai-tool-item__media-bar--short" />
                    <view class="ai-tool-item__media-bar ai-tool-item__media-bar--mid" />
                    <view class="ai-tool-item__media-bar ai-tool-item__media-bar--tall" />
                  </view>
                  <view class="ai-tool-item__media-radar">
                    <view class="ai-tool-item__media-radar-ring ai-tool-item__media-radar-ring--outer" />
                    <view class="ai-tool-item__media-radar-ring ai-tool-item__media-radar-ring--inner" />
                    <view class="ai-tool-item__media-radar-dot" />
                  </view>
                </view>

                <view class="ai-tool-item__media-fallback-shell">
                  <AiWorkbenchIcon :name="item.icon" class="ai-tool-item__media-fallback-icon" />
                </view>
              </view>
              <view class="ai-tool-item__media-shade" />
              <view class="ai-tool-item__media-badge">
                <text class="ai-tool-item__media-badge-text">{{ item.mediaBadge }}</text>
              </view>
            </view>

            <view class="ai-tool-item__copy">
              <view class="ai-tool-item__title-row">
                <view class="ai-tool-item__icon-shell">
                  <AiWorkbenchIcon :name="item.icon" class="ai-tool-item__icon" />
                </view>
                <text class="ai-tool-item__title">{{ item.title }}</text>
              </view>
              <text class="ai-tool-item__desc">{{ item.description }}</text>
              <text class="ai-tool-item__meta">{{ item.meta }}</text>
              <view class="ai-tool-item__tags">
                <view v-for="tag in item.tags" :key="tag" class="ai-tool-item__tag">
                  <text class="ai-tool-item__tag-text">{{ tag }}</text>
                </view>
              </view>
            </view>

            <view class="ai-tool-item__action">
              <AiWorkbenchIcon name="arrow" class="ai-tool-item__arrow" />
            </view>
          </view>
        </view>
      </view>

      <view class="ai-copilot-entry" @tap="openMessageHub">
        <view class="ai-copilot-entry__mesh" />
        <view class="ai-copilot-entry__orb ai-copilot-entry__orb--primary" />
        <view class="ai-copilot-entry__orb ai-copilot-entry__orb--accent" />

        <view class="ai-copilot-entry__copy">
          <view class="ai-copilot-entry__eyebrow-row">
            <view class="ai-copilot-entry__eyebrow-icon-shell">
              <image
                class="ai-copilot-entry__eyebrow-icon"
                src="https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/ai/center/icon-message-white.svg"
                mode="aspectFit"
              />
            </view>
            <text class="ai-copilot-entry__eyebrow">{{ aiCenterCopilotEntry.eyebrow }}</text>
          </view>
          <text class="ai-copilot-entry__title">{{ aiCenterCopilotEntry.title }}</text>
          <text class="ai-copilot-entry__desc">{{ aiCenterCopilotEntry.description }}</text>

          <view class="ai-copilot-entry__cta">
            <text class="ai-copilot-entry__cta-text">{{ aiCenterCopilotEntry.actionLabel }}</text>
            <view class="ai-copilot-entry__cta-icon-shell">
              <image
                class="ai-copilot-entry__cta-icon"
                src="https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/ai/center/icon-arrow-white.svg"
                mode="aspectFit"
              />
            </view>
          </view>
        </view>

        <view class="ai-copilot-entry__console">
          <view class="ai-copilot-entry__console-head">
            <view class="ai-copilot-entry__console-indicator" />
            <text class="ai-copilot-entry__console-label">即时通道</text>
          </view>

          <view
            v-for="tag in aiCenterCopilotEntry.tags"
            :key="tag"
            class="ai-copilot-entry__console-row"
          >
            <text class="ai-copilot-entry__console-text">{{ tag }}</text>
            <view class="ai-copilot-entry__console-pulse" />
          </view>
        </view>

        <view class="ai-copilot-entry__edge">
          <view class="ai-copilot-entry__edge-ring">
            <image
              class="ai-copilot-entry__edge-icon"
              src="https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/ai/center/icon-message-white.svg"
              mode="aspectFit"
            />
          </view>
          <view class="ai-copilot-entry__edge-copy">
            <text class="ai-copilot-entry__edge-title">消息 Hub</text>
            <text class="ai-copilot-entry__edge-hint">训练建议 / 私信 / 系统提醒</text>
          </view>
        </view>
      </view>
    </view>

    <MobileTabBar />
  </view>
</template>

<style scoped lang="scss" src="./index.scss"></style>
