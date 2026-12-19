<script setup lang="ts">
import { computed } from 'vue'
import { onLoad, onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import MobileActionButton from '../../../_components/MobileActionButton.vue'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import { useAuthStore } from '../../../../store/auth'
import { buildPageUrl } from '../../../../utils/auth'
import { resolveDisplayImageUrl } from '../../../../utils/media/display'
import { COMMUNITY_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import { useCommunityGameDetailPage } from './useCommunityGameDetailPage'

const authStore = useAuthStore()
const {
  game,
  playerCards,
  discussionRows,
  loading,
  errorMessage,
  draftContent,
  draftLength,
  submittingDiscussion,
  canSubmitDiscussion,
  refreshPage,
  setDraftContent,
  submitDiscussion
} = useCommunityGameDetailPage()

const profileAvatar = computed(() => resolveDisplayImageUrl(authStore.profile?.avatar?.trim() || '', ''))
const resolveAvatarUrl = (value?: string) => resolveDisplayImageUrl(String(value || '').trim(), '')
const metricItems = computed(() => game.value?.summaryCards || [])
const discussionHeroStats = computed(() => {
  if (!game.value) {
    return []
  }

  return [
    {
      label: '比赛状态',
      value: game.value.badgeText,
      hint: game.value.scoreLine
    },
    {
      label: '球员入口',
      value: playerCards.value.length ? `${playerCards.value.length} 人` : '待同步',
      hint: '评分直达'
    },
    {
      label: '讨论热度',
      value: discussionRows.value.length ? `${discussionRows.value.length} 条` : '首条待发',
      hint: '实时交流'
    }
  ]
})

const openRelatedPost = (postId: string) => {
  uni.navigateTo({ url: buildPageUrl(COMMUNITY_PAGE_ROUTES.detail, { postId }) })
}

const openPlayerRating = (playerId: string) => {
  if (!game.value?.gameId) {
    return
  }

  uni.navigateTo({
    url: buildPageUrl(COMMUNITY_PAGE_ROUTES.playerRating, { gameId: game.value.gameId, playerId })
  })
}

onLoad((query) => {
  authStore.bootstrap()
  refreshPage(String(query?.gameId || ''))
})

onShow(() => {
  authStore.bootstrap()
  if (game.value?.gameId) {
    void refreshPage(game.value.gameId)
  }
})

onPullDownRefresh(async () => {
  if (game.value?.gameId) {
    await refreshPage(game.value.gameId)
  }
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="community-game-detail-page-wrap">
    <AppPageHeader subtitle="社区讨论" :back-url="COMMUNITY_PAGE_ROUTES.center">
      <template #default>
        <view class="community-game-topbar__avatar">
          <image
            v-if="profileAvatar"
            class="community-game-topbar__avatar-img"
            :src="profileAvatar"
            mode="aspectFill"
          />
          <view v-else class="community-game-topbar__avatar-placeholder">
            <view class="community-game-topbar__avatar-head" />
            <view class="community-game-topbar__avatar-body" />
          </view>
        </view>
      </template>
    </AppPageHeader>

    <view class="community-game-detail-page__shell">
      <MobileWorkbenchPageShell
        class="community-game-detail-page"
        eyebrow="比赛讨论"
        :title="game?.title || '比赛讨论'"
        :description="game?.subtitle || '围绕这场比赛查看球员评价入口和实时讨论。'"
        :metrics="metricItems"
        footnote="这里承接比赛详情页里的讨论入口：上面是比赛快照和球员评分入口，下面是本场球迷评论流。"
      >
        <template #heroFooter>
          <view class="discussion-hero-overview">
            <view
              v-for="item in discussionHeroStats"
              :key="item.label"
              class="discussion-hero-overview__card"
            >
              <text class="discussion-hero-overview__label">{{ item.label }}</text>
              <text class="discussion-hero-overview__value">{{ item.value }}</text>
              <text class="discussion-hero-overview__hint">{{ item.hint }}</text>
            </view>
          </view>
        </template>

        <view v-if="loading && !game" class="state-wrap">
          <MobileStateCard title="比赛讨论加载中" message="正在同步本场比赛的球员评分入口和讨论流。" />
        </view>

        <view v-else-if="errorMessage" class="state-wrap">
          <MobileStateCard title="比赛讨论加载失败" :message="errorMessage" tone="error" />
        </view>

        <template v-else-if="game">
          <MobileWorkbenchSectionCard step="比赛" title="比赛快照" :description="game.stageText">
            <view class="game-brief-card">
              <view class="game-brief-card__glow" />
              <view class="game-brief-card__top">
                <text class="game-brief-card__badge">{{ game.badgeText }}</text>
                <text class="game-brief-card__score">{{ game.scoreLine }}</text>
              </view>
              <text class="game-brief-card__meta">{{ game.scheduleLine }}</text>
              <text class="game-brief-card__meta">{{ game.locationLine }}</text>
              <text class="game-brief-card__briefing">{{ game.briefing }}</text>
            </view>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            step="球员评分"
            title="本场球员评价入口"
            description="点击球员进入该球员的专属评分与评论页。"
          >
            <view v-if="playerCards.length" class="player-entry-list">
              <view v-for="item in playerCards" :key="item.playerId" class="player-entry-card" @tap="openPlayerRating(item.playerId)">
                <view class="player-entry-card__identity">
                  <image v-if="resolveAvatarUrl(item.avatarUrl)" class="player-entry-card__avatar" :src="resolveAvatarUrl(item.avatarUrl)" mode="aspectFill" />
                  <view v-else class="player-entry-card__avatar player-entry-card__avatar--fallback">
                    <text>{{ item.playerName.slice(0, 1) }}</text>
                  </view>
                  <view class="player-entry-card__copy">
                    <text class="player-entry-card__name">{{ item.playerName }}</text>
                    <text class="player-entry-card__meta">{{ item.teamName }} · {{ item.statLine }}</text>
                  </view>
                </view>
                <view class="player-entry-card__score">
                  <text class="player-entry-card__score-main">{{ item.ratingText }}</text>
                  <text class="player-entry-card__score-sub">{{ item.reviewCountText }}</text>
                </view>
              </view>
            </view>
            <view v-else class="empty-inline-state">
              <text>球员 boxscore 和评分数据还在同步。</text>
            </view>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            step="讨论输入"
            title="发起本场讨论"
            description="像看比赛直播一样，直接留下你对这场球的即时评价。"
          >
            <view class="discussion-composer-card">
              <textarea
                class="discussion-textarea"
                :value="draftContent"
                maxlength="200"
                placeholder="比如：第四节换防太慢，比赛转折点就在这一段。"
                @input="setDraftContent"
              />
              <view class="discussion-composer__footer">
                <text class="discussion-composer__count">{{ draftLength }}/200</text>
                <MobileActionButton class="discussion-composer__submit" compact :disabled="!canSubmitDiscussion" :loading="submittingDiscussion" @tap="submitDiscussion">
                  发布讨论
                </MobileActionButton>
              </view>
            </view>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            step="评论流"
            title="本场讨论"
            :description="discussionRows.length ? `已同步 ${discussionRows.length} 条本场讨论。` : '还没有人发言，先来占据第一条。'"
          >
            <view v-if="discussionRows.length" class="discussion-list">
              <view v-for="item in discussionRows" :key="item.postId" class="discussion-card" @tap="openRelatedPost(item.postId)">
                <view class="discussion-card__head">
                  <view class="discussion-card__identity">
                    <image v-if="resolveAvatarUrl(item.avatarUrl)" class="discussion-card__avatar" :src="resolveAvatarUrl(item.avatarUrl)" mode="aspectFill" />
                    <view v-else class="discussion-card__avatar discussion-card__avatar--fallback">
                      <text>{{ item.authorName.slice(0, 1) }}</text>
                    </view>
                    <view>
                      <text class="discussion-card__author">{{ item.authorName }}</text>
                      <text class="discussion-card__time">{{ item.timeText }}</text>
                    </view>
                  </view>
                  <text class="discussion-card__badge">{{ item.badgeText }}</text>
                </view>
                <text class="discussion-card__content">{{ item.content }}</text>
                <view class="discussion-card__footer">
                  <text>{{ item.metricLine }}</text>
                  <text class="discussion-card__link">查看详情</text>
                </view>
              </view>
            </view>
            <view v-else class="empty-inline-state">
              <text>还没有本场讨论，先发一条你的看法。</text>
            </view>
          </MobileWorkbenchSectionCard>
        </template>
      </MobileWorkbenchPageShell>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
