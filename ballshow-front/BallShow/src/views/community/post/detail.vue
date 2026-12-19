<template>
  <div class="community-detail-page">
    <CommunityHeader />
    <div class="detail-toolbar">
      <button class="bs-back-button" @click="goBack" title="返回">
        <span class="bs-back-button-box">
          <span class="bs-back-button-elem">
            <svg viewBox="0 0 46 40" xmlns="http://www.w3.org/2000/svg">
              <path d="M46 20.038c0-.7-.3-1.5-.8-2.1l-16-17c-1.1-1-3.2-1.4-4.4-.3-1.2 1.1-1.2 3.3 0 4.4l11.3 11.9H3c-1.7 0-3 1.3-3 3s1.3 3 3 3h33.1l-11.3 11.9c-1 1-1.2 3.3 0 4.4 1.2 1.1 3.3.8 4.4-.3l16-17c.5-.5.8-1.1.8-1.9z"></path>
            </svg>
          </span>
          <span class="bs-back-button-elem">
            <svg viewBox="0 0 46 40">
              <path d="M46 20.038c0-.7-.3-1.5-.8-2.1l-16-17c-1.1-1-3.2-1.4-4.4-.3-1.2 1.1-1.2 3.3 0 4.4l11.3 11.9H3c-1.7 0-3 1.3-3 3s1.3 3 3 3h33.1l-11.3 11.9c-1 1-1.2 3.3 0 4.4 1.2 1.1 3.3.8 4.4-.3l16-17c.5-.5.8-1.1.8-1.9z"></path>
            </svg>
          </span>
        </span>
      </button>
      <span class="detail-toolbar-title">帖子详情</span>
    </div>

    <!-- 帖子内容区 -->
    <div v-loading="loadingPost" class="community-post-card detail-post-card">
    
      <el-alert v-if="postError" type="error" :closable="false" class="mb16" :title="postError">
        <template #default>
          <el-button link type="primary" @click="getPostDetail">点击重试</el-button>
        </template>
      </el-alert>
      <el-empty v-if="!postData" description="帖子不存在或已删除" />
      <template v-else>
        <div class="post-header">
          <UserAvatar :src="postData.avatar" :name="postData.nickName" size="lg" />
          <div class="post-author">
            <span class="author-name">{{ postData.nickName || '匿名用户' }}</span>
            <span class="post-meta">{{ formatTime(postData.createTime) }}</span>
          </div>
          <div class="detail-actions">
            <FollowButton
              v-if="!isMyPost"
              :following="following"
              :loading="followLoading"
              @toggle="handleToggleFollow"
            />
            <div v-if="!isMyPost" class="action-btn-wrap" @click="openChat">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" class="action-icon">
                <path fill="none" stroke="currentColor" stroke-width="1.5" d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
              </svg>
              <span class="action-label">私信</span>
            </div>
            <LikeButton :liked="postLiked" :count="postLikeCount" @toggle="handleTogglePostLike" />
          </div>
        </div>

        <div class="post-content">{{ postData.content || '-' }}</div>

        <div v-if="mediaList.length" class="post-media">
          <template v-for="(media, idx) in mediaList" :key="media.url || idx">
            <el-image
              v-if="media.type !== 'video'"
              :src="media.url"
              fit="cover"
              class="media-thumb"
              :preview-src-list="imagePreviewList"
              :initial-index="imageIndexMap[idx]"
            >
              <template #error>
                <el-link :href="media.url" target="_blank" type="primary">查看媒体{{ idx + 1 }}</el-link>
              </template>
            </el-image>
            <div v-else class="video-thumb-wrap">
              <video
                :src="media.url"
                :poster="media.thumbnailUrl || ''"
                controls
                preload="metadata"
                class="media-thumb video-thumb"
              />
            </div>
          </template>
        </div>
      </template>
    </div>

    <!-- 发表评论 -->
    <div ref="commentFormSectionRef" class="comment-form-card bs-card mb16">
      <div class="community-section-title">发表评论</div>
      <!-- 回复提示 -->
      <div v-if="replyTarget" class="reply-hint">
        <span>正在回复 <b>@{{ replyTarget.nickName }}</b></span>
        <el-button link class="cancel-reply-btn" size="small" @click="cancelReply">取消回复</el-button>
      </div>
      <el-form ref="commentRef" :model="commentForm" :rules="commentRules" label-width="0">
        <el-form-item prop="content">
          <el-input
            v-model="commentForm.content"
            type="textarea"
            :rows="3"
            maxlength="500"
            show-word-limit
            :placeholder="replyTarget ? `回复 @${replyTarget.nickName}...` : '写下你的评论...'"
            class="bs-input comment-textarea"
          />
        </el-form-item>
        <el-button
          type="primary"
          :loading="commenting"
          class="bs-btn-primary comment-submit-btn"
          v-hasPermi="['community:comment:add']"
          @click="handleAddComment"
        >
          {{ replyTarget ? '回复' : '发表评论' }}
        </el-button>
      </el-form>
    </div>

    <!-- 评论列表 -->
    <div ref="commentListSectionRef" class="comment-list-section">
      <div class="community-section-title">
        评论列表
        <span v-if="commentTotal > 0" class="comment-count">({{ commentTotal }})</span>
      </div>
      <el-alert v-if="commentError" type="error" :closable="false" class="mb16" :title="commentError">
        <template #default>
          <el-button link type="primary" @click="getCommentList">点击重试</el-button>
        </template>
      </el-alert>
      <CommentList
        :comments="commentList"
        :loading="loadingComment"
        :current-user-id="userStore.id"
        @like="handleToggleCommentLike"
        @remove="handleRemoveComment"
        @reply="handleReply"
      />
      <pagination
        v-show="commentTotal > 0"
        :total="commentTotal"
        v-model:page="commentQuery.pageNum"
        v-model:limit="commentQuery.pageSize"
        @pagination="getCommentList"
      />
    </div>

    <!-- 私信抽屉 -->
  </div>
