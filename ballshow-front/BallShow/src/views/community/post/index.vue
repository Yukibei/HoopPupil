<template>
  <div class="community-three-col-page" ref="pageRootRef" data-agent-key="community-post-root">
    <!-- 社区 Header -->
    <CommunityHeader @search="handleHeaderSearch" @open-history="openHistorySelector" />

    <!-- 历史比赛选择器 -->
    <GameHistorySelector ref="historySelectorRef" />

    <!-- 三栏主体 -->
    <div class="three-col-layout">
      <!-- 左栏：深度专栏 -->
      <aside class="col-left" data-agent-key="article-column">
        <div class="sidebar-card sidebar-article-column">
          <div class="sidebar-card-title">
            <el-icon><Notebook /></el-icon>
            深度专栏
          </div>
          <div class="article-column-scroll">
            <ArticleCard
              v-for="item in articleList"
              :key="item.articleId"
              :article="item"
              @click="goArticleDetail(item)"
            />
            <el-empty v-if="!articleList.length && !articleLoading" description="暂无专栏" :image-size="48" />
            <el-skeleton v-if="articleLoading" :rows="5" animated />
          </div>
        </div>
      </aside>

      <!-- 中栏：实时动态 -->
      <main class="col-center">
        <div class="feed-card" data-agent-key="feed-card">
          <div class="feed-header">
            <span v-if="!queryParams.relatedGameId" class="live-dot"></span>
            <span class="feed-title">{{ feedTitle }}</span>
            <div class="feed-filters" data-agent-key="filter-panel">
              <el-select v-model="queryParams.postCategory" clearable placeholder="分类" size="small" style="width: 100px">
                <el-option label="实时动态" value="realtime" />
                <el-option label="深度专栏" value="deep" />
              </el-select>
              <el-select v-model="queryParams.postType" clearable placeholder="类型" size="small" style="width: 100px">
                <el-option label="文本" value="text" />
                <el-option label="图文" value="image" />
                <el-option label="视频" value="video" />
                <el-option label="ReID分享" value="reid_share" />
              </el-select>
              <!-- 苹果风格开关：仅看关注 -->
              <div class="apple-switch-wrapper" title="仅看关注">
                <input
                  class="apple-switch-input"
                  type="checkbox"
                  id="only-following-switch"
                  v-model="onlyFollowing"
                  :disabled="!!followingError"
                >
                <label class="apple-switch-label" for="only-following-switch"></label>
                <span class="apple-switch-text" :class="{ active: onlyFollowing }">关注</span>
              </div>
            </div>
          </div>

          <el-alert v-if="listError" class="mb12" type="error" :closable="false" :title="listError">
            <template #default>
              <el-button link type="primary" @click="getList">点击重试</el-button>
            </template>
          </el-alert>

          <el-skeleton v-if="loading" :rows="6" animated />
          <el-empty v-else-if="!displayedPostList.length" :description="emptyText" />

          <div v-else class="post-list" data-agent-key="post-list">
            <PostCard
              v-for="item in displayedPostList"
              :key="item.postId"
              :post="item"
              :show-delete="isMyPost(item)"
              :current-user-id="userStore.id"
              :following-ids="followingIds"
              :follow-loading="togglingFollowUserId === Number(item.userId)"
              @like="handleToggleLike"
              @detail="goDetail"
              @delete="handleRemove"
              @follow="handleToggleFollowAuthor"
              @chat="handleChat"
            />
          </div>

          <pagination
            v-show="total > 0"
            :total="total"
            v-model:page="queryParams.pageNum"
            v-model:limit="queryParams.pageSize"
            @pagination="getList"
            class="feed-pagination"
          />

        </div>
      </main>

      <!-- 右栏：计分板 + 热搜 -->
      <aside class="col-right" data-agent-key="sidebar-right">
        <LiveScoreboard data-agent-key="live-scoreboard" />
        <TrendingList :class="{ 'trending-list--extended': isPageScrolled }" data-agent-key="trending-list" />
      </aside>
    </div>

  </div>
</template>

