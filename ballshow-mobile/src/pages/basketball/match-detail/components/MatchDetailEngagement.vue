<script setup lang="ts">
import { computed, ref } from 'vue'
import type {
  DiscussionPreviewRow,
  GameRatingSummary,
  PlayerPerformanceRow
} from '../social/useMatchDetailSocial'

const props = defineProps<{
  homeTeamLabel: string
  awayTeamLabel: string
  homePlayerRows: PlayerPerformanceRow[]
  awayPlayerRows: PlayerPerformanceRow[]
  playerRows: PlayerPerformanceRow[]
  postRows: DiscussionPreviewRow[]
  ratingSummary: GameRatingSummary
  loadingSocial: boolean
  socialError: string
  mode?: 'rating' | 'discussion' | 'all'
}>()

const emit = defineEmits<{
  (event: 'open-player', playerId: string): void
  (event: 'open-post', postId: string): void
  (event: 'create-discussion'): void
  (event: 'open-discussion-center'): void
}>()

const activeTeamSide = ref<'home' | 'away'>('home')
const activePlayerRows = computed(() =>
  activeTeamSide.value === 'home' ? props.homePlayerRows : props.awayPlayerRows
)
const activeTeamLabel = computed(() =>
  activeTeamSide.value === 'home' ? props.homeTeamLabel : props.awayTeamLabel
)
const overallTopPlayer = computed(() => props.playerRows[0] || null)
const showRatings = computed(() => props.mode !== 'discussion')
const showDiscussion = computed(() => props.mode !== 'rating')
const ratingBadge = computed(() => {
  if (props.ratingSummary.countText !== '暂无评分' || !props.playerRows.length) {
    return props.ratingSummary
  }

  return {
    avgScoreText: '实时',
    countText: `${props.playerRows.length} 人`
  }
})
const ratingLeadText = computed(() => {
  if (!overallTopPlayer.value) {
    return '评分同步后，会在这里展示本场最亮的球员表现。'
  }

  return `${overallTopPlayer.value.teamName} · ${overallTopPlayer.value.scoringText} · ${overallTopPlayer.value.reviewText}`
})
const discussionLead = computed(() =>
  props.postRows.length
    ? `已同步 ${props.postRows.length} 条本场讨论，按时间流继续刷新。`
    : '还没有本场讨论，先来留下第一条比赛评价。'
)
const switchToHome = () => {
  activeTeamSide.value = 'home'
}
const switchToAway = () => {
  activeTeamSide.value = 'away'
}
</script>

