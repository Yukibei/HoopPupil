<template>
  <div v-loading="loading" class="community-comment-list">
    <!-- 一级评论 -->
    <div
      v-for="item in rootComments"
      :key="item.commentId"
      class="community-comment-card"
    >
      <div class="comment-header">
        <UserAvatar :src="item.avatar" :name="item.nickName" size="sm" />
        <div class="comment-meta">
          <span class="comment-author">{{ item.nickName || '用户' }}</span>
          <span class="comment-time">{{ formatTime(item.createTime) }}</span>
        </div>
      </div>
      <div class="comment-content">{{ item.content || '-' }}</div>
      <div class="comment-actions">
        <LikeButton :liked="!!item.liked" :count="item.likeCount || 0" @toggle="emit('like', item)" />

        <div class="action-btn-wrap" @click="toggleReply(item)">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="14" width="14" class="action-icon">
            <path fill="none" stroke="currentColor" stroke-width="1.5" d="M3 10h10a8 8 0 0 1 8 8v4M3 10l6 6M3 10l6-6"></path>
          </svg>
          <span class="action-text">回复</span>
        </div>

        <DeleteButton
          v-if="Number(item.userId) === Number(currentUserId)"
          v-hasPermi="['community:comment:remove']"
          @click="emit('remove', item)"
        />
      </div>

      <!-- 回复输入框 - 内联显示 -->
      <div v-if="replyingTo === item.commentId" class="inline-reply-form">
        <CommentInput
          v-model="replyContent"
          :placeholder="`回复 @${item.nickName}...`"
          :auto-focus="true"
          @submit="handleSubmitReply(item)"
          @cancel="cancelReply"
        />
      </div>

      <!-- 二级回复 -->
      <div v-if="getReplies(item.commentId).length" class="reply-list">
        <div
          v-for="reply in getReplies(item.commentId)"
          :key="reply.commentId"
          class="reply-card"
        >
          <div class="comment-header">
            <UserAvatar :src="reply.avatar" :name="reply.nickName" size="xs" />
            <div class="comment-meta">
              <span class="comment-author">
                {{ reply.nickName || '用户' }}
                <span v-if="getReplyTarget(reply)" class="reply-target">
                  回复 @{{ getReplyTarget(reply) }}
                </span>
              </span>
              <span class="comment-time">{{ formatTime(reply.createTime) }}</span>
            </div>
          </div>
          <div class="comment-content reply-content">{{ reply.content || '-' }}</div>
          <div class="comment-actions">
            <LikeButton :liked="!!reply.liked" :count="reply.likeCount || 0" @toggle="emit('like', reply)" />

            <div class="action-btn-wrap" @click="toggleReply(reply)">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="14" width="14" class="action-icon">
                <path fill="none" stroke="currentColor" stroke-width="1.5" d="M3 10h10a8 8 0 0 1 8 8v4M3 10l6 6M3 10l6-6"></path>
              </svg>
              <span class="action-text">回复</span>
            </div>

            <DeleteButton
              v-if="Number(reply.userId) === Number(currentUserId)"
              v-hasPermi="['community:comment:remove']"
              @click="emit('remove', reply)"
            />
          </div>

          <!-- 回复输入框 - 内联显示 -->
          <div v-if="replyingTo === reply.commentId" class="inline-reply-form">
            <CommentInput
              v-model="replyContent"
              :placeholder="`回复 @${reply.nickName}...`"
              :auto-focus="true"
              @submit="handleSubmitReply(reply)"
              @cancel="cancelReply"
            />
          </div>
        </div>
      </div>
    </div>
    <el-empty v-if="!loading && !comments.length" description="暂无评论，快来抢沙发" :image-size="60" />
  </div>
</template>

<script setup name="CommentList">
import { computed, ref } from 'vue'
import { formatTime } from '@/utils/index'
import LikeButton from './LikeButton.vue'
import DeleteButton from './DeleteButton.vue'
import UserAvatar from './UserAvatar.vue'
import CommentInput from './CommentInput.vue'