</template>

<script setup name="CommunityPostDetail">
import { formatTime } from '@/utils/index'
import { nextTick } from 'vue'
import useUserStore from '@/store/modules/user'
import { getPost } from '@/api/community/post'
import { listComment, addComment, removeComment } from '@/api/community/comment'
import { toggleLike } from '@/api/community/like'
import { toggleFollow, getFollowCount } from '@/api/community/follow'
import { normalizeCommunityAttachments } from '@/utils/communityAttachment'
import LikeButton from '@/components/community/LikeButton.vue'
import FollowButton from '@/components/community/FollowButton.vue'
import UserAvatar from '@/components/community/UserAvatar.vue'
import CommentList from '@/components/community/CommentList.vue'
import CommunityHeader from '@/components/community/CommunityHeader.vue'
import {
  applyCommentRealtimeEventToList,
  applyPostRealtimeEventToDetail,
  shouldReloadCommentsForRealtimeEvent,
  subscribeCommunityPostEvents
} from './postRealtimeSupport.js'

const { proxy } = getCurrentInstance()
const userStore = useUserStore()
const route = useRoute()
const router = useRouter()
const commentRef = ref(null)
const commentFormSectionRef = ref(null)
const commentListSectionRef = ref(null)
const hasFocusedComments = ref(false)

const postId = computed(() => Number(route.params.postId || route.query.postId || 0))

const loadingPost = ref(false)
const loadingComment = ref(false)
const commenting = ref(false)
const followLoading = ref(false)
const postError = ref('')
const commentError = ref('')

const postData = ref(null)
const commentList = ref([])
const commentTotal = ref(0)
const following = ref(false)
const postLiked = ref(false)
const postLikeCount = ref(0)
const commentQuery = reactive({
  pageNum: 1,
  pageSize: 10
})

const commentForm = reactive({
  content: ''
})

const commentRules = {
  content: [{ required: true, message: '评论内容不能为空', trigger: 'blur' }]
}

/* ---- 回复状态 ---- */
const replyTarget = ref(null) // 当前回复的评论对象

function handleReply(data) {
  // 支持两种事件格式：
  // 1. 旧格式: handleReply(comment) - 直接是评论对象
  // 2. 新格式: handleReply({ parentId, content, parentNickName }) - 内联回复提交
  if (data && data.parentId && data.content) {
    // 新格式：内联回复提交
    const payload = {
      postId: postId.value,
      content: data.content,
      parentId: data.parentId
    }
    addComment(payload).then(() => {
      proxy.$modal.msgSuccess('回复成功')
      getCommentList()
    })
    return
  }

  // 旧格式：只是设置回复目标（保留顶部输入框回复方式）
  // 如果需要切换到内联回复模式，可以取消下面的代码
  replyTarget.value = data
  nextTick(() => {
    const textarea = document.querySelector('.comment-form-card textarea')
    if (textarea) textarea.focus()
  })
}

function cancelReply() {
  replyTarget.value = null
}

const mediaList = computed(() => normalizeCommunityAttachments(postData.value))

const imagePreviewList = computed(() =>
  mediaList.value.filter((item) => item.type !== 'video').map((item) => item.url)
)

const imageIndexMap = computed(() => {
  let imageIndex = 0
  return mediaList.value.map((item) => {
    if (item.type === 'video') return -1
    const current = imageIndex
    imageIndex += 1
    return current
  })
})

const isMyPost = computed(() => Number(postData.value?.userId) === Number(userStore.id))