<template>
  <view v-if="showRatings" class="match-rating-page">
    <view class="match-rating-page__header">
      <view>
        <text class="match-rating-page__title">球员评分</text>
        <text class="match-rating-page__meta">Player Ratings</text>
      </view>
      <view class="match-rating-page__badge">
        <text class="match-rating-page__badge-value">{{ ratingBadge.avgScoreText }}</text>
        <text class="match-rating-page__badge-meta">{{ ratingBadge.countText }}</text>
      </view>
    </view>

    <view class="match-rating-switch">
      <button
        class="match-rating-switch__item"
        :class="{ 'is-active': activeTeamSide === 'home' }"
        @tap="switchToHome"
      >
        <text>{{ props.homeTeamLabel }}</text>
        <text>{{ props.homePlayerRows.length }} 人</text>
      </button>
      <button
        class="match-rating-switch__item"
        :class="{ 'is-active': activeTeamSide === 'away' }"
        @tap="switchToAway"
      >
        <text>{{ props.awayTeamLabel }}</text>
        <text>{{ props.awayPlayerRows.length }} 人</text>
      </button>
    </view>

    <view v-if="overallTopPlayer" class="match-rating-callout">
      <view class="match-rating-callout__copy">
        <text class="match-rating-callout__eyebrow">当前焦点</text>
        <text class="match-rating-callout__name">{{ overallTopPlayer.playerName }}</text>
        <text class="match-rating-callout__meta">{{ ratingLeadText }}</text>
      </view>
      <view class="match-rating-callout__score">
        <text class="match-rating-callout__score-main">{{ overallTopPlayer.ratingText }}</text>
        <text class="match-rating-callout__score-sub">{{ overallTopPlayer.reviewText }}</text>
      </view>
    </view>

    <view v-if="activePlayerRows.length" class="match-rating-list">
      <view class="match-rating-list__head">
        <text class="match-rating-list__title">{{ activeTeamLabel }}</text>
        <text class="match-rating-list__meta">不再按得分强制排序，保持自然轮换顺序，点击进入球员专属评价页。</text>
      </view>

      <view v-for="row in activePlayerRows" :key="row.statId" class="match-rating-card" @tap="emit('open-player', row.playerId)">
        <view class="match-rating-card__main">
          <view class="match-rating-card__portrait">
            <view class="match-rating-card__avatar">
              <image
                v-if="row.avatarUrl"
                class="match-rating-card__avatar-image"
                :src="row.avatarUrl"
                mode="aspectFill"
              />
              <text v-else class="match-rating-card__avatar-text">{{ row.playerName.slice(0, 1) }}</text>
            </view>
          </view>

          <view class="match-rating-card__body">
            <view class="match-rating-card__top">
              <view class="match-rating-card__identity">
                <text class="match-rating-card__name">{{ row.playerName }}</text>
                <text class="match-rating-card__team">{{ `${row.teamName} · ${row.supportText}` }}</text>
              </view>
              <view class="match-rating-card__score">
                <text class="match-rating-card__score-main">{{ row.ratingText }}</text>
                <text class="match-rating-card__score-sub">{{ row.reviewText }}</text>
              </view>
            </view>

            <text class="match-rating-card__statline">{{ `${row.scoringText} / ${row.impactText}` }}</text>
            <view class="match-rating-card__review">
              <text class="match-rating-card__stars">{{ row.starText }}</text>
              <text class="match-rating-card__review-text">点击进入这位球员的专属评分页</text>
            </view>

            <view class="match-rating-card__quote">
              <text>{{ row.hotCommentText }}</text>
            </view>
          </view>
        </view>

        <view class="match-rating-card__actions">
          <text class="match-rating-card__link">查看球员评价</text>
          <text class="match-rating-card__jump">进入</text>
        </view>
      </view>
    </view>

    <view v-else class="match-empty-card">
      <text class="match-empty-card__title">{{ activeTeamLabel }} 技术统计同步中</text>
      <text class="match-empty-card__desc">
        比赛结束后会从 boxscore 同步球员得分、篮板、助攻和社区评分入口。
      </text>
    </view>
  </view>

  <view v-if="showDiscussion" class="match-talk-page">
    <view class="match-talk-page__header">
      <view class="match-talk-page__copy">
        <text class="match-talk-page__title">本场讨论</text>
        <text class="match-talk-page__meta">Live Game Talk</text>
      </view>
      <button class="match-talk-page__action" @tap="emit('create-discussion')">发起讨论</button>
    </view>

    <view class="match-talk-toolbar">
      <view class="match-talk-toolbar__summary">
        <text class="match-talk-toolbar__title">比赛评分 {{ props.ratingSummary.avgScoreText }}</text>
        <text class="match-talk-toolbar__desc">
          {{ props.ratingSummary.countText }} · {{ discussionLead }}
        </text>
      </view>
      <button class="match-talk-toolbar__link" @tap="emit('open-discussion-center')">进入完整讨论页</button>
    </view>

    <view class="match-talk-panel">
      <view v-if="props.loadingSocial" class="match-empty-card match-empty-card--compact">
        <text class="match-empty-card__desc">正在同步本场讨论和评分...</text>
      </view>
      <view v-else-if="props.postRows.length" class="match-post-list">
        <view
          v-for="post in props.postRows"
          :key="post.postId"
          class="match-post-card"
          @tap="emit('open-post', post.postId)"
        >
          <view class="match-post-card__top">
            <view class="match-post-card__author">
              <view class="match-post-card__avatar">
                <image
                  v-if="post.avatarUrl"
                  class="match-post-card__avatar-image"
                  :src="post.avatarUrl"
                  mode="aspectFill"
                />
                <text v-else>{{ post.authorName.slice(0, 1) }}</text>
              </view>
              <view class="match-post-card__identity">
                <view class="match-post-card__name-row">
                  <text class="match-post-card__name">{{ post.authorName }}</text>
                  <text class="match-post-card__badge">{{ post.badgeText }}</text>
                </view>
                <text class="match-post-card__time">{{ post.timeLabel }}</text>
              </view>
            </view>
            <text class="match-post-card__more">···</text>
          </view>

          <text class="match-post-card__content">{{ post.contentPreview }}</text>

          <view class="match-post-card__footer">
            <text class="match-post-card__metric-line">{{ post.metricLine }}</text>
            <text class="match-post-card__link">查看详情</text>
          </view>
        </view>
      </view>
      <view v-else class="match-empty-card match-empty-card--compact">
        <text class="match-empty-card__title">还没有本场讨论</text>
        <text class="match-empty-card__desc">
          这里应该像比赛直播评论流一样持续刷新，现在可以先发一条你的赛后观点。
        </text>
      </view>

      <text v-if="props.socialError" class="match-talk-panel__error">{{ props.socialError }}</text>
    </view>
  </view>
</template>

<style scoped src="./MatchDetailEngagement.scss" lang="scss"></style>
