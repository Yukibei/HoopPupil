import { computed, ref } from 'vue'
import {
  checkCommunityFavorite,
  createCommunityComment,
  getCommunityPost,
  listCommunityComments,
  toggleCommunityFavorite,
  toggleCommunityLike
} from '../../../../api/community'
import { useAuthStore } from '../../../../store/auth'
import { useMessageStore } from '../../../../store/message'
import { getCurrentPageUrl, openLoginPage } from '../../../../utils/auth'
import { resolveErrorMessage } from '../../../../utils/format'
import {
  normalizeCommunityComment,
  normalizeCommunityPost,
  type NormalizedCommunityComment,
  type NormalizedCommunityPost
} from '../../../../utils/content'
import { useCommunityAuthorSocial } from './useCommunityAuthorSocial'

const COMMENT_PAGE_SIZE = 50
const COMMENT_MAX_LENGTH = 500

export const useCommunityDetailPage = () => {
  const authStore = useAuthStore()
  const messageStore = useMessageStore()
  const postId = ref('')
  const currentPost = ref<NormalizedCommunityPost | null>(null)
  const comments = ref<NormalizedCommunityComment[]>([])
  const loadingDetail = ref(false)
  const loadingComments = ref(false)
  const detailError = ref('')
  const commentError = ref('')
  const commentContent = ref('')
  const submittingComment = ref(false)
  const togglingPostLike = ref(false)
  const togglingFavorite = ref(false)
  const favorited = ref(false)

  const isLoggedIn = computed(() => authStore.isLoggedIn)
  const currentUserId = computed(() => String(authStore.profile?.userId ?? ''))
  const commentLength = computed(() => commentContent.value.trim().length)
  const canSubmitComment = computed(() => commentLength.value > 0 && commentLength.value <= COMMENT_MAX_LENGTH && !submittingComment.value)
  const isOwnPost = computed(() => Boolean(currentPost.value?.userId) && currentPost.value?.userId === currentUserId.value)
  const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })

  const ensureLoggedIn = () => {
    authStore.bootstrap()
    if (authStore.isLoggedIn) return true
    openLogin()
    return false
  }

  const { loadingAuthorSocial, togglingFollow, authorFollowing, authorFollowingCount, authorFollowerCount, canToggleFollow, resetAuthorSocial, loadAuthorSocial, toggleAuthorFollow } = useCommunityAuthorSocial(() => currentPost.value?.userId || '', () => isOwnPost.value, ensureLoggedIn)
  const setPostId = (value: string) => { postId.value = value.trim() }

  const loadPostDetail = async () => {
    if (!postId.value) {
      currentPost.value = null
      detailError.value = '缺少帖子标识'
      resetAuthorSocial()
      return
    }

    if (!authStore.isLoggedIn) {
      currentPost.value = null
      detailError.value = '请先登录后查看帖子详情'
      resetAuthorSocial()
      return
    }

    loadingDetail.value = true
    detailError.value = ''

    try {
      const response = await getCommunityPost(postId.value)
      currentPost.value = normalizeCommunityPost(response.data)
      await loadAuthorSocial()
    } catch (error) {
      currentPost.value = null
      detailError.value = resolveErrorMessage(error, '帖子详情加载失败')
      resetAuthorSocial()
    } finally {
      loadingDetail.value = false
    }
  }

  const loadComments = async () => {
    if (!postId.value || !authStore.isLoggedIn) {
      comments.value = []
      commentError.value = ''
      return
    }

    loadingComments.value = true
    commentError.value = ''

    try {
      const response = await listCommunityComments({
        pageNum: 1,
        pageSize: COMMENT_PAGE_SIZE,
        postId: postId.value
      })
      comments.value = (response.rows || []).map(normalizeCommunityComment)
    } catch (error) {
      comments.value = []
      commentError.value = resolveErrorMessage(error, '评论列表加载失败')
    } finally {
      loadingComments.value = false
    }
  }

  const loadFavoriteStatus = async () => {
    if (!postId.value || !authStore.isLoggedIn) {
      favorited.value = false
      return
    }

    try {
      const response = await checkCommunityFavorite('post', postId.value)
      favorited.value = Boolean(response.data)
    } catch {
      favorited.value = false
    }
  }

  const refreshPage = async () => {
    authStore.bootstrap()
    authStore.setActiveTab('community')

    if (!postId.value) {
      currentPost.value = null
      comments.value = []
      detailError.value = '缺少帖子标识'
      commentError.value = ''
      resetAuthorSocial()
      return
    }

    if (!authStore.isLoggedIn) {
      currentPost.value = null
      comments.value = []
      detailError.value = '请先登录后查看帖子详情'
      commentError.value = ''
      favorited.value = false
      resetAuthorSocial()
      messageStore.clearUnreadCount()
      return
    }

    await Promise.all([loadPostDetail(), loadComments(), loadFavoriteStatus(), messageStore.refreshUnreadCount()])
  }

  const submitComment = async () => {
    if (!ensureLoggedIn()) {
      return
    }

    const content = commentContent.value.trim()
    if (!content) {
      uni.showToast({ title: '请输入评论内容', icon: 'none' })
      return
    }
    if (content.length > COMMENT_MAX_LENGTH) {
      uni.showToast({ title: `评论不能超过 ${COMMENT_MAX_LENGTH} 字`, icon: 'none' })
      return
    }
    if (!postId.value) {
      uni.showToast({ title: '缺少帖子标识', icon: 'none' })
      return
    }

    submittingComment.value = true
    commentError.value = ''

    try {
      await createCommunityComment({ postId: postId.value, content })
      commentContent.value = ''
      uni.showToast({ title: '评论成功', icon: 'success' })
      await Promise.all([loadPostDetail(), loadComments()])
    } catch (error) {
      commentError.value = resolveErrorMessage(error, '评论发布失败')
      uni.showToast({ title: commentError.value, icon: 'none' })
    } finally {
      submittingComment.value = false
    }
  }

  const togglePostLike = async () => {
    if (!currentPost.value || !ensureLoggedIn()) {
      return
    }

    togglingPostLike.value = true

    try {
      const response = await toggleCommunityLike('post', currentPost.value.postId)
      const nextLiked = typeof response.liked === 'boolean' ? response.liked : !currentPost.value.liked
      const nextLikeCount = nextLiked ? currentPost.value.likeCount + 1 : Math.max(currentPost.value.likeCount - 1, 0)

      currentPost.value = {
        ...currentPost.value,
        liked: nextLiked,
        likeCount: nextLikeCount
      }

      uni.showToast({ title: nextLiked ? '点赞成功' : '已取消点赞', icon: 'none' })
    } catch (error) {
      uni.showToast({ title: resolveErrorMessage(error, '点赞操作失败'), icon: 'none' })
    } finally {
      togglingPostLike.value = false
    }
  }

  const togglePostFavorite = async () => {
    if (!currentPost.value || !ensureLoggedIn() || togglingFavorite.value) {
      return
    }

    togglingFavorite.value = true

    try {
      const response = await toggleCommunityFavorite('post', currentPost.value.postId, {
        targetContent: currentPost.value.content.slice(0, 120),
        targetUserId: currentPost.value.userId,
        targetUserName: currentPost.value.nickName,
        targetUserAvatar: currentPost.value.avatar
      })

      favorited.value = Boolean(response.data)
      uni.showToast({ title: favorited.value ? '已加入收藏' : '已取消收藏', icon: 'none' })
    } catch (error) {
      uni.showToast({ title: resolveErrorMessage(error, '收藏操作失败'), icon: 'none' })
    } finally {
      togglingFavorite.value = false
    }
  }

  return {
    currentPost,
    comments,
    loadingDetail,
    loadingComments,
    loadingAuthorSocial,
    detailError,
    commentError,
    commentContent,
    commentLength,
    submittingComment,
    togglingPostLike,
    togglingFavorite,
    togglingFollow,
    isLoggedIn,
    canSubmitComment,
    isOwnPost,
    canToggleFollow,
    favorited,
    authorFollowing,
    authorFollowingCount,
    authorFollowerCount,
    setPostId,
    refreshPage,
    submitComment,
    togglePostLike,
    togglePostFavorite,
    toggleAuthorFollow,
    openLogin
  }
}
