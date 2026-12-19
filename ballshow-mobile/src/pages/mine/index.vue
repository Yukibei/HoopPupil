<script setup lang="ts">
/**
 * 个人中心页面 — stitch athlete_profile_compact_hero 还原
 * 结构：顶栏 → 左对齐 Profile Hero → Bento 宫格 → 训练记录滚动 → 系统设置列表
 */
import { computed } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileCardSkeleton from '../_components/MobileCardSkeleton.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import MobileTabBar from '../_components/MobileTabBar.vue'
import AppPageHeader from '../_components/AppPageHeader.vue'
import HomeTopBar from '../index/_components/HomeTopBar.vue'
import { useAuthStore } from '../../store/auth'
import { appGuestAvatar } from '../../utils/brand'
import { getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import { resolveRuntimePlatform } from '../../utils/platform'
import MineCenterIcon from './_components/MineCenterIcon.vue'
import {
  mineActivityEntries,
  mineBentoConfig,
  mineExploreEntries,
  mineMarketEntries,
  minePrimaryEntries,
  mineSettingsEntries,
  mineWorkflowEntries,
  type MineNavEntry
} from './content'
import { useMinePage } from './useMinePage'

type MineRouteTarget = MineNavEntry | { path: string; requiresLogin?: boolean }

const authStore = useAuthStore()
const { loading, errorMessage, profile, followingCount, followerCount, loadProfile } = useMinePage()
const runtimePlatform = resolveRuntimePlatform()
const isH5 = runtimePlatform === 'h5'
const isMpWeixin = runtimePlatform === 'mp-weixin'
const isAppPlus = runtimePlatform === 'app-plus'

const isLoggedIn = computed(() => authStore.isLoggedIn)
const profileName = computed(() => profile.value?.nickName || authStore.displayName || '王牌投手')
const profileBio = computed(() => isLoggedIn.value ? '追求极致的弧线' : '登录后同步训练记录与个人资料')
const primaryActionLabel = computed(() => isLoggedIn.value ? '编辑资料' : '立即登录')

const heroStats = computed(() => isLoggedIn.value
  ? [
      { label: '粉丝', value: String(followerCount.value) },
      { label: '关注', value: String(followingCount.value) },
      { label: '训练记录', value: '34' }
    ]
  : [
      { label: '粉丝', value: '--' },
      { label: '关注', value: '--' },
      { label: '训练记录', value: '--' }
    ])

/** Bento 配置关联到实际导航入口 */
const bentoNavMap: Record<string, MineRouteTarget> = {
  posts: minePrimaryEntries[2],
  favorites: mineExploreEntries[0],
  orders: { path: '/pages/market/my-trades' },
  training: mineWorkflowEntries[1]
}

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })
const openMemberCenter = () => openEntry({ path: '/pages/mine/member/index' })

const openEntry = (item: MineRouteTarget) => {
  if ('requiresLogin' in item && item.requiresLogin && !isLoggedIn.value) { openLogin(); return }
  if ('tab' in item && item.tab) { authStore.switchTab(item.tab, item.url); return }
  uni.navigateTo({ url: 'url' in item ? item.url : item.path })
}

const handlePrimaryAction = () => { isLoggedIn.value ? openEntry(minePrimaryEntries[0]) : openLogin() }
const openFollowList = () => openEntry(minePrimaryEntries[1])
const handleLogout = () => { authStore.resetSession(); openLogin() }

const refreshPage = async (force = false) => {
  authStore.bootstrap()
  authStore.setActiveTab('mine')
  await loadProfile({ force })
}

onShow(() => { void refreshPage() })
onPullDownRefresh(async () => { await refreshPage(true); uni.stopPullDownRefresh() })
</script>

