<template>
  <section class="hot-post-panel" :class="{ 'is-dark': settingsStore.isDark }" data-agent-key="home-hot-post-card">
    <div v-if="loading" class="hot-post-loading" aria-hidden="true">
      <div class="loading-card">
        <div class="loading-row loading-row--header"></div>
        <div class="loading-block"></div>
        <div class="loading-row"></div>
        <div class="loading-row loading-row--short"></div>
      </div>
    </div>
    <div v-else-if="hotPost" class="card-container">
      <article class="pixar-card" role="article" aria-labelledby="hot-post-username">
        <div
          class="card-header"
          role="button"
          tabindex="0"
          aria-label="查看热门帖子详情"
          @click="openPostDetail"
          @keydown.enter.prevent="openPostDetail"
          @keydown.space.prevent="openPostDetail"
        >
          <div class="card-avatar">
            <img
              v-if="avatarUrl && !avatarLoadFailed"
              :key="avatarUrl"
              :src="avatarUrl"
              :alt="`${authorName} 头像`"
              class="card-avatar-image"
              @error="avatarLoadFailed = true"
            >
            <span v-else class="card-avatar-fallback">{{ avatarFallbackText }}</span>
          </div>
          <div class="card-header-copy">
            <p class="card-username" id="hot-post-username">{{ authorName }}</p>
            <span class="card-meta">{{ timeLabel }}</span>
          </div>
        </div>
        <div
          class="card-image-area"
          role="button"
          tabindex="0"
          aria-label="进入帖子详情"
          @click="openPostDetail"
          @keydown.enter.prevent="openPostDetail"
          @keydown.space.prevent="openPostDetail"
        >
          <div class="card-image-placeholder" :class="{ 'card-image-placeholder--cover': Boolean(coverUrl) }">
            <img v-if="coverUrl" :src="coverUrl" alt="" class="card-image-cover">
            <span v-if="!coverUrl" class="card-image-fallback">HOOP PUPIL HOT</span>
          </div>
          <p class="card-caption">{{ summary }}</p>
        </div>
        <div class="card-actions">
          <button
            type="button"
            class="action-button like-button"
            :class="{ 'is-liked': Boolean(hotPost.liked) }"
            :disabled="likeSubmitting"
            :aria-pressed="Boolean(hotPost.liked)"
            aria-label="点赞帖子"
            @click.stop="handleToggleLike"
          >
            <svg class="action-button-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </button>
          <button type="button" class="action-button comment-button" aria-label="查看帖子评论" @click.stop="openComments">
            <svg class="action-button-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
          </button>
        </div>
      </article>
    </div>
    <div v-else class="hot-post-empty">
      <p class="hot-post-empty-title">暂时还没有热帖</p>
      <button type="button" class="hot-post-empty-btn" @click="goCommunity">进入社区</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { listPost } from '@/api/community/post'
import { toggleLike } from '@/api/community/like'
import useSettingsStore from '@/store/modules/settings'
import useUserStore from '@/store/modules/user'
import { normalizeCommunityAttachments } from '@/utils/communityAttachment'
import { resolveCommunityAssetUrl } from '@/utils/communityPostImagePool'
import { formatTime } from '@/utils/index'

interface NormalizedAttachment { url: string; thumbnailUrl?: string }
interface CommunityPostItem {
  postId: number | string
  nickName?: string
  avatar?: string
  content?: string
  createTime?: string
  thumbnailUrl?: string
  likeCount?: number
  commentCount?: number
  viewCount?: number
  liked?: boolean
  attachments?: Array<Record<string, unknown>>
  mediaUrls?: string
}

const router = useRouter()
const settingsStore = useSettingsStore()
const userStore = useUserStore()
const loading = ref(true)
const likeSubmitting = ref(false)
const hotPost = ref<CommunityPostItem | null>(null)
const avatarLoadFailed = ref(false)
const baseApi = String(import.meta.env.VITE_APP_BASE_API || '').replace(/\/$/, '')

