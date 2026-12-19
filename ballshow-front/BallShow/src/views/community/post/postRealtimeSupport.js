import { watch } from 'vue'
import { getToken } from '../../../utils/auth.js'
import { connect as wsConnect, subscribe as wsSubscribe, connected as wsConnected } from '../../../utils/websocket.js'

const COMMUNITY_POST_TOPIC = '/topic/community/post'
const POST_COUNTER_EVENT_TYPES = new Set(['post_like_changed', 'post_comment_changed'])

function normalizeId(value) {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const numeric = Number(value)
  return Number.isNaN(numeric) ? String(value) : numeric
}

function normalizeCount(value, fallback) {
  const numeric = Number(value)
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : fallback
}

function mergePostCounters(post, event) {
  return {
    ...post,
    likeCount: normalizeCount(event?.likeCount, Number(post?.likeCount || 0)),
    commentCount: normalizeCount(event?.commentCount, Number(post?.commentCount || 0))
  }
}

export function applyPostRealtimeEventToList(posts, event) {
  if (!Array.isArray(posts) || !POST_COUNTER_EVENT_TYPES.has(event?.type)) {
    return Array.isArray(posts) ? posts : []
  }

  const eventPostId = normalizeId(event.postId)
  return posts.map((post) => {
    if (normalizeId(post?.postId) !== eventPostId) {
      return post
    }
    return mergePostCounters(post, event)
  })
}

export function applyPostRealtimeEventToDetail(post, event) {
  if (!post || !POST_COUNTER_EVENT_TYPES.has(event?.type)) {
    return post
  }
  if (normalizeId(post.postId) !== normalizeId(event.postId)) {
    return post
  }
  return mergePostCounters(post, event)
}

export function applyCommentRealtimeEventToList(comments, event) {
  if (!Array.isArray(comments) || event?.type !== 'comment_like_changed') {
    return Array.isArray(comments) ? comments : []
  }

  const eventCommentId = normalizeId(event.commentId)
  return comments.map((comment) => {
    if (normalizeId(comment?.commentId) !== eventCommentId) {
      return comment
    }
    return {
      ...comment,
      likeCount: normalizeCount(event.likeCount, Number(comment?.likeCount || 0))
    }
  })
}

export function shouldReloadCommentsForRealtimeEvent(event, currentPostId) {
  if (event?.type !== 'post_comment_changed') {
    return false
  }
  return normalizeId(event.postId) === normalizeId(currentPostId)
}

export function subscribeCommunityPostEvents(handler) {
  if (typeof handler !== 'function') {
    return () => {}
  }

  let subscription = null
  let retryTimer = null

  const clearRetryTimer = () => {
    if (!retryTimer) return
    clearTimeout(retryTimer)
    retryTimer = null
  }

  const clearSubscription = () => {
    if (!subscription) return
    subscription.unsubscribe()
    subscription = null
  }

  const ensureSubscription = () => {
    clearRetryTimer()
    const token = getToken()
    if (!token) {
      return
    }
    if (!wsConnected.value) {
      wsConnect(token)
      retryTimer = setTimeout(ensureSubscription, 800)
      return
    }
    if (subscription) {
      return
    }
    subscription = wsSubscribe(COMMUNITY_POST_TOPIC, handler)
    if (!subscription) {
      retryTimer = setTimeout(ensureSubscription, 800)
    }
  }

  ensureSubscription()
  const stopWatch = watch(wsConnected, (ready) => {
    if (ready) {
      ensureSubscription()
      return
    }
    clearRetryTimer()
    clearSubscription()
  })

  return () => {
    clearRetryTimer()
    clearSubscription()
    stopWatch?.()
  }
}
