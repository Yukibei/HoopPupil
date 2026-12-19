<template>
  <div class="community-detail-page">
    <CommunityHeader />
    <!-- 工具栏 + 第一张卡片 -->
    <div class="detail-header-row">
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
      </div>

      <!-- 个人资料卡 -->
      <div class="follow-profile-card bs-card" style="flex:1">
      <div class="profile-banner">
        <div class="profile-avatar-wrap">
          <UserAvatar :src="userStore.avatar" :name="userStore.nickName" size="xl" />
        </div>
        <div class="profile-info">
          <h2 class="profile-name">{{ userStore.nickName || '用户' }}</h2>
          <p class="profile-bio">{{ userStore.phonenumber || '暂无简介' }}</p>
          <div class="profile-tags">
            <el-tag size="small" effect="plain">UID: {{ userStore.id }}</el-tag>
          </div>
        </div>
      </div>
      <div class="profile-stats">
        <div class="stat-box" @click="activeTab = 'posts'">
          <span class="stat-num">{{ postTotal }}</span>
          <span class="stat-text">帖子</span>
        </div>
        <div class="stat-divider-v" />
        <div class="stat-box" @click="activeTab = 'following'">
          <span class="stat-num">{{ myFollowingCount }}</span>
          <span class="stat-text">关注</span>
        </div>
        <div class="stat-divider-v" />
        <div class="stat-box" @click="activeTab = 'followers'">
          <span class="stat-num">{{ myFollowerCount }}</span>
          <span class="stat-text">粉丝</span>
        </div>
      </div>
      </div>
    </div>

    <div class="follow-content-card bs-card">
      <el-tabs v-model="activeTab" class="follow-tabs">
        <el-tab-pane label="帖子" name="posts">
          <el-empty v-if="!loadingPosts && !postList.length" description="暂无帖子" :image-size="80" />
          <div v-else v-loading="loadingPosts" class="user-post-list">
            <div v-for="item in postList" :key="item.postId" class="user-post-item" @click="goToPostDetail(item)">
              <div class="post-time">{{ item.createTime }}</div>
              <div class="post-content">{{ item.content || '-' }}</div>
              <div class="post-media" v-if="item.mediaList?.length">
                <template v-for="(media, idx) in item.mediaList" :key="media.url || idx">
                  <el-image v-if="media.type !== 'video'" :src="media.url" fit="cover" class="post-media-img" />
                  <video
                    v-else
                    :src="media.url"
                    :poster="media.thumbnailUrl || ''"
                    controls
                    preload="metadata"
                    class="post-media-img post-media-video"
                  />
                </template>
              </div>
              <div class="post-stats">
                <span class="stat-item"><svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M17.5,1.917a6.4,6.4,0,0,0-5.5,3.3,6.4,6.4,0,0,0-5.5-3.3A6.8,6.8,0,0,0,0,8.967c0,4.547,4.786,9.513,8.8,12.88a4.974,4.974,0,0,0,6.4,0C19.214,18.48,24,13.514,24,8.967A6.8,6.8,0,0,0,17.5,1.917Z"/></svg>{{ item.likeCount || 0 }}</span>
                <span class="stat-item"><svg viewBox="0 0 24 24" width="14" height="14"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>{{ item.commentCount || 0 }}</span>
              </div>
            </div>
          </div>
          <pagination v-show="postTotal > 0" :total="postTotal" v-model:page="postPage.pageNum" v-model:limit="postPage.pageSize" @pagination="loadUserPosts" />
        </el-tab-pane>

        <el-tab-pane label="我关注的人" name="following">
          <div class="follow-toolbar">
            <el-input
              v-model="followingKeyword"
              clearable
              placeholder="搜索昵称"
              class="follow-search"
              :prefix-icon="Search"
            />
            <span class="follow-count">共 {{ filteredFollowingList.length }} 人</span>
          </div>
          <el-alert v-if="followingError" type="error" :closable="false" class="mb12" :title="followingError">
            <template #default>
              <el-button link type="primary" @click="loadFollowing">点击重试</el-button>
            </template>
          </el-alert>
          <el-empty v-if="!loadingFollowing && !filteredFollowingList.length" description="你还没有关注任何人" :image-size="80" />
          <div v-else v-loading="loadingFollowing" class="follow-user-list">
            <div
              v-for="item in pagedFollowingList"
              :key="item.followeeId"
              class="follow-user-card"
              @click="goToUserProfile(item.followeeId)"
            >
              <UserAvatar :src="item.followeeAvatar" :name="item.followeeNickName" size="lg" />
              <div class="follow-user-info">
                <div class="follow-user-header">
                  <span class="follow-user-name">{{ item.followeeNickName || '用户' }}</span>
                  <el-tag v-if="item.followeeId === userStore.id" size="small" type="info">我</el-tag>
                </div>
                <div class="follow-user-meta">
                  <span class="meta-item"><el-icon><User /></el-icon> UID: {{ item.followeeId }}</span>
                  <span class="meta-item"><el-icon><Clock /></el-icon> {{ item.createTime }}</span>
                </div>
              </div>
              <div class="follow-user-actions">
                <div class="action-btn-wrap" @click.stop="openChat(item.followeeId)">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="16" width="16" class="action-icon">
                    <path fill="none" stroke="currentColor" stroke-width="1.5" d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                  </svg>
                  <span class="action-label">私信</span>
                </div>
                <FollowButton
                  :following="true"
                  :loading="actionLoadingId === 'f-' + item.followeeId"
                  @toggle="handleToggleFollow(item.followeeId, 'f-' + item.followeeId)"
                />
              </div>
            </div>
          </div>
          <pagination
            v-show="filteredFollowingList.length > 0"
            :total="filteredFollowingList.length"
            v-model:page="followingPage.pageNum"
            v-model:limit="followingPage.pageSize"
            @pagination="noop"
          />
        </el-tab-pane>

        <el-tab-pane label="关注我的人" name="followers">
          <div class="follow-toolbar">
            <el-input
              v-model="followerKeyword"
              clearable
              placeholder="搜索昵称"
              class="follow-search"
              :prefix-icon="Search"
            />
            <span class="follow-count">共 {{ filteredFollowerList.length }} 人</span>
          </div>
          <el-alert v-if="followerError" type="error" :closable="false" class="mb12" :title="followerError">
            <template #default>
              <el-button link type="primary" @click="loadFollowers">点击重试</el-button>
            </template>
          </el-alert>
          <el-empty v-if="!loadingFollower && !filteredFollowerList.length" description="暂无粉丝" :image-size="80" />
          <div v-else v-loading="loadingFollower" class="follow-user-list">
            <div
              v-for="item in pagedFollowerList"
              :key="item.followerId"
              class="follow-user-card"
              @click="goToUserProfile(item.followerId)"
            >
              <UserAvatar :src="item.followerAvatar" :name="item.followerNickName" size="lg" />
              <div class="follow-user-info">
                <div class="follow-user-header">
                  <span class="follow-user-name">{{ item.followerNickName || '用户' }}</span>
                  <el-tag v-if="item.followerId === userStore.id" size="small" type="info">我</el-tag>
                  <el-tag v-if="followStateMap[item.followerId]" size="small" type="success">互关</el-tag>
                </div>
                <div class="follow-user-meta">
                  <span class="meta-item"><el-icon><User /></el-icon> UID: {{ item.followerId }}</span>
                  <span class="meta-item"><el-icon><Clock /></el-icon> {{ item.createTime }}</span>
                </div>
              </div>
              <div class="follow-user-actions">
                <div class="action-btn-wrap" @click.stop="openChat(item.followerId)">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="16" width="16" class="action-icon">
                    <path fill="none" stroke="currentColor" stroke-width="1.5" d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                  </svg>
                  <span class="action-label">私信</span>
                </div>
                <FollowButton
                  :following="!!followStateMap[item.followerId]"
                  :loading="actionLoadingId === 'r-' + item.followerId"
                  @toggle="handleToggleFollow(item.followerId, 'r-' + item.followerId)"
                />
              </div>
            </div>
          </div>
          <pagination
            v-show="filteredFollowerList.length > 0"
            :total="filteredFollowerList.length"
            v-model:page="followerPage.pageNum"
            v-model:limit="followerPage.pageSize"
            @pagination="noop"
          />
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script setup name="CommunityFollow">
import { getCurrentInstance, ref, reactive, computed, onMounted } from 'vue'
import { Search, ArrowLeft, User, Clock, Document } from '@element-plus/icons-vue'
import { useRouter, useRoute } from 'vue-router'
import useUserStore from '@/store/modules/user'
import { listFollowing, listFollowers, toggleFollow, getFollowCount } from '@/api/community/follow'
import { listPost, removePost } from '@/api/community/post'
import { toggleLike } from '@/api/community/like'
import { normalizeCommunityAttachments } from '@/utils/communityAttachment'
import CommunityHeader from '@/components/community/CommunityHeader.vue'
import FollowButton from '@/components/community/FollowButton.vue'
import UserAvatar from '@/components/community/UserAvatar.vue'
import LikeButton from '@/components/community/LikeButton.vue'

