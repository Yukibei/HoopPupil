import { computed, ref } from 'vue'
import {
  createCommunityComment,
  listCommunityComments,
  toggleCommunityLike,
  type CommunityPost,
  type CreateCommunityCommentPayload
} from '../../../../api/community/post'
import {
  ensureCommunityGamePlayerDiscussionPost,
  getCommunityGameBoxScore,
  getCommunityGameMyPlayerRatings,
  getCommunityGamePlayerRatingStats,
  getCommunityGameRatingStats,
  submitCommunityGamePlayerRating,
  type CommunityGameBoxScorePlayer,
  type CommunityGamePlayerRatingRecord,
  type CommunityGamePlayerRatingStats
} from '../../../../api/community/game'
import type { NormalizedAttachment } from '../../../../utils/content'
import { toPostMediaUrlsJson } from '../../../../utils/content'
import { resolveErrorMessage } from '../../../../utils/format'
import {
  buildGameHeroViewModel,
  buildPlayerViewModel,
  buildRelatedPosts,
  buildReviewRows,
  buildSnapshot,
  pickMyRating,
  pickPlayer,
  pickPlayerStats,
  scoreChips,
  toNumber,
  toText,
  type PlayerRatingViewModel,
  type RelatedPostRow,
  type PlayerReviewRow
} from './player-rating-presenter'

const COMMENT_PAGE_SIZE = 100
const COMMENT_MAX_LENGTH = 500