const props = defineProps({
  comments: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  currentUserId: { type: [String, Number], default: '' }
})

const emit = defineEmits(['like', 'remove', 'reply'])

// 回复相关状态
const replyingTo = ref(null) // 当前正在回复的评论ID
const replyContent = ref('') // 回复内容

function toggleReply(comment) {
  if (replyingTo.value === comment.commentId) {
    cancelReply()
  } else {
    replyingTo.value = comment.commentId
    replyContent.value = ''
  }
}

function cancelReply() {
  replyingTo.value = null
  replyContent.value = ''
}

function handleSubmitReply(parentComment) {
  const content = replyContent.value.trim()
  if (!content) return

  emit('reply', {
    parentId: parentComment.commentId,
    content: content,
    parentNickName: parentComment.nickName
  })

  // 提交后清空并关闭输入框
  replyContent.value = ''
  replyingTo.value = null
}

/** 一级评论（无 parentId） */
const rootComments = computed(() =>
  props.comments.filter((c) => !c.parentId || c.parentId === 0)
)

/** 按 parentId 索引的回复 map */
const replyMap = computed(() => {
  const map = new Map()
  // 收集所有一级评论 ID 用于判断
  const rootIds = new Set(rootComments.value.map((c) => c.commentId))
  props.comments.forEach((c) => {
    if (c.parentId && c.parentId !== 0) {
      // 找到顶层父评论（二级回复也归到一级评论下）
      const topParentId = rootIds.has(c.parentId) ? c.parentId : findRootParent(c.parentId)
      if (!map.has(topParentId)) map.set(topParentId, [])
      map.get(topParentId).push(c)
    }
  })
  return map
})

/** 向上寻找顶层父评论 */
function findRootParent(parentId) {
  const commentMap = new Map(props.comments.map((c) => [c.commentId, c]))
  let current = commentMap.get(parentId)
  while (current && current.parentId && current.parentId !== 0) {
    current = commentMap.get(current.parentId)
  }
  return current ? current.commentId : parentId
}

function getReplies(commentId) {
  return replyMap.value.get(commentId) || []
}

/** 获取回复目标用户名 */
function getReplyTarget(reply) {
  if (!reply.parentId) return ''
  const parent = props.comments.find((c) => c.commentId === reply.parentId)
  // 如果回复的是一级评论，不显示 "回复 @xxx"
  const isRoot = rootComments.value.some((c) => c.commentId === reply.parentId)
  if (isRoot) return ''
  return parent?.nickName || ''
}
</script>

<style scoped>
.community-comment-list {
  min-height: 80px;
}

.comment-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.comment-time {
  font-size: 11px;
  color: var(--bs-text-tertiary);
}

.comment-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 统一按钮样式 - 与帖子列表一致 */
.action-btn-wrap {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  color: var(--bs-text-tertiary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn-wrap:hover {
  color: var(--bs-primary);
  background: rgba(59, 130, 246, 0.1);
}

.action-icon {
  width: 14px;
  height: 14px;
}

.action-text {
  font-size: 12px;
}

/* ---- 回复列表嵌套 ---- */
.reply-list {
  margin-left: 40px;
  margin-top: 8px;
  padding-left: 12px;
  border-left: 2px solid var(--bs-border, #30363d);
}

.reply-card {
  padding: 8px 0;
}

.reply-card + .reply-card {
  border-top: 1px solid rgba(255, 255, 255, 0.04);
}

.reply-content {
  font-size: 13px;
}

.reply-target {
  font-weight: 400;
  color: var(--bs-primary, #3b82f6);
  font-size: 12px;
  margin-left: 4px;
}

/* 内联回复输入框 */
.inline-reply-form {
  margin-top: 12px;
  margin-left: 40px;
  padding: 12px;
  background: rgba(59, 130, 246, 0.05);
  border-radius: 12px;
  border: 1px solid rgba(59, 130, 246, 0.1);
}

.reply-list .inline-reply-form {
  margin-left: 0;
}
</style>
