<template>
  <div class="feature-page battle-page">
    <div class="feature-page-header">
      <div class="battle-header__copy">
        <ReidAnimatedTitle text="训练对战" tag="h1" size="2.5rem" tracking="0.04em" />
        <p class="battle-header__desc">挑战好友，比拼训练成绩，争夺荣耀。</p>
      </div>
    </div>

    <div class="feature-content">
      <!-- Tab 切换 -->
      <div class="battle-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.value"
        class="battle-tab"
        :class="{ active: activeTab === tab.value }"
        @click="switchTab(tab.value)"
      >
        {{ tab.label }}
        <span v-if="tab.count > 0" class="tab-badge">{{ tab.count }}</span>
      </button>
    </div>

    <!-- 加载 / 空状态 -->
    <el-skeleton v-if="loading" :rows="4" animated class="battle-skeleton" />
    <el-empty v-else-if="!list.length" :description="emptyText" :image-size="80" />

    <!-- 挑战卡片列表 -->
    <div v-else class="battle-list">
      <div
        v-for="item in list"
        :key="item.challengeId"
        class="battle-card"
        :class="'status-' + item.status"
      >
        <div class="battle-card__header">
          <span class="status-tag" :class="'tag-' + item.status">{{ statusLabel(item.status) }}</span>
          <span class="battle-time">{{ formatTime(item.createTime) }}</span>
        </div>

        <div class="battle-card__body">
          <!-- 发起者 -->
          <div class="player-side player-left">
            <el-avatar :size="48" :src="item.challengerAvatar" class="player-avatar">
              {{ (item.challengerName || '?')[0] }}
            </el-avatar>
            <div class="player-name">{{ item.challengerName || '未知' }}</div>
            <div class="player-score" v-if="item.challengerScore != null">{{ item.challengerScore }}分</div>
          </div>

          <!-- VS -->
          <div class="vs-block">
            <div class="vs-mode">{{ modeLabel(item.mode) }}</div>
            <div class="vs-text">VS</div>
            <div class="vs-diff">难度 {{ item.difficulty }}</div>
          </div>

          <!-- 应战者 -->
          <div class="player-side player-right">
            <template v-if="item.challengedId">
              <el-avatar :size="48" :src="item.challengedAvatar" class="player-avatar">
                {{ (item.challengedName || '?')[0] }}
              </el-avatar>
              <div class="player-name">{{ item.challengedName || '未知' }}</div>
              <div class="player-score" v-if="item.challengedScore != null">{{ item.challengedScore }}分</div>
            </template>
            <template v-else>
              <div class="player-avatar player-avatar--empty">?</div>
              <div class="player-name empty-name">等待应战</div>
            </template>
          </div>
        </div>

        <div class="battle-card__footer">
          <!-- 操作按钮 -->
          <el-button
            v-if="canAccept(item)"
            type="primary"
            size="small"
            round
            @click="handleAccept(item)"
          >接受挑战</el-button>
          <el-button
            v-if="item.status === 'accepted' && item.challengedId === userId"
            type="warning"
            size="small"
            round
            @click="goTraining(item)"
          >去训练</el-button>
          <el-button
            v-if="item.status === 'completed'"
            type="success"
            size="small"
            round
            @click="goResult(item)"
          >查看结果</el-button>
          <el-button
            v-if="canCancel(item)"
            size="small"
            round
            @click="handleCancel(item)"
          >取消</el-button>
        </div>
      </div>
    </div>

    <!-- 分页 -->
    <pagination
      v-show="total > 0"
      :total="total"
      v-model:page="pageNum"
      v-model:limit="pageSize"
      @pagination="fetchList"
      class="battle-pagination"
    />
    </div>
  </div>
</template>

<script setup name="TrainingBattle">
/**
 * 训练对战 - 挑战列表页
 */
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import useUserStore from '@/store/modules/user'
import { getMyChallenges, acceptChallenge, cancelChallenge } from '@/api/training'
import { ElMessage, ElMessageBox } from 'element-plus'
import ReidAnimatedTitle from '@/views/reid/components/ReidAnimatedTitle.vue'

const router = useRouter()
const userStore = useUserStore()
const userId = computed(() => Number(userStore.id))

const loading = ref(false)
const list = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(20)
const activeTab = ref('received')

const tabs = ref([
  { value: 'received', label: '收到的', count: 0 },
  { value: 'sent', label: '发出的', count: 0 }
])

const emptyText = computed(() => {
  return activeTab.value === 'received' ? '暂无收到的挑战' : '暂无发出的挑战'
})

const MODE_LABELS = {
  dribble_touch: '运球触点',
  shooting_form: '投篮训练',
  defense_slide: '防守脚步',
  spot_shooting: '定点投篮',
  free_throw: '罚球练习',
  crossover_drill: '变向运球',
  free_practice: '自由练习'
}

function modeLabel(mode) {
  return MODE_LABELS[mode] || mode
}

function statusLabel(status) {
  const map = {
    pending: '待接受',
    accepted: '已接受',
    completed: '已完成',
    expired: '已过期',
    cancelled: '已取消'
  }
  return map[status] || status
}

function formatTime(t) {
  if (!t) return ''
  return t.replace('T', ' ').substring(0, 16)
}

function canAccept(item) {
  if (item.status !== 'pending') return false
  if (item.challengerId === userId.value) return false
  if (item.challengedId && item.challengedId !== userId.value) return false
  return true
}

function canCancel(item) {
  return item.challengerId === userId.value
    && (item.status === 'pending' || item.status === 'accepted')
}