function openChat() {
  if (!postData.value?.userId) return
  router.push({ path: '/community/chat', query: { userId: postData.value.userId } })
}

function goBack() {
  router.back()
}

function getPostDetail() {
  if (!postId.value) return
  loadingPost.value = true
  postError.value = ''
  getPost(postId.value).then((res) => {
    postData.value = res.data
    postLiked.value = !!res.data?.liked
    postLikeCount.value = Number(res.data?.likeCount || 0)
    if (res.data?.userId && !isMyPost.value) {
      getAuthorFollowStatus(res.data.userId)
    }
  }).catch(() => {
    postError.value = '帖子详情加载失败，请稍后重试'
  }).finally(() => {
    loadingPost.value = false
  })
}

function getAuthorFollowStatus(authorId) {
  getFollowCount(authorId).then((res) => {
    following.value = !!res.isFollowing
  })
}

function getCommentList() {
  if (!postId.value) return
  loadingComment.value = true
  commentError.value = ''
  return listComment({
    pageNum: commentQuery.pageNum,
    pageSize: commentQuery.pageSize,
    postId: postId.value
  }).then((res) => {
    commentList.value = (res.rows || []).map((row) => ({
      ...row,
      liked: false
    }))
    commentTotal.value = Number(res.total || 0)
  }).catch(() => {
    commentError.value = '评论列表加载失败，请稍后重试'
  }).finally(() => {
    loadingComment.value = false
    focusCommentSectionIfNeeded()
  })
}

function focusCommentSectionIfNeeded() {
  if (route.query.focus !== 'comments' || hasFocusedComments.value) return
  nextTick(() => {
    const target = commentTotal.value > 0 ? commentListSectionRef.value : commentFormSectionRef.value
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    hasFocusedComments.value = true
  })
}

function handleToggleFollow() {
  if (!postData.value?.userId) return
  followLoading.value = true
  toggleFollow(postData.value.userId).then((res) => {
    following.value = !!res.followed
    proxy.$modal.msgSuccess(res.msg || '操作成功')
  }).finally(() => {
    followLoading.value = false
  })
}

function handleTogglePostLike() {
  const oldLiked = postLiked.value
  postLiked.value = !oldLiked
  postLikeCount.value += postLiked.value ? 1 : -1
  if (postLikeCount.value < 0) postLikeCount.value = 0

  toggleLike('post', postId.value).catch(() => {
    postLiked.value = oldLiked
    postLikeCount.value += postLiked.value ? 1 : -1
    if (postLikeCount.value < 0) postLikeCount.value = 0
  })
}

function handleToggleCommentLike(row) {
  const oldLiked = !!row.liked
  row.liked = !oldLiked
  row.likeCount = Number(row.likeCount || 0) + (row.liked ? 1 : -1)
  if (row.likeCount < 0) row.likeCount = 0
  toggleLike('comment', row.commentId).catch(() => {
    row.liked = oldLiked
    row.likeCount = Number(row.likeCount || 0) + (row.liked ? 1 : -1)
    if (row.likeCount < 0) row.likeCount = 0
  })
}

function handleAddComment() {
  commentRef.value?.validate((valid) => {
    if (!valid) return
    commenting.value = true
    const payload = {
      postId: postId.value,
      content: commentForm.content
    }
    if (replyTarget.value) {
      payload.parentId = replyTarget.value.commentId
    }
    addComment(payload).then(() => {
      commentForm.content = ''
      commentRef.value?.resetFields()
      replyTarget.value = null
      proxy.$modal.msgSuccess(payload.parentId ? '回复成功' : '评论成功')
      commentQuery.pageNum = 1
      getCommentList()
    }).finally(() => {
      commenting.value = false
    })
  })
}

function handleRemoveComment(row) {
  proxy.$modal.confirm(`确认删除这条评论吗？`).then(() => {
    return removeComment(row.commentId)
  }).then(() => {
    proxy.$modal.msgSuccess('删除成功')
    if (commentList.value.length === 1 && commentQuery.pageNum > 1) {
      commentQuery.pageNum -= 1
    }
    getCommentList()
  }).catch(() => {})
}

let stopPostRealtimeSubscription = null

function handlePostRealtimeEvent(event) {
  postData.value = applyPostRealtimeEventToDetail(postData.value, event)
  if (postData.value) {
    postLikeCount.value = Number(postData.value.likeCount ?? 0)
    if (event?.type === 'post_comment_changed') {
      commentTotal.value = Number(postData.value.commentCount ?? 0)
    }
  }
  commentList.value = applyCommentRealtimeEventToList(commentList.value, event)
  if (shouldReloadCommentsForRealtimeEvent(event, postId.value)) {
    commentTotal.value = Number(event.commentCount ?? commentTotal.value ?? 0)
    getCommentList()
  }
}