export const useCommunityPlayerRatingPage = () => {
  const currentGameId = ref('')
  const currentPlayerId = ref('')
  const player = ref<PlayerRatingViewModel | null>(null)
  const allPlayers = ref<CommunityGameBoxScorePlayer[]>([])
  const playerStatsRecord = ref<CommunityGamePlayerRatingStats | null>(null)
  const reviewList = ref<PlayerReviewRow[]>([])
  const relatedPosts = ref<RelatedPostRow[]>([])
  const discussionPost = ref<CommunityPost | null>(null)
  const replyTarget = ref<PlayerReviewRow | null>(null)
  const uploadedAttachments = ref<NormalizedAttachment[]>([])
  const loading = ref(false)
  const submitting = ref(false)
  const togglingCommentId = ref('')
  const errorMessage = ref('')
  const draftScore = ref(0)
  const draftComment = ref('')
  const myRatingRecord = ref<CommunityGamePlayerRatingRecord | null>(null)
  const gameRatingCount = ref(0)
  const isReviewDrawerOpen = ref(false)

  const hasMyRating = computed(() => Boolean(myRatingRecord.value && toNumber(myRatingRecord.value.score) > 0))
  const commentLength = computed(() => draftComment.value.trim().length)
  const canSubmit = computed(() => {
    const hasRating = draftScore.value > 0
    const hasComment = commentLength.value > 0
    const commentWithinLimit = commentLength.value <= COMMENT_MAX_LENGTH
    return !submitting.value && ((hasRating && commentWithinLimit) || (hasComment && commentWithinLimit))
  })
  const draftSummary = computed(() => {
    const scoreText = draftScore.value ? `${draftScore.value} 星` : '只发评论'
    const replyText = replyTarget.value ? `回复 @${replyTarget.value.authorName}` : '发布到球员讨论区'
    const attachmentText = uploadedAttachments.value.length ? `，含 ${uploadedAttachments.value.length} 张图` : ''
    return `${scoreText} / ${replyText}${attachmentText}`
  })
  const gameHero = computed(() => buildGameHeroViewModel(allPlayers.value, player.value?.playerName || '', gameRatingCount.value))
  const ratingSnapshot = computed(() => buildSnapshot(playerStatsRecord.value, myRatingRecord.value))
  const discussionCountText = computed(() => {
    const count = discussionPost.value?.commentCount ?? reviewList.value.length
    return `${Number(count || 0)} 条讨论`
  })

  const setDraftScore = (value: number) => {
    draftScore.value = value
  }

  const setDraftComment = (event: Event) => {
    const payload = event as Event & { detail?: { value?: string } }
    draftComment.value = payload.detail?.value || ''
  }

  const openReviewDrawer = (score?: number) => {
    if (typeof score === 'number' && score > 0) {
      draftScore.value = score
    }
    isReviewDrawerOpen.value = true
  }

  const closeReviewDrawer = () => {
    isReviewDrawerOpen.value = false
    replyTarget.value = null
    uploadedAttachments.value = []
    draftComment.value = toText(myRatingRecord.value?.comment)
    draftScore.value = toNumber(myRatingRecord.value?.score)
  }

  const resetComposer = () => {
    replyTarget.value = null
    uploadedAttachments.value = []
    draftScore.value = toNumber(myRatingRecord.value?.score)
    draftComment.value = toText(myRatingRecord.value?.comment)
  }

  const setReplyTarget = (review: PlayerReviewRow) => {
    replyTarget.value = review
    uploadedAttachments.value = []
    draftComment.value = ''
    draftScore.value = toNumber(myRatingRecord.value?.score)
    openReviewDrawer()
  }

  const cancelReply = () => {
    replyTarget.value = null
  }

  const hydrateDraft = (record: CommunityGamePlayerRatingRecord | null) => {
    myRatingRecord.value = record
    draftScore.value = toNumber(record?.score)
    draftComment.value = toText(record?.comment)
  }

  const resetPage = (message: string) => {
    errorMessage.value = message
    player.value = null
    allPlayers.value = []
    playerStatsRecord.value = null
    reviewList.value = []
    relatedPosts.value = []
    discussionPost.value = null
  }

  const loadDiscussionComments = async (postId: string | number) => {
    const response = await listCommunityComments({
      pageNum: 1,
      pageSize: COMMENT_PAGE_SIZE,
      postId
    })
    reviewList.value = buildReviewRows(response.rows || [])
  }

  const refreshPage = async (gameId = currentGameId.value, playerId = currentPlayerId.value) => {
    currentGameId.value = gameId.trim()
    currentPlayerId.value = playerId.trim()

    if (!currentGameId.value || !currentPlayerId.value) {
      resetPage('缺少比赛或球员标识')
      return
    }

    loading.value = true
    errorMessage.value = ''

    try {
      const [boxScoreResult, playerStatsResult, myRatingsResult, postsResult, gameRatingResult] = await Promise.all([
        getCommunityGameBoxScore(currentGameId.value),
        getCommunityGamePlayerRatingStats(currentGameId.value),
        getCommunityGameMyPlayerRatings(currentGameId.value),
        buildRelatedPosts(currentGameId.value),
        getCommunityGameRatingStats(currentGameId.value)
      ])

      const players = boxScoreResult.data?.players || []
      const playerStatsRows = playerStatsResult.data || []
      const myRatingsRows = myRatingsResult.data || []
      const boxPlayer = pickPlayer(players, currentPlayerId.value)
      const playerStats = pickPlayerStats(playerStatsRows, currentPlayerId.value)
      const myRating = pickMyRating(myRatingsRows, currentPlayerId.value)
      const nextPlayer = buildPlayerViewModel(currentGameId.value, currentPlayerId.value, boxPlayer, playerStats, myRating)

      if (!nextPlayer) {
        throw new Error('未找到对应球员评价')
      }

      const discussionPostResponse = await ensureCommunityGamePlayerDiscussionPost(currentGameId.value, currentPlayerId.value, {
        playerName: nextPlayer.playerName
      })
      const post = discussionPostResponse.data || null
      if (!post?.postId) {
        throw new Error('球员讨论主贴初始化失败')
      }

      allPlayers.value = players
      playerStatsRecord.value = playerStats
      player.value = nextPlayer
      relatedPosts.value = postsResult
      gameRatingCount.value = toNumber(gameRatingResult.data?.ratingCount)
      hydrateDraft(myRating)
      discussionPost.value = {
        ...post,
        postId: post.postId
      }
      await loadDiscussionComments(post.postId)
    } catch (error) {
      resetPage(resolveErrorMessage(error, '球员评价加载失败'))
    } finally {
      loading.value = false
    }
  }

  const submitRating = async () => {
    if (!player.value || !discussionPost.value?.postId || !canSubmit.value) {
      return
    }

    const trimmedComment = draftComment.value.trim()
    const baseScore = toNumber(myRatingRecord.value?.score)
    const baseComment = toText(myRatingRecord.value?.comment)
    const shouldSubmitRating = !replyTarget.value && draftScore.value > 0 && (
      !hasMyRating.value ||
      draftScore.value !== baseScore ||
      trimmedComment !== baseComment
    )

    submitting.value = true

    try {
      if (shouldSubmitRating) {
        await submitCommunityGamePlayerRating(player.value.gameId, player.value.playerId, {
          score: draftScore.value,
          comment: trimmedComment || undefined,
          playerName: player.value.playerName
        })
      }

      if (trimmedComment) {
        const payload: CreateCommunityCommentPayload = {
          postId: discussionPost.value.postId,
          content: trimmedComment,
          parentId: replyTarget.value?.reviewId || undefined,
          mediaUrls: toPostMediaUrlsJson(uploadedAttachments.value) || undefined
        }
        await createCommunityComment(payload)
      }

      uni.showToast({ title: shouldSubmitRating || trimmedComment ? '已发布到讨论区' : '已完成', icon: 'success' })
      closeReviewDrawer()
      await refreshPage(player.value.gameId, player.value.playerId)
    } catch (error) {
      uni.showToast({ title: resolveErrorMessage(error, '提交失败'), icon: 'none' })
    } finally {
      submitting.value = false
    }
  }

  const toggleReviewLike = async (reviewId: string) => {
    if (!reviewId || togglingCommentId.value) {
      return
    }

    togglingCommentId.value = reviewId
    try {
      const response = await toggleCommunityLike('comment', reviewId)
      reviewList.value = reviewList.value.map((item) => {
        if (item.reviewId !== reviewId) {
          return item
        }
        const nextLiked = typeof response.liked === 'boolean' ? response.liked : !item.liked
        return {
          ...item,
          liked: nextLiked,
          likeCount: nextLiked ? item.likeCount + 1 : Math.max(item.likeCount - 1, 0)
        }
      })
    } catch (error) {
      uni.showToast({ title: resolveErrorMessage(error, '点赞失败'), icon: 'none' })
    } finally {
      togglingCommentId.value = ''
    }
  }

  return {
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
  }
}