const { proxy } = getCurrentInstance()
const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

// 判断是查看自己的主页还是别人的
const isMyProfile = computed(() => !route.query.userId || Number(route.query.userId) === Number(userStore.id))
const profileUserId = computed(() => Number(route.query.userId) || userStore.id)

function goBack() {
  router.replace('/community/post')
}

function goToUserProfile(userId) {
  router.push({ path: '/community/follow', query: { userId } })
}

function openChat(userId) {
  router.push({ path: '/community/chat', query: { userId } })
}

const activeTab = ref('posts')
const loadingFollowing = ref(false)
const loadingFollower = ref(false)
const loadingPosts = ref(false)
const actionLoadingId = ref('')
const followingError = ref('')
const followerError = ref('')
const followingKeyword = ref('')
const followerKeyword = ref('')

const followingList = ref([])
const followerList = ref([])
const postList = ref([])
const postTotal = ref(0)
const followStateMap = ref({})
const myFollowingCount = ref(0)
const myFollowerCount = ref(0)
const postPage = reactive({ pageNum: 1, pageSize: 10 })
const followingPage = reactive({ pageNum: 1, pageSize: 8 })
const followerPage = reactive({ pageNum: 1, pageSize: 8 })

// 加载用户的帖子
function loadUserPosts() {
  loadingPosts.value = true
  listPost({
    userId: profileUserId.value,
    pageNum: postPage.pageNum,
    pageSize: postPage.pageSize
  }).then((res) => {
    postList.value = (res.rows || []).map((row) => ({
      ...row,
      liked: !!row.liked,
      mediaList: normalizeCommunityAttachments(row)
    }))
    postTotal.value = res.total || 0
  }).catch(() => {}).finally(() => {
    loadingPosts.value = false
  })
}

