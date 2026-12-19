<script setup lang="ts">
import { computed } from 'vue'
import { onLoad, onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileCardSkeleton from '../_components/MobileCardSkeleton.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import MobileListShell from '../_components/shells/MobileListShell.vue'
import MobileSubpageIntroCard from '../_components/shells/MobileSubpageIntroCard.vue'
import { useAuthStore } from '../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import { useFollowListPage } from '../../hooks/mine'

const authStore = useAuthStore()
const { loading, errorMessage, actionUserId, selectedTab, currentUsers, setTab, loadFollowList, toggleFollow } =
  useFollowListPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const shellTitle = computed(() => selectedTab.value === 'following' ? '我的关注' : '我的粉丝')
const shellSubtitle = computed(() => (isLoggedIn.value ? `${currentUsers.value.length} 人` : ''))
const introSignals = computed(() => (
  isLoggedIn.value
    ? [
        { label: '当前页签', value: selectedTab.value === 'following' ? '关注' : '粉丝' },
        { label: '人数', value: String(currentUsers.value.length) },
        { label: '互动', value: selectedTab.value === 'following' ? '可直接取消关注' : '可继续回关' }
      ]
    : [
        { label: '关注关系', value: '登录后查看' },
        { label: '互动', value: '待同步' },
        { label: '页签', value: '关注 / 粉丝' }
      ]
))

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })
const resolveAvatar = (value?: string) => resolveDisplayImageUrl(String(value || '').trim(), '')

const refreshPage = async () => {
  authStore.bootstrap()
  if (authStore.isLoggedIn) await loadFollowList()
}

onLoad((options) => {
  const tab = String(options?.tab || 'following')
  setTab(tab === 'followers' ? 'followers' : 'following')
})

onShow(() => void refreshPage())
onPullDownRefresh(async () => { await refreshPage(); uni.stopPullDownRefresh() })
</script>

<template>
  <MobileListShell class="follow-list-shell" :title="shellTitle" :subtitle="shellSubtitle">
    <template #filters>
      <text class="tab-chip" :class="{ 'tab-chip--active': selectedTab === 'following' }" @tap="setTab('following')">关注</text>
      <text class="tab-chip" :class="{ 'tab-chip--active': selectedTab === 'followers' }" @tap="setTab('followers')">粉丝</text>
    </template>

    <MobileSubpageIntroCard
      eyebrow="关系网络"
      title="关注和粉丝都从这里处理"
      :description="isLoggedIn ? '先看当前页签和人数，再决定继续关注谁，或回看最近新增的联系。' : '登录后可查看关注和粉丝，并直接处理关系变化。'"
      :stats="introSignals"
    />

    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard title="登录后查看关注关系" message="登录后可查看关注和粉丝" button-text="去登录" @action="openLogin" />
    </view>

    <view v-else-if="errorMessage" class="state-wrap">
      <MobileStateCard title="加载失败" :message="errorMessage" tone="error" button-text="重试" @action="refreshPage" />
    </view>

    <MobileCardSkeleton v-else-if="loading" :count="4" />

    <view v-else-if="!currentUsers.length" class="state-wrap">
      <MobileStateCard :message="selectedTab === 'following' ? '还没有关注的人' : '暂无粉丝'" />
    </view>

    <template v-else>
      <view v-for="user in currentUsers" :key="user.userId" class="user-card">
        <image v-if="resolveAvatar(user.avatar)" class="user-card__avatar" :src="resolveAvatar(user.avatar)" mode="aspectFill" />
        <view v-else class="user-card__avatar user-card__avatar--placeholder">
          <text class="user-card__initial">{{ user.nickName.slice(0, 1) }}</text>
        </view>

        <view class="user-card__body">
          <text class="user-card__name">{{ user.nickName }}</text>
          <text class="user-card__time">{{ user.createTime }}</text>
        </view>

        <view
          class="user-card__action"
          :class="{ 'user-card__action--following': user.isFollowing }"
          @tap="toggleFollow(user)"
        >
          <text>{{ actionUserId === user.userId ? '...' : user.isFollowing ? '已关注' : '关注' }}</text>
        </view>
      </view>
    </template>
  </MobileListShell>
</template>

<style scoped lang="scss">
@use '../_components/shells/_shell-base.scss' as shell;

/* #ifdef APP-PLUS */
.follow-list-shell :deep(.list-shell__topbar) {
  padding-left: 24rpx;
  padding-right: calc(24rpx + var(--app-safe-topbar-right-offset));
}

.follow-list-shell :deep(.list-shell__back) {
  transform: translateY(-6rpx);
}

.follow-list-shell :deep(.list-shell__title-group) {
  transform: translateY(-6rpx);
}

.follow-list-shell :deep(.list-shell__content) {
  padding-top: 42rpx;
}
/* #endif */

.tab-chip {
  @include shell.shell-chip();
}

.tab-chip--active {
  @include shell.shell-chip-active();
}

.state-wrap { margin-top: 20rpx; }

.user-card {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 20rpx 0;
  border-bottom: 2rpx solid rgba(15, 23, 42, 0.04);

  &:last-child { border-bottom: none; }
  &:active { opacity: 0.7; }
}

.user-card__avatar {
  width: 88rpx;
  height: 88rpx;
  flex-shrink: 0;
  border-radius: 999rpx;
  background: rgba(241, 245, 249, 0.82);
}

.user-card__avatar--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(8, 70, 237, 0.08), rgba(121, 223, 255, 0.1));
}

.user-card__initial {
  font-size: 30rpx;
  font-weight: 700;
  color: shell.$shell-accent;
}

.user-card__body {
  flex: 1;
  min-width: 0;
}

.user-card__name {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  color: shell.$shell-text-strong;
}

.user-card__time {
  display: block;
  margin-top: 4rpx;
  font-size: 22rpx;
  color: shell.$shell-text-muted;
}

.user-card__action {
  @include shell.shell-pill();

  padding: 10rpx 24rpx;
  font-weight: 700;
  transition: all 160ms ease;

  &:active { transform: scale(0.94); }
}

.user-card__action--following {
  background: rgba(107, 114, 128, 0.06);
  border-color: rgba(107, 114, 128, 0.12);
  color: shell.$shell-text-muted;
}
</style>
