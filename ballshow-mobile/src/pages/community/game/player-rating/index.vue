<script setup lang="ts">
import { computed } from 'vue'
import { onLoad, onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MobileAttachmentUploader from '../../_components/MobileAttachmentUploader.vue'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import { buildPageUrl } from '../../../../utils/auth'
import { COMMUNITY_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import { useCommunityPlayerRatingPage } from './useCommunityPlayerRatingPage'

const {
  gameHero,
  player,
  ratingSnapshot,
  reviewList,
  relatedPosts,
  discussionPost,
  discussionCountText,
  loading,
  errorMessage,
  draftScore,
  draftComment,
  draftSummary,
  commentLength,
  scoreChips,
  submitting,
  canSubmit,
  hasMyRating,
  isReviewDrawerOpen,
  replyTarget,
  uploadedAttachments,
  togglingCommentId,
  setDraftScore,
  setDraftComment,
  setReplyTarget,
  cancelReply,
  openReviewDrawer,
  closeReviewDrawer,
  refreshPage,
  submitRating,
  toggleReviewLike,
  resetComposer
} = useCommunityPlayerRatingPage()

const openRelatedPost = (postId: string) => {
  uni.navigateTo({ url: buildPageUrl(COMMUNITY_PAGE_ROUTES.detail, { postId }) })
}

const openDiscussionPost = () => {
  if (!discussionPost.value?.postId) {
    return
  }
  openRelatedPost(String(discussionPost.value.postId))
}

const reviewActionText = computed(() => {
  if (replyTarget.value) {
    return `回复 @${replyTarget.value.authorName}`
  }
  return hasMyRating.value ? '修改这场评价' : '写下你的评分'
})

onLoad((query) => {
  refreshPage(String(query?.gameId || ''), String(query?.playerId || ''))
})

onShow(() => {
  if (player.value?.gameId && player.value.playerId) {
    void refreshPage(player.value.gameId, player.value.playerId)
  }
})

onPullDownRefresh(async () => {
  if (player.value?.gameId && player.value.playerId) {
    await refreshPage(player.value.gameId, player.value.playerId)
  }
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="community-player-rating-page">
    <AppPageHeader subtitle="球员评分" />

    <view v-if="loading && !player" class="community-player-rating-page__state">
      <MobileStateCard title="球员评价加载中" message="正在同步本场 boxscore、评分统计和评论。" />
    </view>

    <view v-else-if="errorMessage" class="community-player-rating-page__state">
      <MobileStateCard title="球员评价加载失败" :message="errorMessage" tone="error" />
    </view>

    <template v-else-if="player">
      <view class="player-rating-match-hero">
        <image class="player-rating-match-hero__image" :src="gameHero.heroImage" :mode="gameHero.heroImageMode" />
        <view class="player-rating-match-hero__shade" />
        <view class="player-rating-match-hero__content">
          <view class="player-rating-match-hero__meta">
            <text class="player-rating-match-hero__badge">{{ gameHero.badgeText }}</text>
            <text class="player-rating-match-hero__meta-line">{{ gameHero.metaLine }}</text>
          </view>

          <view class="player-rating-match-hero__scoreboard">
            <view class="player-rating-match-hero__team">
              <view class="player-rating-match-hero__team-logo">
                <image
                  v-if="gameHero.homeTeam.logoUrl"
                  class="player-rating-match-hero__team-logo-image"
                  :src="gameHero.homeTeam.logoUrl"
                  mode="aspectFit"
                />
                <text v-else class="player-rating-match-hero__team-logo-text">{{ gameHero.homeTeam.shortName }}</text>
              </view>
              <text class="player-rating-match-hero__team-name">{{ gameHero.homeTeam.name }}</text>
              <text class="player-rating-match-hero__team-meta">{{ gameHero.homeTeam.metaText }}</text>
            </view>

            <view class="player-rating-match-hero__score-core">
              <text class="player-rating-match-hero__score">{{ gameHero.homeTeam.scoreText }}</text>
              <text class="player-rating-match-hero__colon">:</text>
              <text class="player-rating-match-hero__score">{{ gameHero.awayTeam.scoreText }}</text>
            </view>

            <view class="player-rating-match-hero__team player-rating-match-hero__team--away">
              <view class="player-rating-match-hero__team-logo">
                <image
                  v-if="gameHero.awayTeam.logoUrl"
                  class="player-rating-match-hero__team-logo-image"
                  :src="gameHero.awayTeam.logoUrl"
                  mode="aspectFit"
                />
                <text v-else class="player-rating-match-hero__team-logo-text">{{ gameHero.awayTeam.shortName }}</text>
              </view>
              <text class="player-rating-match-hero__team-name">{{ gameHero.awayTeam.name }}</text>
              <text class="player-rating-match-hero__team-meta">{{ gameHero.awayTeam.metaText }}</text>
            </view>
          </view>
        </view>
      </view>

      <view class="community-player-rating-page__body">
        <view class="player-rating-player-card">
          <view class="player-rating-player-card__main">
            <image v-if="player.avatarUrl" class="player-rating-player-card__avatar" :src="player.avatarUrl" mode="aspectFill" />
            <view v-else class="player-rating-player-card__avatar player-rating-player-card__avatar--fallback">
              <text>{{ player.playerName.slice(0, 1) }}</text>
            </view>

            <view class="player-rating-player-card__copy">
              <view class="player-rating-player-card__name-row">
                <text class="player-rating-player-card__name">{{ player.playerName }}</text>
                <text class="player-rating-player-card__review-chip">{{ player.reviewCountText }}</text>
              </view>
              <text class="player-rating-player-card__meta">{{ player.teamName }} · {{ player.minutesLabel }}</text>
              <text class="player-rating-player-card__statline">{{ player.statLine }}</text>
            </view>

            <view class="player-rating-player-card__score player-rating-player-card__score--plain">
              <text class="player-rating-player-card__score-main">{{ player.ratingText }}</text>
              <text class="player-rating-player-card__score-sub">本场均分</text>
            </view>
          </view>

          <view class="player-rating-player-card__metrics">
            <view v-for="item in player.summaryCards" :key="item.label" class="player-rating-player-card__metric">
              <text class="player-rating-player-card__metric-label">{{ item.label }}</text>
              <text class="player-rating-player-card__metric-value">{{ item.value }}</text>
            </view>
          </view>
        </view>

        <view class="player-rating-main-card">
          <view class="section-head section-head--compact">
            <view>
              <text class="section-head__eyebrow">Rating Snapshot</text>
              <text class="section-head__title">评分快照</text>
            </view>
            <view class="rating-snapshot-card__score-block">
              <text class="rating-snapshot-card__score">{{ ratingSnapshot.scoreText }}</text>
              <text class="rating-snapshot-card__count">{{ ratingSnapshot.reviewCountText }}</text>
            </view>
          </view>

          <view class="rating-snapshot-card__summary">
            <text class="rating-snapshot-card__stars">{{ ratingSnapshot.starText }}</text>
            <text class="rating-snapshot-card__note">{{ ratingSnapshot.note }}</text>
          </view>

          <view class="rating-snapshot-card__chart">
            <view class="rating-snapshot-card__grid">
              <view v-for="item in 4" :key="item" class="rating-snapshot-card__grid-line" />
            </view>

            <svg class="rating-snapshot-card__svg" viewBox="0 0 320 188" preserveAspectRatio="none">
              <path class="rating-snapshot-card__area" :d="ratingSnapshot.areaPath" />
              <path class="rating-snapshot-card__line" :d="ratingSnapshot.linePath" />
              <circle class="rating-snapshot-card__marker" :cx="ratingSnapshot.markerX" :cy="ratingSnapshot.markerY" r="5" />
            </svg>
          </view>

          <view class="rating-snapshot-card__axis">
            <text v-for="label in ratingSnapshot.axisLabels" :key="label">{{ label }}</text>
          </view>

          <view class="player-rating-quick-entry" @tap="openReviewDrawer()">
            <view>
              <text class="player-rating-quick-entry__title">{{ reviewActionText }}</text>
              <text class="player-rating-quick-entry__desc">{{ draftSummary }}</text>
            </view>
            <text class="player-rating-quick-entry__action">去填写</text>
          </view>

          <view class="rating-stars rating-stars--entry">
            <view
              v-for="score in scoreChips"
              :key="score"
              class="rating-star"
              :class="{ 'is-active': draftScore >= score }"
              @tap.stop="openReviewDrawer(score)"
            >
              <text>★</text>
            </view>
          </view>
        </view>

        <view class="player-rating-comments">
          <view class="section-head section-head--compact">
            <view>
              <text class="section-head__eyebrow">Player Thread</text>
              <text class="section-head__title">球员讨论区 / {{ discussionCountText }}</text>
            </view>
            <text class="section-head__tip" @tap="openDiscussionPost">进入主贴</text>
          </view>

          <view v-if="discussionPost" class="discussion-post-banner" @tap="openDiscussionPost">
            <text class="discussion-post-banner__label">讨论主贴</text>
            <text class="discussion-post-banner__title">{{ discussionPost.content || '进入球员讨论主贴' }}</text>
            <text class="discussion-post-banner__meta">{{ discussionPost.likeCount || 0 }} 赞 · {{ discussionPost.commentCount || 0 }} 评论</text>
          </view>

          <view v-if="reviewList.length" class="comment-list">
            <view v-for="item in reviewList" :key="item.reviewId" class="comment-card comment-card--forum">
              <view class="comment-card__head">
                <view class="comment-card__author">
                  <image v-if="item.authorAvatar" class="comment-card__avatar" :src="item.authorAvatar" mode="aspectFill" />
                  <view v-else class="comment-card__avatar comment-card__avatar--fallback">
                    <text>{{ item.authorName.slice(0, 1) }}</text>
                  </view>
                  <view class="comment-card__copy">
                    <view class="comment-card__identity-row">
                      <text class="comment-card__name">{{ item.authorName }}</text>
                      <view class="comment-card__stars-inline" v-if="item.scoreValue > 0">
                        <text
                          v-for="star in 5"
                          :key="`${item.reviewId}-${star}`"
                          class="comment-card__star"
                          :class="{ 'is-active': star <= item.scoreValue }"
                        >★</text>
                      </view>
                    </view>
                    <text class="comment-card__time">{{ item.timeText }}</text>
                  </view>
                </view>
              </view>

              <text v-if="item.replyToName" class="comment-card__reply-to">回复 @{{ item.replyToName }}</text>
              <text class="comment-card__content">{{ item.content }}</text>

              <view v-if="item.attachments.length" class="comment-card__media-grid">
                <image
                  v-for="attachment in item.attachments"
                  :key="attachment.url"
                  class="comment-card__media-item"
                  :src="attachment.thumbnailUrl || attachment.url"
                  mode="aspectFill"
                />
              </view>

              <view class="comment-card__toolbar">
                <view class="comment-card__tool" @tap="toggleReviewLike(item.reviewId)">
                  <text class="comment-card__tool-icon">{{ item.liked ? '♥' : '♡' }}</text>
                  <text class="comment-card__tool-text">{{ togglingCommentId === item.reviewId ? '处理中' : `点赞 ${item.likeCount}` }}</text>
                </view>
                <view class="comment-card__tool" @tap="setReplyTarget(item)">
                  <text class="comment-card__tool-icon">↩</text>
                  <text class="comment-card__tool-text">回复</text>
                </view>
              </view>
            </view>
          </view>
          <view v-else class="empty-inline-state">
            <text>还没有本场球员讨论，欢迎抢先发言。</text>
          </view>
        </view>

        <view class="player-rating-section">
          <view class="section-head">
            <view>
              <text class="section-head__eyebrow">Related Threads</text>
              <text class="section-head__title">比赛讨论入口</text>
            </view>
            <text class="section-head__tip">继续进入完整讨论页</text>
          </view>

          <view v-if="relatedPosts.length" class="related-list">
            <view v-for="item in relatedPosts" :key="item.postId" class="related-card" @tap="openRelatedPost(item.postId)">
              <view class="related-card__top">
                <text class="related-card__title">{{ item.title }}</text>
                <text class="related-card__arrow">进入讨论</text>
              </view>
              <text class="related-card__meta">{{ item.metaLine }}</text>
            </view>
          </view>
          <view v-else class="empty-inline-state">
            <text>暂时还没有关联帖子，先在比赛讨论里发起第一条观点。</text>
          </view>
        </view>
      </view>

      <view v-if="isReviewDrawerOpen" class="player-rating-review-mask" @tap="closeReviewDrawer">
        <view class="player-rating-review-sheet" @tap.stop>
          <view class="player-rating-review-sheet__head">
            <view>
              <text class="player-rating-review-sheet__eyebrow">Player Discussion</text>
              <text class="player-rating-review-sheet__title">{{ reviewActionText }}</text>
            </view>
            <button class="player-rating-review-sheet__close" @tap="closeReviewDrawer">收起</button>
          </view>

          <view v-if="!replyTarget" class="rating-stars rating-stars--sheet">
            <view
              v-for="score in scoreChips"
              :key="`sheet-${score}`"
              class="rating-star"
              :class="{ 'is-active': draftScore >= score }"
              @tap="setDraftScore(score)"
            >
              <text>★</text>
            </view>
          </view>

          <text class="player-rating-section__current">
            {{
              replyTarget
                ? `将回复 @${replyTarget.authorName}`
                : draftScore
                  ? `${draftScore} 星 / ${player.playerName}`
                  : `请选择 ${player.playerName} 的星级或直接发评论`
            }}
          </text>

          <view v-if="replyTarget" class="player-rating-reply-banner">
            <text class="player-rating-reply-banner__text">正在回复 @{{ replyTarget.authorName }}</text>
            <text class="player-rating-reply-banner__action" @tap="cancelReply">取消</text>
          </view>

          <textarea
            class="player-rating-section__textarea"
            :value="draftComment"
            maxlength="500"
            :placeholder="replyTarget ? `回复 @${replyTarget.authorName}...` : '写下你的评价，比如：关键时刻稳住节奏，第四节处理球很成熟。'"
            @input="setDraftComment"
          />
          <text class="player-rating-section__count">{{ commentLength }}/500</text>

          <view class="player-rating-section__uploader">
            <MobileAttachmentUploader
              v-model="uploadedAttachments"
              type="image"
              :disabled="submitting"
            />
          </view>

          <view class="player-rating-review-sheet__actions">
            <button class="player-rating-submit player-rating-submit--secondary" @tap="resetComposer">重置</button>
            <button class="player-rating-submit" :disabled="!canSubmit" :loading="submitting" @tap="submitRating">
              {{ replyTarget ? '发送回复' : hasMyRating ? '更新评价并发到讨论区' : '提交评价并发到讨论区' }}
            </button>
          </view>
        </view>
      </view>
    </template>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