function handleTogglePostLike(row) {
  const oldLiked = !!row.liked
  row.liked = !oldLiked
  row.likeCount = Number(row.likeCount || 0) + (row.liked ? 1 : -1)
  if (row.likeCount < 0) row.likeCount = 0
  toggleLike('post', row.postId).catch(() => {
    row.liked = oldLiked
    row.likeCount = Number(row.likeCount || 0) + (row.liked ? 1 : -1)
    if (row.likeCount < 0) row.likeCount = 0
  })
}

function goToPostDetail(row) {
  router.push({ path: `/community/post/detail/${row.postId}` })
}

const filteredFollowingList = computed(() => {
  const kw = followingKeyword.value.trim().toLowerCase()
  if (!kw) return followingList.value
  return followingList.value.filter((item) =>
    String(item.followeeNickName || '').toLowerCase().includes(kw)
    || String(item.followeeId || '').includes(kw)
  )
})

const pagedFollowingList = computed(() => {
  const start = (followingPage.pageNum - 1) * followingPage.pageSize
  return filteredFollowingList.value.slice(start, start + followingPage.pageSize)
})

const filteredFollowerList = computed(() => {
  const kw = followerKeyword.value.trim().toLowerCase()
  if (!kw) return followerList.value
  return followerList.value.filter((item) =>
    String(item.followerNickName || '').toLowerCase().includes(kw)
    || String(item.followerId || '').includes(kw)
  )
})

const pagedFollowerList = computed(() => {
  const start = (followerPage.pageNum - 1) * followerPage.pageSize
  return filteredFollowerList.value.slice(start, start + followerPage.pageSize)
})

function loadMyCount() {
  if (!userStore.id) return
  getFollowCount(userStore.id).then((res) => {
    myFollowingCount.value = Number(res.followingCount || 0)
    myFollowerCount.value = Number(res.followerCount || 0)
  })
}

function loadFollowing() {
  loadingFollowing.value = true
  followingError.value = ''
  listFollowing().then((res) => {
    followingList.value = res.data || []
    followingPage.pageNum = 1
  }).catch(() => {
    followingError.value = '关注列表加载失败，请稍后重试'
  }).finally(() => {
    loadingFollowing.value = false
  })
}

function loadFollowers() {
  loadingFollower.value = true
  followerError.value = ''
  listFollowers().then((res) => {
    followerList.value = res.data || []
    followerPage.pageNum = 1
    const tasks = followerList.value.map((item) => {
      if (!item.followerId) return Promise.resolve()
      return getFollowCount(item.followerId).then((countRes) => {
        followStateMap.value[item.followerId] = !!countRes.isFollowing
      }).catch(() => {
        followStateMap.value[item.followerId] = false
      })
    })
    return Promise.all(tasks)
  }).catch(() => {
    followerError.value = '粉丝列表加载失败，请稍后重试'
  }).finally(() => {
    loadingFollower.value = false
  })
}

function noop() {}