async function fetchList() {
  loading.value = true
  try {
    const res = await getMyChallenges({
      role: activeTab.value,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    })
    list.value = res.rows || []
    total.value = res.total || 0
  } catch {
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

function switchTab(tab) {
  activeTab.value = tab
  pageNum.value = 1
  fetchList()
}

async function handleAccept(item) {
  try {
    await acceptChallenge(item.challengeId)
    ElMessage.success('已接受挑战，快去训练吧！')
    fetchList()
  } catch (err) {
    ElMessage.error(err.msg || '接受挑战失败')
  }
}

function goTraining(item) {
  router.push({
    name: 'PoseTraining',
    query: { challengeId: item.challengeId, mode: item.mode, difficulty: item.difficulty }
  })
}

function goResult(item) {
  router.push({ name: 'TrainingBattleResult', params: { challengeId: item.challengeId } })
}

async function handleCancel(item) {
  try {
    await ElMessageBox.confirm('确定取消这个挑战？', '取消挑战')
    await cancelChallenge(item.challengeId)
    ElMessage.success('挑战已取消')
    fetchList()
  } catch {}
}

onMounted(() => {
  fetchList()
})
</script>

<style scoped lang="scss">
.battle-page {
  min-height: 100vh;
}

.battle-page .feature-content {
  max-width: 900px;
  margin: 0 auto;
}

.battle-header__copy {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 14px;
}

.battle-header__desc {
  max-width: 720px;
  margin: 0;
  font-size: 14px;
  line-height: 1.75;
  color: #64748b;
}

/* Tab 切换 */
.battle-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
}

.battle-tab {
  position: relative;
  padding: 10px 24px;
  border-radius: 999px;
  border: 1px solid #e2e8f0;
  background: #fff;
  font-size: 14px;
  font-weight: 600;
  color: #64748b;
  cursor: pointer;
  transition: all 0.2s ease;
}

.battle-tab:hover {
  border-color: #94a3b8;
}

.battle-tab.active {
  background: #1e293b;
  border-color: #1e293b;
  color: #f8fafc;
}

.tab-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  margin-left: 6px;
  border-radius: 999px;
  background: #ef4444;
  color: #fff;
  font-size: 11px;
  font-weight: 800;
}

/* 挑战卡片 */
.battle-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.battle-card {
  padding: 20px 24px;
  border-radius: 20px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: linear-gradient(155deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.96));
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.battle-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.1);
}

.battle-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.status-tag {
  display: inline-block;
  padding: 3px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.tag-pending { background: #fef3c7; color: #92400e; }
.tag-accepted { background: #dbeafe; color: #1e40af; }
.tag-completed { background: #dcfce7; color: #166534; }
.tag-expired { background: #f1f5f9; color: #64748b; }
.tag-cancelled { background: #fee2e2; color: #991b1b; }

.battle-time {
  font-size: 12px;
  color: #94a3b8;
}

.battle-card__body {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.player-side {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.player-avatar {
  border: 2px solid #e2e8f0;
}

.player-left .player-avatar {
  border-color: rgba(59, 130, 246, 0.3);
}

.player-right .player-avatar {
  border-color: rgba(239, 68, 68, 0.3);
}

.player-avatar--empty {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  border: 2px dashed #cbd5e1;
  color: #94a3b8;
  font-size: 20px;
  font-weight: 800;
}

.player-name {
  font-size: 14px;
  font-weight: 700;
  color: #1e293b;
}

.empty-name {
  color: #94a3b8;
  font-weight: 400;
}

.player-score {
  font-size: 18px;
  font-weight: 900;
  color: #0f172a;
}

.vs-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.vs-mode {
  font-size: 11px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.vs-text {
  font-size: 28px;
  font-weight: 900;
  color: #ef4444;
  text-shadow: 0 2px 8px rgba(239, 68, 68, 0.2);
}

.vs-diff {
  font-size: 11px;
  color: #94a3b8;
}

.battle-card__footer {
  display: flex;
  justify-content: center;
  gap: 10px;
  padding-top: 4px;
}

.battle-skeleton {
  padding: 20px 0;
}

.battle-pagination {
  margin-top: 24px;
}

@media (max-width: 640px) {
  .battle-card__body {
    flex-direction: column;
  }
  .player-side {
    flex-direction: row;
    gap: 12px;
  }
}
</style>

<!-- 暗色主题 -->
<style lang="scss">
.dark, html.dark {
  .battle-page-title { color: var(--bs-text-primary); }
  .battle-page-desc { color: var(--bs-text-secondary); }
  .battle-tab {
    border-color: rgba(100, 116, 139, 0.3);
    background: rgba(20, 20, 24, 0.8);
    color: var(--bs-text-secondary);
  }
  .battle-tab.active {
    background: linear-gradient(135deg, #dc2626, #991b1b);
    border-color: #ef4444;
    color: #fff7f7;
  }
  .battle-card {
    background: linear-gradient(155deg, rgba(14, 14, 18, 0.96), rgba(24, 10, 14, 0.94));
    border-color: rgba(248, 113, 113, 0.18);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
  }
  .battle-card:hover {
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.36);
  }
  .player-name { color: var(--bs-text-primary); }
  .player-score { color: #f8fafc; }
  .vs-mode { color: #fca5a5; }
  .vs-text { color: #f87171; text-shadow: 0 2px 8px rgba(248, 113, 113, 0.3); }
  .battle-time { color: var(--bs-text-tertiary); }
}
</style>
