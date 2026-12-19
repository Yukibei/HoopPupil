<script setup lang="ts">
import { computed } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileCardSkeleton from '../_components/MobileCardSkeleton.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import MobileListShell from '../_components/shells/MobileListShell.vue'
import MobileSubpageIntroCard from '../_components/shells/MobileSubpageIntroCard.vue'
import MinePostCard from './_components/MinePostCard.vue'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { COMMUNITY_PAGE_ROUTES } from '../../utils/pageRoutes'
import { useMyFavoritesPage } from '../../hooks/mine'

const { loading, actionPostId, errorMessage, favorites, isLoggedIn, loadMyFavorites, removeFavorite } =
  useMyFavoritesPage()

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })
const openDetail = (postId: string) => uni.navigateTo({ url: buildPageUrl(COMMUNITY_PAGE_ROUTES.detail, { postId }) })
const shellSubtitle = computed(() => (isLoggedIn.value ? `${favorites.value.length} 条` : ''))
const introSignals = computed(() => (
  isLoggedIn.value
    ? [
        { label: '已收藏', value: String(favorites.value.length) },
        { label: '最近收藏', value: favorites.value[0]?.createTime || '暂无' },
        { label: '内容类型', value: '社区帖子' }
      ]
    : [
        { label: '收藏夹', value: '登录后查看' },
        { label: '内容', value: '待同步' },
        { label: '入口', value: '社区帖子' }
      ]
))

onShow(() => void loadMyFavorites())
onPullDownRefresh(async () => { await loadMyFavorites(); uni.stopPullDownRefresh() })
</script>

<template>
  <MobileListShell class="my-favorites-shell" title="我的收藏" :subtitle="shellSubtitle">
    <MobileSubpageIntroCard
      eyebrow="收藏夹"
      title="把想回看的内容先留在这里"
      :description="isLoggedIn ? '收藏页优先帮你回看最近标记过的帖子，不用再回社区里重新翻找。' : '登录后可同步你标记过的社区内容。'"
      :stats="introSignals"
    />

    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard title="登录后查看收藏" message="登录后可回看已收藏的帖子" button-text="去登录" @action="openLogin" />
    </view>

    <view v-else-if="errorMessage" class="state-wrap">
      <MobileStateCard title="加载失败" :message="errorMessage" tone="error" button-text="重试" @action="loadMyFavorites" />
    </view>

    <MobileCardSkeleton v-else-if="loading && !favorites.length" :count="3" />

    <view v-else-if="!favorites.length" class="state-wrap">
      <MobileStateCard message="还没有收藏内容" />
    </view>

    <view v-for="item in favorites" :key="item.favoriteId" class="list-item">
      <MinePostCard
        :avatar="item.authorAvatar"
        :title="item.authorName"
        :subtitle="`收藏于 ${item.createTime}`"
        :content="item.content"
        meta="点击查看详情"
        action-text="取消收藏"
        :action-loading="actionPostId === item.postId"
        danger-action
        @tap="openDetail(item.postId)"
        @action="removeFavorite(item)"
      />
    </view>
  </MobileListShell>
</template>

<style scoped lang="scss">
/* #ifdef APP-PLUS */
.my-favorites-shell :deep(.list-shell__topbar) {
  padding-left: 24rpx;
  padding-right: calc(24rpx + var(--app-safe-topbar-right-offset));
}

.my-favorites-shell :deep(.list-shell__back) {
  transform: translateY(-6rpx);
}

.my-favorites-shell :deep(.list-shell__title-group) {
  transform: translateY(-6rpx);
}

.my-favorites-shell :deep(.list-shell__content) {
  padding-top: 86rpx;
}
/* #endif */

.state-wrap { margin-top: 20rpx; }
.list-item { margin-bottom: 16rpx; }
</style>