const canToggleLike = computed(() => Array.isArray(userStore.permissions) && userStore.permissions.includes('community:like:toggle'))
const authorName = computed(() => hotPost.value?.nickName?.trim() || '智瞳篮途用户')
const avatarUrl = computed(() => resolveAssetUrl(hotPost.value?.avatar || ''))
const avatarFallbackText = computed(() => {
  const compactName = authorName.value.replace(/\s+/g, '')
  return compactName ? compactName.slice(0, 1).toUpperCase() : '智'
})
const attachments = computed<NormalizedAttachment[]>(() => {
  if (!hotPost.value) return []
  return normalizeCommunityAttachments(hotPost.value).map((item: NormalizedAttachment) => ({
    ...item,
    url: resolveAssetUrl(item.url),
    thumbnailUrl: resolveAssetUrl(item.thumbnailUrl || item.url),
  }))
})
const coverUrl = computed(() => {
  const first = attachments.value[0]
  return first?.thumbnailUrl || first?.url || resolveAssetUrl(hotPost.value?.thumbnailUrl || '')
})
const summary = computed(() => {
  const plainContent = String(hotPost.value?.content || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  if (!plainContent) return '进入社区，查看这条正在升温的讨论内容。'
  return plainContent.length > 84 ? `${plainContent.slice(0, 84)}...` : plainContent
})
const timeLabel = computed(() => (hotPost.value?.createTime ? formatTime(hotPost.value.createTime) : '刚刚更新'))

watch(avatarUrl, () => {
  avatarLoadFailed.value = false
})

onMounted(loadHotPost)

async function loadHotPost() {
  loading.value = true
  try {
    const res = await listPost({ pageNum: 1, pageSize: 12 }, { silentError: true })
    hotPost.value = pickHotPost(Array.isArray(res?.rows) ? res.rows : [])
  } catch {
    hotPost.value = null
  } finally {
    loading.value = false
  }
}

function pickHotPost(rows: CommunityPostItem[]) {
  if (!Array.isArray(rows) || rows.length === 0) return null
  return [...rows]
    .map((row) => ({ ...row, liked: Boolean(row?.liked) }))
    .sort((left, right) => {
      const scoreGap = computeHeatScore(right) - computeHeatScore(left)
      return scoreGap !== 0 ? scoreGap : toTimestamp(right?.createTime) - toTimestamp(left?.createTime)
    })[0] || null
}

function computeHeatScore(post: CommunityPostItem) {
  const likes = Number(post?.likeCount) || 0
  const comments = Number(post?.commentCount) || 0
  const views = Number(post?.viewCount) || 0
  return likes * 4 + comments * 5 + Math.min(views, 300) * 0.08
}

function toTimestamp(value?: string) {
  if (!value) return 0
  const timestamp = Date.parse(String(value).trim().replace(' ', 'T'))
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function resolveAssetUrl(url: string) {
  return resolveCommunityAssetUrl(url, baseApi)
}

function goCommunity() {
  router.push({ name: 'CommunityPost' }).catch(() => {})
}

function openPostDetail() {
  if (!hotPost.value?.postId) return goCommunity()
  router.push({ name: 'CommunityPostDetail', params: { postId: String(hotPost.value.postId) } }).catch(() => {})
}

function openComments() {
  if (!hotPost.value?.postId) return goCommunity()
  router.push({
    name: 'CommunityPostDetail',
    params: { postId: String(hotPost.value.postId) },
    query: { focus: 'comments' },
  }).catch(() => {})
}

async function handleToggleLike() {
  if (!hotPost.value?.postId || likeSubmitting.value) return
  if (!canToggleLike.value) return openPostDetail()

  const previousLiked = Boolean(hotPost.value.liked)
  const previousLikeCount = Number(hotPost.value.likeCount) || 0
  hotPost.value = { ...hotPost.value, liked: !previousLiked, likeCount: Math.max(0, previousLikeCount + (!previousLiked ? 1 : -1)) }
  likeSubmitting.value = true
  try {
    const res = await toggleLike('post', hotPost.value.postId, { silentError: true })
    if (typeof res?.liked === 'boolean' && hotPost.value) {
      hotPost.value.liked = res.liked
      hotPost.value.likeCount = res.liked === previousLiked ? previousLikeCount : Math.max(0, previousLikeCount + (res.liked ? 1 : -1))
    }
  } catch {
    if (hotPost.value) {
      hotPost.value.liked = previousLiked
      hotPost.value.likeCount = previousLikeCount
    }
  } finally {
    likeSubmitting.value = false
  }
}
</script>

<style scoped lang="scss" src="./homeHotPostCard.scss"></style>
