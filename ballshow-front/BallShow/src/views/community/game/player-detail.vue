<template>
  <div class="community-player-rating-page">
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

      <div v-if="loading" class="loading-wrap" style="flex:1">
        <el-skeleton :rows="6" animated />
      </div>

      <template v-else-if="player && game">
        <!-- 球员信息头 -->
        <div class="player-header bs-card" style="flex:1">
        <div class="player-info">
          <img
            v-if="playerAvatarUrl"
            :src="playerAvatarUrl"
            class="player-avatar"
            alt=""
            @error="onAvatarError"
          />
          <div v-else class="player-avatar player-avatar-placeholder">
            {{ displayName[0] || '?' }}
          </div>
          <div class="player-meta">
            <h1 class="player-name">{{ displayName }}</h1>
            <p class="player-stats">{{ player.pts }}分 {{ player.reb }}板 {{ player.ast }}助</p>
            <div class="aggregate-rating">
              <div class="rating rating-display">
                <template v-for="i in 5" :key="i">
                  <svg :class="{ filled: i <= Math.round(avgStars) }" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path pathLength="360" d="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z"></path></svg>
                </template>
              </div>
              <span class="rating-count">({{ ratingCount }}人评价)</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 发表评价 -->
      <div class="rate-form-card bs-card">
        <div class="section-title">我的评价</div>
        <div class="rate-form">
          <!-- 自定义星级评分 -->
          <div class="rating">
            <input type="radio" id="star-1" name="star-radio" :value="1" v-model.number="myScore">
            <label for="star-1">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path pathLength="360" d="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z"></path></svg>
            </label>
            <input type="radio" id="star-2" name="star-radio" :value="2" v-model.number="myScore">
            <label for="star-2">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path pathLength="360" d="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z"></path></svg>
            </label>
            <input type="radio" id="star-3" name="star-radio" :value="3" v-model.number="myScore">
            <label for="star-3">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path pathLength="360" d="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z"></path></svg>
            </label>
            <input type="radio" id="star-4" name="star-radio" :value="4" v-model.number="myScore">
            <label for="star-4">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path pathLength="360" d="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z"></path></svg>
            </label>
            <input type="radio" id="star-5" name="star-radio" :value="5" v-model.number="myScore">
            <label for="star-5">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path pathLength="360" d="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z"></path></svg>
            </label>
          </div>
          <el-input
            v-model="myComment"
            type="textarea"
            :rows="3"
            placeholder="写下你的评价..."
            maxlength="200"
            show-word-limit
            class="review-textarea"
          />
          <el-button type="primary" :loading="submitting" @click="submitRating" class="submit-btn">
            提交评价
          </el-button>
        </div>
      </div>

      <!-- 评价列表（论坛式） -->
      <div class="reviews-card bs-card">
        <div class="section-title">全部评价</div>
        <el-empty v-if="!reviews.length" description="暂无评价，快来发表第一条" />
        <div v-else class="review-list">
          <div
            v-for="r in reviews"
            :key="r.id"
            class="review-item"
          >
            <div class="review-header">
              <el-avatar :size="36" :src="r.authorAvatar || undefined">
                {{ (r.authorName || '用户')[0] }}
              </el-avatar>
              <div class="review-meta">
                <span class="author-name">{{ r.authorName || '匿名' }}</span>
                <div class="rating rating-small">
                  <template v-for="i in 5" :key="i">
                    <svg :class="{ filled: i <= r.score }" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path pathLength="360" d="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z"></path></svg>
                  </template>
                </div>
                <span class="review-time">{{ formatReviewTime(r.createTime) }}</span>
              </div>
            </div>
            <p v-if="r.comment" class="review-content">{{ r.comment }}</p>
          </div>
        </div>
      </div>
    </template>

    <el-empty v-else description="球员不存在" />
    </div>
  </div>
</template>

<script setup name="CommunityPlayerRating">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft } from '@element-plus/icons-vue'
import { getGameBoxScore, submitPlayerRating as submitPlayerRatingApi, getMyPlayerRatings, getPlayerRatingStats, getPlayerReviews } from '@/api/community/game'
import CommunityHeader from '@/components/community/CommunityHeader.vue'
import useUserStore from '@/store/modules/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const gameId = computed(() => route.params.gameId || '')
const playerId = computed(() => route.params.playerId || '')

