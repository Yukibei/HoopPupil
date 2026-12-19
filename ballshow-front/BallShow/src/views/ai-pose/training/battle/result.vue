<template>
  <div class="feature-page result-page">
    <!-- 加载状态 -->
    <el-skeleton v-if="loading" :rows="8" animated class="result-skeleton" />

    <!-- 错误状态 -->
    <el-empty v-else-if="error" :description="error" :image-size="80">
      <el-button type="primary" round @click="fetchResult">重试</el-button>
    </el-empty>

    <!-- 对战结果 -->
    <template v-else-if="result">
      <!-- 胜负标题 -->
      <div class="result-verdict" :class="verdictClass">
        <div class="verdict-text">{{ verdictText }}</div>
        <div class="verdict-sub">{{ verdictSub }}</div>
      </div>

      <!-- 对战双方 -->
      <div class="result-arena">
        <!-- 左方: 发起者 -->
        <div class="arena-player arena-left" :class="{ winner: isWinner(result.challengerId) }">
          <div v-if="isWinner(result.challengerId)" class="winner-crown">&#x1F451;</div>
          <el-avatar :size="72" :src="result.challengerAvatar" class="arena-avatar">
            {{ (result.challengerName || '?')[0] }}
          </el-avatar>
          <div class="arena-name">{{ result.challengerName || '挑战者' }}</div>
          <div class="arena-stats">
            <div class="stat-row" :class="{ highlight: result.challengerScore > result.challengedScore }">
              <span class="stat-val">{{ result.challengerScore }}</span>
              <span class="stat-key">得分</span>
            </div>
            <div class="stat-row" :class="{ highlight: isAccHigher('challenger') }">
              <span class="stat-val">{{ result.challengerAccuracy }}%</span>
              <span class="stat-key">准确率</span>
            </div>
            <div class="stat-row" :class="{ highlight: result.challengerMaxCombo > result.challengedMaxCombo }">
              <span class="stat-val">{{ result.challengerMaxCombo }}</span>
              <span class="stat-key">最高连击</span>
            </div>
          </div>
        </div>

        <!-- 中间 VS -->
        <div class="arena-center">
          <div class="arena-vs">VS</div>
          <div class="arena-decided">
            <span class="decided-label">胜负依据</span>
            <span class="decided-value">{{ decidedByLabel }}</span>
          </div>
          <div class="arena-diffs">
            <div class="diff-item">
              <span class="diff-label">分差</span>
              <span class="diff-val">{{ result.scoreDiff }}</span>
            </div>
            <div class="diff-item">
              <span class="diff-label">率差</span>
              <span class="diff-val">{{ result.accuracyDiff }}%</span>
            </div>
            <div class="diff-item">
              <span class="diff-label">连击差</span>
              <span class="diff-val">{{ result.comboDiff }}</span>
            </div>
          </div>
        </div>

        <!-- 右方: 应战者 -->
        <div class="arena-player arena-right" :class="{ winner: isWinner(result.challengedId) }">
          <div v-if="isWinner(result.challengedId)" class="winner-crown">&#x1F451;</div>
          <el-avatar :size="72" :src="result.challengedAvatar" class="arena-avatar">
            {{ (result.challengedName || '?')[0] }}
          </el-avatar>
          <div class="arena-name">{{ result.challengedName || '应战者' }}</div>
          <div class="arena-stats">
            <div class="stat-row" :class="{ highlight: result.challengedScore > result.challengerScore }">
              <span class="stat-val">{{ result.challengedScore }}</span>
              <span class="stat-key">得分</span>
            </div>
            <div class="stat-row" :class="{ highlight: isAccHigher('challenged') }">
              <span class="stat-val">{{ result.challengedAccuracy }}%</span>
              <span class="stat-key">准确率</span>
            </div>
            <div class="stat-row" :class="{ highlight: result.challengedMaxCombo > result.challengerMaxCombo }">
              <span class="stat-val">{{ result.challengedMaxCombo }}</span>
              <span class="stat-key">最高连击</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部操作 -->
      <div class="result-actions">
        <el-button round size="large" @click="goBack">返回列表</el-button>
        <el-button type="primary" round size="large" @click="goTraining">再来一局</el-button>
      </div>
    </template>
  </div>
</template>

<script setup name="TrainingBattleResult">
/**
 * 对战结果展示页
 * 路由: /ai-pose/training/battle/:challengeId
 */
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import useUserStore from '@/store/modules/user'
import { getChallengeResult } from '@/api/training'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const currentUserId = computed(() => Number(userStore.id))

const loading = ref(true)
const error = ref('')
const result = ref(null)

