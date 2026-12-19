<script setup lang="ts">
import { computed } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileCardSkeleton from '../_components/MobileCardSkeleton.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import MobileListShell from '../_components/shells/MobileListShell.vue'
import MobileSubpageIntroCard from '../_components/shells/MobileSubpageIntroCard.vue'
import MineCenterIcon from './_components/MineCenterIcon.vue'
import MinePostCard from './_components/MinePostCard.vue'
import { buildPageUrl, getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { COMMUNITY_PAGE_ROUTES } from '../../utils/pageRoutes'
import { useMyPostsPage } from '../../hooks/mine'

const { loading, errorMessage, total, posts, isLoggedIn, loadMyPosts } = useMyPostsPage()

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })
const openDetail = (postId: string) => uni.navigateTo({ url: buildPageUrl(COMMUNITY_PAGE_ROUTES.detail, { postId }) })
const openCreate = () => uni.navigateTo({ url: COMMUNITY_PAGE_ROUTES.create })
const shellSubtitle = computed(() => (isLoggedIn.value ? `${total.value} 条` : ''))
const introSignals = computed(() => (
  isLoggedIn.value
    ? [
        { label: '已发布', value: String(total.value) },
        { label: '最近更新', value: posts.value[0]?.createTime || '暂无' },
        { label: '当前状态', value: posts.value.length ? '可继续管理' : '等待发帖' }
      ]
    : [
        { label: '帖子', value: '登录后查看' },
        { label: '互动', value: '待同步' },
        { label: '入口', value: '可直接发帖' }
      ]
))

onShow(() => void loadMyPosts())
onPullDownRefresh(async () => { await loadMyPosts(); uni.stopPullDownRefresh() })
</script>

<template>
  <MobileListShell class="my-posts-shell" title="我的帖子" :subtitle="shellSubtitle">
    <template #actions>
      <view v-if="isLoggedIn" class="shell-action" @tap="openCreate">
        <MineCenterIcon name="plus" />
      </view>
    </template>

    <MobileSubpageIntroCard
      eyebrow="内容管理"
      title="这里集中管理你发过的内容"
      :description="isLoggedIn ? '先看发帖数量和最近更新时间，再决定继续编辑还是回社区发布新内容。' : '登录后可查看已发布内容并继续发帖。'"
      :stats="introSignals"
    />

    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard title="登录后查看帖子" message="登录后可管理已发布的内容" button-text="去登录" @action="openLogin" />
    </view>

    <view v-else-if="errorMessage" class="state-wrap">
      <MobileStateCard title="加载失败" :message="errorMessage" tone="error" button-text="重试" @action="loadMyPosts" />
    </view>

    <MobileCardSkeleton v-else-if="loading && !posts.length" :count="3" />

    <view v-else-if="!posts.length" class="state-wrap">
      <MobileStateCard message="还没有发布内容" />
    </view>

    <view v-for="post in posts" :key="post.postId" class="list-item">
      <MinePostCard
        :avatar="post.avatar"
        :title="post.nickName"
        :subtitle="post.createTime"
        :content="post.content || '暂无内容'"
        :meta="`点赞 ${post.likeCount} · 评论 ${post.commentCount}`"
        @tap="openDetail(post.postId)"
      />
    </view>
  </MobileListShell>
</template>

<style scoped lang="scss">
@use '../_components/shells/_shell-base.scss' as shell;

/* #ifdef APP-PLUS */
.my-posts-shell :deep(.list-shell__topbar) {
  padding-left: 24rpx;
  padding-right: calc(24rpx + var(--app-safe-topbar-right-offset));
}

.my-posts-shell :deep(.list-shell__back) {
  transform: translateY(-6rpx);
}

.my-posts-shell :deep(.list-shell__title-group) {
  transform: translateY(-6rpx);
}

.my-posts-shell :deep(.list-shell__actions) {
  transform: translateY(-6rpx);
}

.my-posts-shell :deep(.list-shell__content) {
  padding-top: 86rpx;
}
/* #endif */

.shell-action {
  @include shell.shell-topbar-action();

  :deep(.mine-center-icon) { width: 32rpx; height: 32rpx; color: shell.$shell-text-strong; }
}

.state-wrap { margin-top: 20rpx; }
.list-item { margin-bottom: 16rpx; }
</style>