<script setup name="CommunityPost">
import { Notebook } from '@element-plus/icons-vue'
import { getCurrentInstance, ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import useUserStore from '@/store/modules/user'
import { listPost, removePost } from '@/api/community/post'
import { toggleLike } from '@/api/community/like'
import { listFollowing, toggleFollow } from '@/api/community/follow'
import { listArticle } from '@/api/community/article'
import PostCard from '@/components/community/PostCard.vue'
import CommunityHeader from '@/components/community/CommunityHeader.vue'
import ArticleCard from '@/components/community/ArticleCard.vue'
import LiveScoreboard from '@/components/community/LiveScoreboard.vue'
import TrendingList from '@/components/community/TrendingList.vue'
import GameHistorySelector from '@/components/community/GameHistorySelector.vue'
import { applyPostRealtimeEventToList, subscribeCommunityPostEvents } from './postRealtimeSupport.js'
import { createCommunityPostPageContext } from '@/components/ai-agent/page-contexts/communityPostPageContext'
import { registerAgentPageContext, unregisterAgentPageContext } from '@/components/ai-agent/support/agentPageContextRegistry'

const { proxy } = getCurrentInstance()
const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const historySelectorRef = ref(null)
const pageRootRef = ref(null)

const loading = ref(false)
const postList = ref([])
const total = ref(0)
const listError = ref('')
const followingError = ref('')
const onlyFollowing = ref(false)
const followingIds = ref([])
const togglingFollowUserId = ref(0)
const keyword = ref('')
const isPageScrolled = ref(false)

// 专栏相关
const articleList = ref([])
const articleLoading = ref(false)

const queryParams = reactive({
  pageNum: 1,
  pageSize: 10,
  userId: undefined,
  postType: undefined,
  postCategory: undefined,
  relatedGameId: undefined
})

function isMyPost(row) {
  return Number(row.userId) === Number(userStore.id)
}

const displayedPostList = computed(() => {
  let list = postList.value
  if (onlyFollowing.value) {
    list = list.filter((item) => followingIds.value.includes(Number(item.userId)))
  }
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return list
  return list.filter((item) =>
    String(item.content || '').toLowerCase().includes(kw) ||
    String(item.nickName || '').toLowerCase().includes(kw) ||
    String(item.postId || '').includes(kw)
  )
})

const emptyText = computed(() => {
  if (keyword.value.trim()) return '没有符合关键词的动态'
  if (onlyFollowing.value) return '你关注的人暂未发布动态'
  return '暂无动态数据'
})

const feedTitle = computed(() => {
  if (queryParams.relatedGameId) return '比赛讨论'
  if (queryParams.postCategory === 'deep') return '深度专栏'
  return '实时动态'
})

function initFiltersFromUrl() {
  const q = route.query
  const parseNum = (v, fb) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.floor(n) : fb }
  queryParams.pageNum = parseNum(q.pageNum, 1)
  queryParams.pageSize = parseNum(q.pageSize, 10)
  const uid = parseNum(q.userId, 0)
  queryParams.userId = uid > 0 ? uid : undefined
  queryParams.postType = q.postType ? String(q.postType) : undefined
  queryParams.postCategory = q.postCategory ? String(q.postCategory) : undefined
  queryParams.relatedGameId = q.relatedGameId ? String(q.relatedGameId) : undefined
  keyword.value = q.keyword ? String(q.keyword) : ''
  onlyFollowing.value = q.onlyFollowing === '1'
}

function syncFiltersToUrl() {
  const query = { ...route.query, pageNum: String(queryParams.pageNum || 1), pageSize: String(queryParams.pageSize || 10) }
  if (queryParams.userId) query.userId = String(queryParams.userId); else delete query.userId
  if (queryParams.postType) query.postType = queryParams.postType; else delete query.postType
  if (keyword.value.trim()) query.keyword = keyword.value.trim(); else delete query.keyword
  if (onlyFollowing.value) query.onlyFollowing = '1'; else delete query.onlyFollowing
  router.replace({ path: route.path, query })
}

function getList() {
  loading.value = true
  listError.value = ''
  listPost(queryParams).then((res) => {
    postList.value = (res.rows || []).map((row) => ({ ...row, liked: !!row.liked }))
    total.value = res.total || 0
  }).catch(() => {
    listError.value = '动态列表加载失败，请检查网络或接口状态'
  }).finally(() => { loading.value = false })
}

function loadFollowingIds() {
  followingError.value = ''
  listFollowing().then((res) => {
    followingIds.value = (res.data || []).map((item) => Number(item.followeeId)).filter((id) => !!id)
  }).catch(() => {
    followingError.value = '关注列表加载失败'
  })
}

function loadArticles() {
  articleLoading.value = true
  listArticle({ pageNum: 1, pageSize: 12 }).then((res) => {
    articleList.value = res.rows || []
  }).catch(() => {}).finally(() => { articleLoading.value = false })
}

function handleHeaderSearch(kw) {
  keyword.value = kw
  queryParams.pageNum = 1
  getList()
}

function openHistorySelector() {
  historySelectorRef.value?.open()
}