const loading = ref(true)
const game = ref(null)
const player = ref(null)
const avgStars = ref(0)
const ratingCount = ref(0)
const reviews = ref([])
const myScore = ref(0)
const myComment = ref('')
const submitting = ref(false)
const avatarError = ref(false)

const displayName = computed(() => player.value?.playerNameZh || player.value?.playerName || '未知')

const playerAvatarUrl = computed(() => {
  if (avatarError.value || !playerId.value || String(playerId.value).startsWith('MOCK')) {
    return ''
  }
  return `https://cdn.nba.com/headshots/nba/latest/260x190/${playerId.value}.png`
})

function goBack() {
  router.replace({ name: 'CommunityGameDetail', params: { gameId: gameId.value } })
}

function onAvatarError(e) {
  avatarError.value = true
  e.target.style.display = 'none'
}

function formatReviewTime(t) {
  if (!t) return ''
  const d = new Date(t)
  const now = new Date()
  const diff = now - d
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  return d.toLocaleDateString()
}

async function loadData() {
  if (!gameId.value || !playerId.value) return
  loading.value = true
  try {
    const [boxRes, statsRes, reviewsRes] = await Promise.all([
      getGameBoxScore(gameId.value),
      getPlayerRatingStats(gameId.value),
      getPlayerReviews(gameId.value, playerId.value)
    ])

    const players = (boxRes.data || boxRes).players || []
    player.value = players.find((p) => String(p.playerId) === String(playerId.value))

    const stats = (statsRes.data || []).find((s) => String(s.playerId) === String(playerId.value))
    if (stats) {
      avgStars.value = Number(stats.avgScore) || 0
      ratingCount.value = Number(stats.ratingCount) || 0
    }

    reviews.value = reviewsRes.data || []
  } catch (e) {}
  loading.value = false
}

async function loadMyRating() {
  if (!gameId.value || !playerId.value || !userStore.id) return
  const res = await getMyPlayerRatings(gameId.value)
  const list = res.data || []
  const mine = list.find((r) => String(r.playerId) === String(playerId.value))
  if (mine) {
    myScore.value = Number(mine.score) || 0
    myComment.value = mine.comment || ''
  }
}

function submitRating() {
  if (!player.value || myScore.value < 1) {
    return
  }
  submitting.value = true
  submitPlayerRatingApi(gameId.value, playerId.value, {
    score: myScore.value,
    comment: myComment.value,
    playerName: player.value.playerName
  })
    .then(() => {
      loadData()
      loadMyRating()
    })
    .finally(() => { submitting.value = false })
}

onMounted(() => {
  if (!gameId.value || !playerId.value) {
    router.replace('/community/post')
    return
  }
  game.value = { homeTeam: '主队', awayTeam: '客队' }
  loadData().then(() => loadMyRating())
})
</script>

<style scoped>
.community-player-rating-page {
  width: 100%;
  max-width: 1680px;
  margin: 0 auto;
  padding: 0 24px 24px;
}

.detail-toolbar {
  margin-bottom: 20px;
}

.loading-wrap {
  padding: 20px 0;
}

.player-header,
.rate-form-card,
.reviews-card {
  margin-bottom: 20px;
  padding: 24px;
  max-width: 1200px;
  margin-left: auto;
  margin-right: auto;
}

.player-info {
  display: flex;
  align-items: center;
  gap: 24px;
}

.player-avatar {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--bs-bg-secondary, #f1f5f9);
}

.player-avatar-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  font-weight: 700;
  color: var(--bs-text-tertiary);
}

.player-meta {
  flex: 1;
}

.player-name {
  font-size: 24px;
  font-weight: 700;
  margin: 0 0 8px 0;
  color: var(--bs-text-primary);
}

.player-stats {
  font-size: 14px;
  color: var(--bs-text-tertiary);
  margin: 0 0 12px 0;
}

.aggregate-rating {
  display: flex;
  align-items: center;
  gap: 12px;
}

.rating-count {
  font-size: 13px;
  color: var(--bs-text-tertiary);
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--bs-text-primary);
  margin-bottom: 16px;
}