<template>
  <view class="mine-page">
    <HomeTopBar v-if="isAppPlus" wordmark="个人中心" @notify="openEntry({ path: '/pages/mine/settings' })">
      <template #right>
        <MineCenterIcon name="settings" class="mine-topbar__btn-icon" />
      </template>
    </HomeTopBar>
    <AppPageHeader v-else subtitle="个人中心">
      <view class="mine-topbar__btn" @tap="openEntry({ path: '/pages/mine/settings' })">
        <MineCenterIcon name="settings" class="mine-topbar__btn-icon" />
      </view>
    </AppPageHeader>

    <view class="mine-page__body">
      <!-- PROFILE HERO -->
      <section class="profile-hero">
        <view class="profile-hero__row">
          <view class="profile-hero__avatar-wrap">
            <view class="profile-hero__avatar-ring">
              <image
                v-if="profile?.avatar"
                class="profile-hero__avatar"
                :src="resolveDisplayImageUrl(profile.avatar)"
                mode="aspectFill"
                lazy-load
              />
              <image
                v-else-if="!isLoggedIn"
                class="profile-hero__avatar"
                :src="appGuestAvatar"
                mode="aspectFill"
              />
              <view v-else class="profile-hero__avatar profile-hero__avatar--ph">
                <text class="profile-hero__avatar-letter">{{ profileName.slice(0, 1) }}</text>
              </view>
            </view>
            <view class="profile-hero__verified">
              <MineCenterIcon
                name="verified"
                class="profile-hero__verified-icon"
                :class="{ 'profile-hero__verified-icon--mp': isMpWeixin }"
              />
            </view>
          </view>

          <view class="profile-hero__info">
            <text class="profile-hero__name">{{ isLoggedIn ? profileName : '游客模式' }}</text>
            <text class="profile-hero__bio">{{ profileBio }}</text>
            <view class="profile-hero__stats">
              <view
                v-for="(s, i) in heroStats" :key="s.label"
                class="profile-hero__stat" :class="{ 'profile-hero__stat--sep': i > 0 }"
                @tap="i < 2 ? openFollowList() : void 0"
              >
                <text class="profile-hero__stat-val">{{ s.value }}</text>
                <text class="profile-hero__stat-lbl">{{ s.label }}</text>
              </view>
            </view>
          </view>
        </view>

        <view class="profile-hero__actions">
          <button class="profile-hero__btn profile-hero__btn--primary" @tap="handlePrimaryAction">
            <MineCenterIcon name="edit" class="profile-hero__btn-icon" />
            <text>{{ primaryActionLabel }}</text>
          </button>
          <button v-if="isLoggedIn" class="profile-hero__btn profile-hero__btn--ghost" @tap="openMemberCenter">
            <MineCenterIcon name="verified" class="profile-hero__btn-icon profile-hero__btn-icon--dark" />
            <text>会员中心</text>
          </button>
          <button v-else class="profile-hero__btn profile-hero__btn--ghost" open-type="share">
            <MineCenterIcon name="share" class="profile-hero__btn-icon" />
          </button>
        </view>
      </section>

      <!-- STATE: Loading / Error -->
      <MobileCardSkeleton v-if="isLoggedIn && loading" :count="3" />
      <view v-else-if="isLoggedIn && errorMessage" class="mine-state">
        <MobileStateCard title="个人资料加载失败" :message="errorMessage" tone="error" button-text="重新加载" @action="refreshPage" />
      </view>

      <template v-else-if="isLoggedIn">
        <!-- BENTO GRID -->
        <section class="bento-grid">
          <view v-for="b in mineBentoConfig" :key="b.key" class="bento-card" @tap="openEntry(bentoNavMap[b.key])">
            <view class="bento-card__head">
              <view class="bento-card__copy">
                <MineCenterIcon :name="b.icon" class="bento-card__icon" />
                <text class="bento-card__title">{{ b.title }}</text>
                <text class="bento-card__meta">{{ b.meta }}</text>
              </view>
              <view class="bento-card__chips">
                <text v-for="chip in b.chips" :key="chip" class="bento-card__chip">{{ chip }}</text>
              </view>
            </view>
            <view class="bento-card__foot">
              <text class="bento-card__count">{{ b.count }}</text>
              <text class="bento-card__hint">进入查看</text>
            </view>
            <view v-if="b.decoration === 'glow'" class="bento-card__glow" />
            <view v-if="b.decoration === 'ball'" class="bento-card__ball-deco" />
          </view>
        </section>

        <!-- ACTIVITY: Horizontal Scroll -->
        <section class="activity-section">
          <view class="activity-section__header">
            <view>
              <text class="activity-section__eyebrow">ACTIVITY LOG</text>
              <text class="activity-section__heading">训练记录</text>
            </view>
            <text class="activity-section__more" @tap="openEntry(mineWorkflowEntries[1])">查看全部</text>
          </view>
          <view v-if="isH5" class="activity-scroll activity-scroll--web">
            <view class="activity-scroll__track">
              <view v-for="a in mineActivityEntries" :key="a.key" class="activity-card" @tap="openEntry(mineWorkflowEntries[1])">
                <view class="activity-card__cover">
                  <image class="activity-card__cover-img" :src="a.coverSrc" mode="aspectFill" />
                  <view class="activity-card__tag">{{ a.tag }}</view>
                </view>
                <view class="activity-card__body">
                  <view class="activity-card__row">
                    <text class="activity-card__name">{{ a.name }}</text>
                    <text class="activity-card__date">{{ a.date }}</text>
                  </view>
                  <view class="activity-card__metrics">
                    <view v-for="m in a.metrics" :key="m.text" class="activity-card__metric">
                      <MineCenterIcon :name="m.icon" class="activity-card__metric-icon" />
                      <text>{{ m.text }}</text>
                    </view>
                  </view>
                </view>
              </view>
            </view>
          </view>
          <scroll-view v-else class="activity-scroll" scroll-x :show-scrollbar="false">
            <view class="activity-scroll__track">
              <view v-for="a in mineActivityEntries" :key="a.key" class="activity-card" @tap="openEntry(mineWorkflowEntries[1])">
                <view class="activity-card__cover">
                  <image class="activity-card__cover-img" :src="a.coverSrc" mode="aspectFill" />
                  <view class="activity-card__tag">{{ a.tag }}</view>
                </view>
                <view class="activity-card__body">
                  <view class="activity-card__row">
                    <text class="activity-card__name">{{ a.name }}</text>
                    <text class="activity-card__date">{{ a.date }}</text>
                  </view>
                  <view class="activity-card__metrics">
                    <view v-for="m in a.metrics" :key="m.text" class="activity-card__metric">
                      <MineCenterIcon :name="m.icon" class="activity-card__metric-icon" />
                      <text>{{ m.text }}</text>
                    </view>
                  </view>
                </view>
              </view>
            </view>
          </scroll-view>
        </section>

        <section class="market-hub">
          <view class="market-hub__header">
            <view>
              <text class="market-hub__eyebrow">MARKET DESK</text>
              <text class="market-hub__heading">市场资产</text>
            </view>
            <text class="market-hub__action" @tap="openEntry({ path: mineMarketEntries[0].path })">进入市集</text>
          </view>

          <view class="market-hub__hero" @tap="openEntry({ path: mineMarketEntries[0].path })">
            <image class="market-hub__hero-bg" src="https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/img/market-shoe-hub.png" mode="aspectFill" />
            <view class="market-hub__hero-copy">
              <text class="market-hub__hero-tag">{{ mineMarketEntries[0].tag }}</text>
              <text class="market-hub__hero-title">{{ mineMarketEntries[0].title }}</text>
              <text class="market-hub__hero-desc">{{ mineMarketEntries[0].description }}</text>
            </view>
            <view class="market-hub__hero-visual">
              <view class="market-hub__hero-chip">AUTH CHECK</view>
            </view>
          </view>

          <view class="market-hub__grid">
            <view
              v-for="item in mineMarketEntries.slice(1)"
              :key="item.key"
              class="market-hub__card"
              @tap="openEntry({ path: item.path, requiresLogin: item.requiresLogin })"
            >
              <view class="market-hub__card-head">
                <view class="market-hub__card-icon">
                  <MineCenterIcon :name="item.icon" class="market-hub__card-icon-inner" />
                </view>
                <text class="market-hub__card-tag">{{ item.tag }}</text>
              </view>
              <text class="market-hub__card-title">{{ item.title }}</text>
              <text class="market-hub__card-desc">{{ item.description }}</text>
            </view>
          </view>
        </section>
      </template>

      <!-- SETTINGS -->
      <section class="settings-panel">
        <text class="settings-panel__heading">系统设置</text>
        <view class="settings-panel__list">
          <view v-for="s in mineSettingsEntries" :key="s.key" class="settings-row" @tap="openEntry({ path: s.path })">
            <view class="settings-row__left">
              <view class="settings-row__glyph"><MineCenterIcon :name="s.icon" class="settings-row__glyph-icon" /></view>
              <text class="settings-row__title">{{ s.title }}</text>
            </view>
            <MineCenterIcon name="arrow" class="settings-row__arrow" />
          </view>
          <view class="settings-row settings-row--danger" @tap="handleLogout">
            <view class="settings-row__left">
              <view class="settings-row__glyph settings-row__glyph--danger"><MineCenterIcon name="logout" class="settings-row__glyph-icon" /></view>
              <text class="settings-row__title settings-row__title--danger">退出登录</text>
            </view>
          </view>
        </view>
      </section>
    </view>

    <MobileTabBar />
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