const challengeId = computed(() => route.params.challengeId)

// 当前用户是赢家/输家/平局
const myVerdict = computed(() => {
  if (!result.value) return 'unknown'
  if (result.value.isDraw) return 'draw'
  if (result.value.winnerId === currentUserId.value) return 'win'
  if (result.value.loserId === currentUserId.value) return 'lose'
  return 'spectator'
})

const verdictClass = computed(() => 'verdict-' + myVerdict.value)

const verdictText = computed(() => {
  const map = { win: '胜利!', lose: '惜败!', draw: '平局!', spectator: '对战结束', unknown: '' }
  return map[myVerdict.value] || ''
})

const verdictSub = computed(() => {
  if (!result.value) return ''
  const map = { win: '你的训练更胜一筹', lose: '继续训练，下次一定', draw: '旗鼓相当，不分伯仲', spectator: '' }
  return map[myVerdict.value] || ''
})

const DECIDED_LABELS = {
  score: '得分',
  accuracy: '准确率',
  max_combo: '最高连击',
  draw: '完全平局'
}

const decidedByLabel = computed(() => {
  if (!result.value) return ''
  return DECIDED_LABELS[result.value.decidedBy] || result.value.decidedBy
})

function isWinner(uid) {
  return result.value && result.value.winnerId === uid
}

function isAccHigher(side) {
  if (!result.value) return false
  const a = Number(result.value.challengerAccuracy) || 0
  const b = Number(result.value.challengedAccuracy) || 0
  return side === 'challenger' ? a > b : b > a
}

async function fetchResult() {
  loading.value = true
  error.value = ''
  try {
    const res = await getChallengeResult(challengeId.value)
    result.value = res.data
  } catch (err) {
    error.value = err.msg || '加载对战结果失败'
  } finally {
    loading.value = false
  }
}

function goBack() {
  router.push({ name: 'TrainingBattle' })
}

function goTraining() {
  router.push({ name: 'PoseTraining' })
}

onMounted(() => {
  fetchResult()
})
</script>

<style scoped lang="scss">
.result-page {
  min-height: 100vh;
  max-width: 900px;
  margin: 0 auto;
  padding-top: 40px;
  text-align: center;
}

/* 胜负判定标题 */
.result-verdict {
  margin-bottom: 36px;
  animation: verdict-in 0.6s ease-out;
}