.rate-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 自定义星级评分样式 */
.rating {
  display: flex;
  flex-direction: row-reverse;
  justify-content: flex-end; /* row-reverse 下 flex-end = 整体靠左 */
  gap: 0.3rem;
  --stroke: #666;
  --fill: #ffc73a;
}

.rating input {
  appearance: unset;
}

.rating label {
  cursor: pointer;
}

.rating svg {
  width: 2rem;
  height: 2rem;
  overflow: visible;
  fill: transparent;
  stroke: var(--stroke);
  stroke-linejoin: bevel;
  stroke-dasharray: 12;
  animation: idle 4s linear infinite;
  transition: stroke 0.2s, fill 0.5s;
}

@keyframes idle {
  from {
    stroke-dashoffset: 24;
  }
}

.rating label:hover svg {
  stroke: var(--fill);
}

.rating input:checked ~ label svg {
  transition: 0s;
  animation: idle 4s linear infinite, yippee 0.75s backwards;
  fill: var(--fill);
  stroke: var(--fill);
  stroke-opacity: 0;
  stroke-dasharray: 0;
  stroke-linejoin: miter;
  stroke-width: 8px;
}

@keyframes yippee {
  0% {
    transform: scale(1);
    fill: var(--fill);
    fill-opacity: 0;
    stroke-opacity: 1;
    stroke: var(--stroke);
    stroke-dasharray: 10;
    stroke-width: 1px;
    stroke-linejoin: bevel;
  }

  30% {
    transform: scale(0);
    fill: var(--fill);
    fill-opacity: 0;
    stroke-opacity: 1;
    stroke: var(--stroke);
    stroke-dasharray: 10;
    stroke-width: 1px;
    stroke-linejoin: bevel;
  }

  30.1% {
    stroke: var(--fill);
    stroke-dasharray: 0;
    stroke-linejoin: miter;
    stroke-width: 8px;
  }

  60% {
    transform: scale(1.2);
    fill: var(--fill);
  }
}

/* 展示用评分（小尺寸）*/
.rating-display {
  gap: 0.1rem;
}

.rating-display svg {
  width: 1.2rem;
  height: 1.2rem;
  animation: none;
  fill: #e0e0e0;
  stroke: #e0e0e0;
}

.rating-display svg.filled {
  fill: var(--fill);
  stroke: var(--fill);
  animation: none;
}

/* 评价列表中的小评分 */
.rating-small {
  gap: 0.1rem;
}

.rating-small svg {
  width: 0.9rem;
  height: 0.9rem;
  animation: none;
  fill: #e0e0e0;
  stroke: #e0e0e0;
  stroke-dasharray: 0;
  transition: none;
}

.rating-small svg.filled {
  fill: var(--fill);
  stroke: var(--fill);
}

/* 圆润美观的输入框样式 */
.review-textarea :deep(.el-textarea__inner) {
  border-radius: 16px;
  padding: 14px 16px;
  font-size: 14px;
  line-height: 1.6;
  border: 1.5px solid #e5e7eb;
  background: #fafbfc;
  transition: all 0.3s ease;
  resize: none;
}

.review-textarea :deep(.el-textarea__inner:hover) {
  border-color: #cbd5e1;
  background: #fff;
}

.review-textarea :deep(.el-textarea__inner:focus) {
  border-color: #3b82f6;
  background: #fff;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
}

.review-textarea :deep(.el-input__count) {
  background: transparent;
  color: #9ca3af;
  font-size: 12px;
}

/* 提交按钮圆润样式 */
.submit-btn {
  border-radius: 24px;
  padding: 10px 28px;
  font-weight: 600;
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  border: none;
  transition: all 0.3s ease;
}

.submit-btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--bs-shadow-glow-primary);
}

.submit-btn:active {
  transform: translateY(0);
}

.review-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.review-item {
  padding: 16px;
  background: var(--bs-bg-secondary, #f8fafc);
  border-radius: 12px;
}

.review-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.review-meta {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.author-name {
  font-weight: 600;
  color: var(--bs-text-primary);
}

.review-time {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  margin-left: auto;
}

.review-content {
  margin: 0;
  font-size: 14px;
  color: var(--bs-text-secondary);
  line-height: 1.6;
}
</style>