function handleToggleLike(row) {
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

function handleRemove(row) {
  proxy.$modal.confirm(`确认删除帖子 #${row.postId} 吗？`).then(() => {
    return removePost(row.postId)
  }).then(() => {
    proxy.$modal.msgSuccess('删除成功')
    getList()
  }).catch(() => {})
}

function handleToggleFollowAuthor(row) {
  const authorId = Number(row.userId)
  if (!authorId || authorId === Number(userStore.id)) return
  togglingFollowUserId.value = authorId
  toggleFollow(authorId).then((res) => {
    const followed = !!res.followed
    if (followed && !followingIds.value.includes(authorId)) followingIds.value.push(authorId)
    else if (!followed) followingIds.value = followingIds.value.filter((id) => id !== authorId)
    proxy.$modal.msgSuccess(res.msg || '操作成功')
  }).finally(() => { togglingFollowUserId.value = 0 })
}

function goDetail(row) {
  router.push({ name: 'CommunityPostDetail', params: { postId: String(row.postId) } })
}

function goArticleDetail(item) {
  router.push({ name: 'CommunityArticleDetail', params: { articleId: String(item.articleId) } })
}

function handleChat(row) {
  if (!row.userId) return
  router.push({ path: '/community/chat', query: { userId: row.userId } })
}

let scrollContainer = null
let stopPostRealtimeSubscription = null

function syncPageScrollState() {
  if (!scrollContainer) {
    isPageScrolled.value = false
    return
  }
  const scrollTop = scrollContainer === window ? window.scrollY : scrollContainer.scrollTop
  isPageScrolled.value = scrollTop > 4
}

function handlePostRealtimeEvent(event) {
  postList.value = applyPostRealtimeEventToList(postList.value, event)
}

const communityPostContext = createCommunityPostPageContext({
  rootRef: pageRootRef,
  postList,
  total,
  loading,
  queryParams,
  keyword,
  onlyFollowing,
  getList,
  articleList
})

onMounted(() => {
  scrollContainer = document.querySelector('.app-main') || window
  syncPageScrollState()
  scrollContainer.addEventListener('scroll', syncPageScrollState, { passive: true })
  stopPostRealtimeSubscription = subscribeCommunityPostEvents(handlePostRealtimeEvent)
  registerAgentPageContext('community-post', communityPostContext)
})

onUnmounted(() => {
  stopPostRealtimeSubscription?.()
  stopPostRealtimeSubscription = null
  scrollContainer?.removeEventListener('scroll', syncPageScrollState)
  scrollContainer = null
  unregisterAgentPageContext('community-post')
})

initFiltersFromUrl()
getList()
loadFollowingIds()
loadArticles()

watch(
  () => [queryParams.pageNum, queryParams.pageSize, queryParams.userId, queryParams.postType, queryParams.postCategory, queryParams.relatedGameId, keyword.value, onlyFollowing.value],
  () => { syncFiltersToUrl() }
)

watch([() => queryParams.postType, () => queryParams.postCategory, () => queryParams.relatedGameId], () => { queryParams.pageNum = 1; getList() })
</script>

<style scoped>
.mb12 { margin-bottom: 12px; }

.post-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.feed-pagination {
  margin-top: 20px;
}

.feed-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  padding-bottom: 4px;
}

.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #22c55e;
  animation: pulse-dot 1.5s infinite;
  flex-shrink: 0;
  box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.3);
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.1); }
}

.feed-title {
  font-weight: 600;
  font-size: var(--bs-font-lg);
  color: var(--bs-text-primary, #e6edf3);
}

.feed-filters {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 10px;
}

/* 苹果风格开关 */
.apple-switch-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.apple-switch-wrapper:has(.apple-switch-input:disabled) {
  cursor: not-allowed;
  opacity: 0.5;
}

.apple-switch-input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.apple-switch-label {
  position: relative;
  width: 44px;
  height: 24px;
  border-radius: 24px;
  background: linear-gradient(to bottom, #b3b3b3, #e6e6e6);
  cursor: pointer;
  transition: all 0.3s ease;
  display: block;
}

.apple-switch-label:after {
  content: '';
  position: absolute;
  top: 1px;
  left: 1px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background-color: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
  transition: all 0.3s ease;
}

/* 打开状态：使用主题色（白天蓝/黑夜红） */
.apple-switch-input:checked + .apple-switch-label {
  background: linear-gradient(to bottom, var(--bs-primary, #2563eb), var(--bs-primary-light, #3b82f6));
}

.apple-switch-input:checked + .apple-switch-label:after {
  transform: translateX(20px);
}

.apple-switch-label:hover {
  background: linear-gradient(to bottom, #a3a3a3, #d9d9d9);
}

.apple-switch-input:checked + .apple-switch-label:hover {
  background: linear-gradient(to bottom, var(--bs-primary-light, #3b82f6), var(--bs-primary, #2563eb));
}

.apple-switch-text {
  font-size: 13px;
  color: #999;
  transition: color 0.3s ease;
  user-select: none;
}

.apple-switch-text.active {
  color: var(--bs-primary, #2563eb);
  font-weight: 500;
}
</style>

<!-- 暗黑模式覆盖 -->
<style lang="scss">
html.dark,
html.theme-dark {
  .apple-switch-label {
    background: linear-gradient(to bottom, #404040, #555) !important;
  }
  .apple-switch-label:hover {
    background: linear-gradient(to bottom, #4a4a4a, #606060) !important;
  }
  .apple-switch-input:checked + .apple-switch-label {
    background: linear-gradient(to bottom, var(--bs-error, #ef4444), #dc2626) !important;
  }
  .apple-switch-input:checked + .apple-switch-label:hover {
    background: linear-gradient(to bottom, #f87171, var(--bs-error, #ef4444)) !important;
  }
  .apple-switch-text {
    color: var(--bs-text-tertiary) !important;
  }
  .apple-switch-text.active {
    color: var(--bs-error, #ef4444) !important;
  }
}
</style>