function refreshAll() {
  loadMyCount()
  loadFollowing()
  loadFollowers()
  loadUserPosts()
}

function handleToggleFollow(targetUserId, loadingId) {
  if (!targetUserId) return
  actionLoadingId.value = loadingId
  toggleFollow(targetUserId).then((res) => {
    proxy.$modal.msgSuccess(res.msg || '操作成功')
    refreshAll()
  }).finally(() => {
    actionLoadingId.value = ''
  })
}

onMounted(() => {
  refreshAll()
})
</script>

<style scoped>
.follow-profile-card {
  max-width: 1200px;
  margin: 0 auto 20px;
  padding: 24px;
}

.profile-banner {
  display: flex;
  align-items: center;
  gap: 24px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--bs-border);
}

.profile-avatar-wrap {
  flex-shrink: 0;
}

.profile-avatar-wrap :deep(.community-avatar) {
  width: 96px;
  height: 96px;
  font-size: 36px;
  border: 4px solid var(--bs-bg-dark);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.profile-info {
  flex: 1;
}

.profile-name {
  font-size: 22px;
  font-weight: 700;
  color: var(--bs-text-primary);
  margin: 0 0 8px;
}

.profile-bio {
  font-size: 14px;
  color: var(--bs-text-secondary);
  margin: 0 0 12px;
}

.profile-tags {
  display: flex;
  gap: 8px;
}

.profile-stats {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 32px;
  padding-top: 16px;
}

.stat-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  padding: 8px 16px;
  border-radius: 8px;
  transition: background 0.2s;
}

.stat-box:hover {
  background: var(--bs-bg-hover);
}

.stat-num {
  font-size: 20px;
  font-weight: 700;
  color: var(--bs-text-primary);
}

.stat-text {
  font-size: 13px;
  color: var(--bs-text-tertiary);
}

.stat-divider-v {
  width: 1px;
  height: 40px;
  background: var(--bs-border);
}

.follow-content-card {
  max-width: 1200px;
  margin: 0 auto;
  padding: 12px 24px 24px;
}

.follow-tabs :deep(.el-tabs__header) {
  margin-bottom: 16px;
}

.follow-tabs :deep(.el-tabs__item) {
  font-weight: 600;
  font-size: 15px;
}

.follow-tabs :deep(.el-tabs__active-bar) {
  background: var(--bs-primary);
}

.follow-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.follow-search {
  width: 100%;
  max-width: 280px;
}

.follow-search :deep(.el-input__wrapper) {
  border-radius: 20px;
}

.follow-count {
  font-size: 13px;
  color: var(--bs-text-tertiary);
  white-space: nowrap;
}

.follow-user-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.follow-user-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  background: var(--bs-bg-secondary);
  border-radius: 12px;
  transition: all 0.2s;
  cursor: pointer;
  border: 1px solid transparent;
}

.follow-user-card:hover {
  background: var(--bs-bg-hover);
  border-color: var(--bs-border);
}

.follow-user-info {
  flex: 1;
  min-width: 0;
}

.follow-user-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.follow-user-name {
  font-weight: 600;
  font-size: 15px;
  color: var(--bs-text-primary);
}

.follow-user-meta {
  display: flex;
  align-items: center;
  gap: 16px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--bs-text-tertiary);
}

.meta-item .el-icon {
  font-size: 14px;
}

.follow-user-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.mb12 {
  margin-bottom: 12px;
}

.follow-user-actions .action-btn-wrap {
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

.follow-user-actions .action-btn-wrap:hover {
  background: rgba(59, 130, 246, 0.1);
  color: var(--bs-primary);
}

.follow-user-actions .action-btn-wrap .action-icon {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
}

.follow-user-actions .action-btn-wrap .action-label {
  font-size: 12px;
  font-weight: 400;
}

/* 用户帖子列表样式 */
.user-post-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.user-post-item {
  padding: 16px;
  background: var(--bs-bg-secondary);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid transparent;
}

.user-post-item:hover {
  background: var(--bs-bg-hover);
  border-color: var(--bs-border);
}

.user-post-item .post-time {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  margin-bottom: 8px;
}

.user-post-item .post-content {
  font-size: 14px;
  color: var(--bs-text-primary);
  line-height: 1.6;
  margin-bottom: 12px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.user-post-item .post-media {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.user-post-item .post-media-img {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  object-fit: cover;
}

.user-post-item .post-media-video {
  display: block;
  background: #000;
}

.user-post-item .post-stats {
  display: flex;
  gap: 16px;
}

.user-post-item .stat-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--bs-text-tertiary);
}

.user-post-item .stat-item svg {
  opacity: 0.7;
}
</style>
