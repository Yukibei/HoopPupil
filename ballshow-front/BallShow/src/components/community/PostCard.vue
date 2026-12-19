<template>
  <div class="community-post-card">
    <div class="post-header">
      <UserAvatar :src="avatarUrl" :name="post.nickName" size="md" />
      <div class="post-author">
        <span class="author-name">{{ post.nickName || '匿名用户' }}</span>
        <span class="post-meta">{{ formatTime(post.createTime) }}</span>
      </div>
      <FollowButton
        v-if="showFollowButton"
        :following="isFollowingAuthor"
        :loading="followLoading"
        class="post-follow-btn"
        @toggle="emit('follow', post)"
      />
    </div>

    <div class="post-content">{{ post.content || '-' }}</div>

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

    <div class="post-actions">
      <LikeButton :liked="!!post.liked" :count="post.likeCount || 0" @toggle="emit('like', post)" />

      <div class="action-btn-wrap" @click="emit('detail', post)">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" class="action-icon">
          <path fill="none" stroke="currentColor" stroke-width="1.5" d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
        <span class="action-count">{{ post.commentCount || 0 }}</span>
      </div>

      <div v-if="showChatButton" class="action-btn-wrap" @click="emit('chat', post)">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" class="action-icon">
          <path fill="none" stroke="currentColor" stroke-width="1.5" d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
        </svg>
        <span class="action-label">私信</span>
      </div>

      <DeleteButton
        v-if="showDelete"
        v-hasPermi="['community:post:remove']"
        @click="emit('delete', post)"
      />
    </div>
  </div>
</template>

<script setup name="PostCard">
import { computed } from 'vue'
import { formatTime } from '@/utils/index'
import { normalizeCommunityAttachments } from '@/utils/communityAttachment'
import { resolveCommunityAssetUrl } from '@/utils/communityPostImagePool'
import LikeButton from './LikeButton.vue'
import FollowButton from './FollowButton.vue'
import UserAvatar from './UserAvatar.vue'
import DeleteButton from './DeleteButton.vue'

const props = defineProps({
  post: {
    type: Object,
    required: true
  },
  showDelete: {
    type: Boolean,
    default: false
  },
  currentUserId: {
    type: [String, Number],
    default: ''
  },
  followingIds: {
    type: Array,
    default: () => []
  },
  followLoading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['like', 'detail', 'delete', 'follow', 'chat'])

const baseApi = (import.meta.env.VITE_APP_BASE_API || '').replace(/\/$/, '')

const avatarUrl = computed(() => {
  const avatar = props.post?.avatar
  return resolveCommunityAssetUrl(avatar, baseApi)
})

const mediaList = computed(() => normalizeCommunityAttachments(props.post))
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

const showFollowButton = computed(() => Number(props.post?.userId) !== Number(props.currentUserId))
const isFollowingAuthor = computed(() => props.followingIds.includes(Number(props.post?.userId)))
const showChatButton = computed(() => Number(props.post?.userId) !== Number(props.currentUserId))
</script>

<style scoped>
.post-follow-btn {
  margin-left: auto;
}

.post-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.post-media {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.action-btn-wrap {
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

.action-btn-wrap:hover {
  background: rgba(59, 130, 246, 0.1);
  color: var(--bs-primary, #409eff);
}

.action-icon {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
}

.action-count,
.action-label {
  font-size: 12px;
  font-weight: 400;
}

.media-thumb {
  width: 120px;
  height: 120px;
  border-radius: var(--bs-radius-button);
  overflow: hidden;
  display: block;
}

.video-thumb-wrap {
  width: 120px;
  height: 120px;
}

.video-thumb {
  background: #000;
  object-fit: cover;
}
</style>