@keyframes verdict-in {
  from { opacity: 0; transform: scale(0.8) translateY(20px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.verdict-text {
  font-size: 3.5rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  line-height: 1.1;
}

.verdict-sub {
  font-size: 15px;
  color: #64748b;
  margin-top: 8px;
}

.verdict-win .verdict-text {
  background: linear-gradient(135deg, #f59e0b, #ef4444, #f59e0b);
  background-size: 200% auto;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: shimmer 2s linear infinite;
}

@keyframes shimmer {
  to { background-position: 200% center; }
}

.verdict-lose .verdict-text {
  color: #64748b;
}

.verdict-draw .verdict-text {
  background: linear-gradient(135deg, #2563eb, #7c3aed);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.verdict-spectator .verdict-text {
  color: #1e293b;
}

/* 对战场 */
.result-arena {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 32px;
  margin-bottom: 40px;
  animation: arena-in 0.7s ease-out 0.2s both;
}

@keyframes arena-in {
  from { opacity: 0; transform: translateY(30px); }
  to { opacity: 1; transform: translateY(0); }
}

.arena-player {
  position: relative;
  flex: 1;
  max-width: 260px;
  padding: 28px 20px;
  border-radius: 24px;
  transition: all 0.3s ease;
}

.arena-left {
  background: linear-gradient(155deg, rgba(219, 234, 254, 0.6), rgba(239, 246, 255, 0.4));
  border: 2px solid rgba(59, 130, 246, 0.18);
}

.arena-right {
  background: linear-gradient(155deg, rgba(254, 226, 226, 0.6), rgba(255, 241, 242, 0.4));
  border: 2px solid rgba(239, 68, 68, 0.18);
}

.arena-player.winner {
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.3), 0 16px 40px rgba(245, 158, 11, 0.15);
  animation: winner-glow 2s ease-in-out infinite alternate;
}

@keyframes winner-glow {
  from { box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.3), 0 16px 40px rgba(245, 158, 11, 0.15); }
  to { box-shadow: 0 0 0 5px rgba(245, 158, 11, 0.4), 0 20px 48px rgba(245, 158, 11, 0.25); }
}

.winner-crown {
  position: absolute;
  top: -18px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 32px;
  filter: drop-shadow(0 4px 8px rgba(245, 158, 11, 0.4));
  animation: crown-bounce 1s ease-out;
}

@keyframes crown-bounce {
  0% { transform: translateX(-50%) translateY(-20px) scale(0); }
  60% { transform: translateX(-50%) translateY(4px) scale(1.1); }
  100% { transform: translateX(-50%) translateY(0) scale(1); }
}

.arena-avatar {
  margin-bottom: 10px;
}

.arena-left .arena-avatar {
  border: 3px solid rgba(59, 130, 246, 0.3);
}

.arena-right .arena-avatar {
  border: 3px solid rgba(239, 68, 68, 0.3);
}

.arena-name {
  font-size: 16px;
  font-weight: 800;
  color: #1e293b;
  margin-bottom: 16px;
}

.arena-stats {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stat-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.6);
  transition: all 0.2s ease;
}

.stat-row.highlight {
  background: rgba(34, 197, 94, 0.1);
  border: 1px solid rgba(34, 197, 94, 0.2);
}

.stat-row.highlight .stat-val {
  color: #16a34a;
  font-weight: 900;
}

.stat-val {
  font-size: 18px;
  font-weight: 800;
  color: #1e293b;
}

.stat-key {
  font-size: 12px;
  color: #94a3b8;
}

/* 中间 VS */
.arena-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding-top: 20px;
  flex-shrink: 0;
  min-width: 120px;
}

.arena-vs {
  font-size: 48px;
  font-weight: 900;
  color: #ef4444;
  text-shadow:
    0 0 20px rgba(239, 68, 68, 0.3),
    0 4px 12px rgba(239, 68, 68, 0.2);
  animation: vs-pulse 1.5s ease-in-out infinite alternate;
}

@keyframes vs-pulse {
  from { text-shadow: 0 0 20px rgba(239, 68, 68, 0.3), 0 4px 12px rgba(239, 68, 68, 0.2); }
  to { text-shadow: 0 0 30px rgba(239, 68, 68, 0.5), 0 6px 18px rgba(239, 68, 68, 0.3); }
}

.arena-decided {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.decided-label {
  font-size: 10px;
  color: #94a3b8;
  letter-spacing: 0.1em;
}

.decided-value {
  font-size: 13px;
  font-weight: 700;
  color: #475569;
  padding: 2px 12px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.1);
}

.arena-diffs {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

.diff-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 10px;
  border-radius: 8px;
  background: rgba(148, 163, 184, 0.06);
}

.diff-label {
  font-size: 11px;
  color: #94a3b8;
}

.diff-val {
  font-size: 13px;
  font-weight: 700;
  color: #475569;
}

/* 底部操作 */
.result-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  animation: actions-in 0.6s ease-out 0.5s both;
}

@keyframes actions-in {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}

.result-skeleton {
  padding: 40px 0;
}

@media (max-width: 640px) {
  .result-arena {
    flex-direction: column;
    align-items: center;
  }
  .arena-player {
    max-width: 100%;
    width: 100%;
  }
  .arena-center {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 16px;
  }
  .arena-vs {
    font-size: 36px;
  }
}
</style>

<!-- 暗色主题 -->
<style lang="scss">
.dark, html.dark {
  .verdict-lose .verdict-text { color: var(--bs-text-tertiary); }
  .verdict-spectator .verdict-text { color: var(--bs-text-primary); }
  .verdict-sub { color: var(--bs-text-secondary); }
  .arena-left {
    background: linear-gradient(155deg, rgba(30, 58, 138, 0.2), rgba(20, 20, 24, 0.6));
    border-color: rgba(59, 130, 246, 0.28);
  }
  .arena-right {
    background: linear-gradient(155deg, rgba(127, 29, 29, 0.2), rgba(20, 20, 24, 0.6));
    border-color: rgba(248, 113, 113, 0.28);
  }
  .arena-name { color: #f8fafc; }
  .stat-row { background: rgba(30, 30, 36, 0.5); }
  .stat-row.highlight {
    background: rgba(34, 197, 94, 0.08);
    border-color: rgba(34, 197, 94, 0.18);
  }
  .stat-val { color: #f8fafc; }
  .arena-vs {
    color: #f87171;
    text-shadow: 0 0 20px rgba(248, 113, 113, 0.4), 0 4px 12px rgba(248, 113, 113, 0.25);
  }
  .decided-value {
    color: var(--bs-text-secondary);
    background: rgba(100, 116, 139, 0.15);
  }
  .diff-item { background: rgba(30, 30, 36, 0.4); }
  .diff-val { color: var(--bs-text-secondary); }
}
</style>