onMounted(() => {
  if (!postId.value) {
    proxy.$modal.msgError('帖子不存在，请从列表选择')
    router.replace('/community/post')
    return
  }
  getPostDetail()
  getCommentList()
  // 每30秒轮询新评论（简易实时体验）
  stopPostRealtimeSubscription = subscribeCommunityPostEvents(handlePostRealtimeEvent)
})

onUnmounted(() => {
  stopPostRealtimeSubscription?.()
  stopPostRealtimeSubscription = null
})
</script>

<style scoped>
.community-detail-page {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px 24px;
}

.detail-toolbar {
  margin-bottom: 20px;
}

.detail-header-row {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  align-items: flex-start;
}

.detail-post-card {
  flex: 1;
  padding: var(--bs-spacing-lg);
  margin-bottom: 20px;
}

.detail-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.detail-actions .action-btn-wrap {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
  color: var(--bs-text-secondary, #999);
  background: transparent;
  border: none;
}

.detail-actions .action-btn-wrap:hover {
  background: rgba(59, 130, 246, 0.1);
  color: var(--bs-primary, #409eff);
}

.detail-actions .action-btn-wrap .action-icon {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
}

.detail-actions .action-btn-wrap .action-label {
  font-size: 12px;
  font-weight: 400;
}

.media-thumb {
  width: 200px;
  height: 200px;
  border-radius: var(--bs-radius-button);
  overflow: hidden;
}

.video-thumb-wrap {
  width: 200px;
  height: 200px;
}

.video-thumb {
  display: block;
  background: #000;
  object-fit: cover;
}

.comment-form-card {
  max-width: 1200px;
  margin: 0 auto 20px;
  padding: var(--bs-spacing-lg);
  border-radius: 12px;
}

.comment-form-card .communitySection-title {
  margin-bottom: 16px;
}

.comment-form-card .el-textarea {
  --el-input-bg-color: var(--bs-bg-dark);
  --el-input-border-color: var(--bs-border);
  --el-input-hover-border-color: var(--bs-primary);
  --el-input-focus-border-color: var(--bs-primary);
  border-radius: 24px;
}

.comment-form-card .el-textarea .el-textarea__inner {
  min-height: 108px;
  padding: 16px 18px;
  border-radius: 24px;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--bs-bg-dark-hover, #f8fafc) 86%, #ffffff 14%),
      var(--bs-bg-dark, #ffffff)
    );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 12px 24px rgba(15, 23, 42, 0.08);
  transition: box-shadow var(--bs-transition-base), transform var(--bs-transition-base);
}

.comment-form-card .el-textarea .el-textarea__inner:focus {
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--bs-primary, #2563eb) 16%, transparent),
    0 16px 28px rgba(37, 99, 235, 0.12);
}

.comment-form-card .el-form-item {
  margin-bottom: 12px;
}

.comment-form-card .bs-btn-primary {
  margin-top: 8px;
}

.comment-form-card .comment-submit-btn {
  min-width: 148px;
  height: 46px;
  padding: 0 24px;
  border-radius: 999px !important;
  background:
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--bs-primary, #2563eb) 88%, #ffffff 12%),
      color-mix(in srgb, var(--bs-primary-light, #60a5fa) 82%, #ffffff 18%)
    ) !important;
  box-shadow:
    0 16px 28px color-mix(in srgb, var(--bs-primary, #2563eb) 24%, transparent),
    inset 0 1px 0 rgba(255, 255, 255, 0.26);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.comment-form-card .comment-submit-btn:hover {
  transform: translateY(-2px);
  box-shadow:
    0 18px 34px color-mix(in srgb, var(--bs-primary, #2563eb) 32%, transparent),
    inset 0 1px 0 rgba(255, 255, 255, 0.32);
}

.comment-list-section {
  max-width: 1200px;
  margin: 24px auto 0;
}

.comment-count {
  font-weight: 400;
  color: var(--bs-text-tertiary, #6e7681);
  font-size: var(--bs-font-sm);
}

.reply-hint {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  margin-bottom: 12px;
  border-radius: 8px;
  background: rgba(59, 130, 246, 0.08);
  color: var(--bs-text-secondary);
  font-size: 13px;
}

.reply-hint b {
  color: var(--bs-primary, #3b82f6);
}

.cancel-reply-btn {
  color: var(--bs-text-tertiary) !important;
  font-size: 13px;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s;
}

.cancel-reply-btn:hover {
  color: var(--bs-primary) !important;
  background: rgba(59, 130, 246, 0.1);
}

/* 兼容黑夜模式 */
:global(.dark) .cancel-reply-btn:hover {
  background: rgba(255, 77, 77, 0.15);
}
</style>
