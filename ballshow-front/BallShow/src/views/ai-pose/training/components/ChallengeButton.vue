<template>
  <!-- 发起挑战按钮 + 弹窗 -->
  <span class="challenge-btn-wrapper">
    <el-button class="challenge-btn" round @click="openDialog">
      <span class="challenge-btn__icon">&#x2694;</span>
      发起挑战
    </el-button>

    <!-- 挑战配置弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      title="发起训练挑战"
      width="400"
      center
      append-to-body
      :close-on-click-modal="false"
    >
      <div class="challenge-dialog-body">
        <div class="challenge-mode-badge">
          <span class="badge-label">训练模式</span>
          <span class="badge-value">{{ modeLabel }}</span>
          <span class="badge-diff">难度 {{ difficulty }}</span>
        </div>

        <div class="challenge-score-preview">
          <div class="score-item">
            <span class="score-num">{{ score }}</span>
            <span class="score-label">你的得分</span>
          </div>
          <div class="score-item">
            <span class="score-num">{{ accuracy }}%</span>
            <span class="score-label">准确率</span>
          </div>
          <div class="score-item">
            <span class="score-num">{{ maxCombo }}</span>
            <span class="score-label">最高连击</span>
          </div>
        </div>

        <el-divider />

        <!-- 挑战类型选择 -->
        <div class="challenge-type-group">
          <div
            class="type-card"
            :class="{ active: challengeType === 'open' }"
            @click="challengeType = 'open'"
          >
            <span class="type-icon">&#x1F30D;</span>
            <div class="type-info">
              <strong>公开挑战</strong>
              <p>任何人都可以接受</p>
            </div>
          </div>
          <div
            class="type-card"
            :class="{ active: challengeType === 'friend' }"
            @click="challengeType = 'friend'"
          >
            <span class="type-icon">&#x1F464;</span>
            <div class="type-info">
              <strong>指定好友</strong>
              <p>输入用户ID挑战</p>
            </div>
          </div>
        </div>

        <!-- 好友ID输入 -->
        <div v-if="challengeType === 'friend'" class="friend-input">
          <el-input
            v-model="friendId"
            placeholder="输入对方用户ID"
            clearable
            type="number"
          >
            <template #prepend>用户ID</template>
          </el-input>
        </div>
      </div>

      <template #footer>
        <el-button round @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" round :loading="submitting" @click="handleSubmit">
          {{ submitting ? '发送中...' : '确认发起' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 成功提示弹窗 -->
    <el-dialog
      v-model="successVisible"
      title="挑战已发送"
      width="340"
      center
      append-to-body
    >
      <div class="success-body">
        <div class="success-icon">&#x2694;</div>
        <p class="success-text">挑战已成功发出！等待对方应战。</p>
        <p class="success-hint">挑战将在 48 小时后过期</p>
      </div>
      <template #footer>
        <el-button round @click="successVisible = false">知道了</el-button>
        <el-button type="primary" round @click="goToBattleList">查看我的挑战</el-button>
      </template>
    </el-dialog>
  </span>
</template>

<script setup>
/**
 * ChallengeButton - 训练结束弹窗中的"发起挑战"按钮
 *
 * Props:
 *   mode       - 训练模式
 *   difficulty - 难度等级
 *   score      - 本次得分
 *   accuracy   - 本次准确率
 *   maxCombo   - 本次最高连击
 *   recordId   - 本次训练记录ID
 */
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { createChallenge } from '@/api/training'
import { ElMessage } from 'element-plus'

const props = defineProps({
  mode: { type: String, required: true },
  difficulty: { type: Number, default: 1 },
  score: { type: Number, default: 0 },
  accuracy: { type: Number, default: 0 },
  maxCombo: { type: Number, default: 0 },
  recordId: { type: Number, default: null }
})

const router = useRouter()
const dialogVisible = ref(false)
const successVisible = ref(false)
const submitting = ref(false)
const challengeType = ref('open')
const friendId = ref('')

const MODE_LABELS = {
  dribble_touch: '运球触点',
  shooting_form: '投篮训练',
  defense_slide: '防守脚步',
  spot_shooting: '定点投篮',
  free_throw: '罚球练习',
  crossover_drill: '变向运球',
  free_practice: '自由练习'
}

const modeLabel = computed(() => MODE_LABELS[props.mode] || props.mode)

function openDialog() {
  challengeType.value = 'open'
  friendId.value = ''
  dialogVisible.value = true
}

async function handleSubmit() {
  if (!props.recordId) {
    ElMessage.warning('训练记录未保存，无法发起挑战')
    return
  }

  if (challengeType.value === 'friend' && !friendId.value) {
    ElMessage.warning('请输入对方用户ID')
    return
  }

  submitting.value = true
  try {
    const data = {
      mode: props.mode,
      difficulty: props.difficulty,
      recordId: props.recordId,
      challengedId: challengeType.value === 'friend' ? Number(friendId.value) : null
    }
    await createChallenge(data)
    dialogVisible.value = false
    successVisible.value = true
  } catch (err) {
    ElMessage.error(err.msg || '发起挑战失败')
  } finally {
    submitting.value = false
  }
}

function goToBattleList() {
  successVisible.value = false
  router.push({ name: 'TrainingBattle' })
}
</script>

<style scoped>
.challenge-btn-wrapper {
  display: inline-flex;
}

.challenge-btn {
  position: relative;
  overflow: hidden;
  border: 1px solid rgba(239, 68, 68, 0.3) !important;
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.08), rgba(239, 68, 68, 0.02)) !important;
  color: #ef4444 !important;
  font-weight: 700;
  transition: all 0.25s ease;
}

.challenge-btn:hover {
  border-color: rgba(239, 68, 68, 0.5) !important;
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.14), rgba(239, 68, 68, 0.06)) !important;
  transform: translateY(-1px);
  box-shadow: 0 8px 20px rgba(239, 68, 68, 0.18);
}

.challenge-btn__icon {
  margin-right: 4px;
  font-size: 16px;
}

.challenge-dialog-body {
  padding: 4px 0;
}

.challenge-mode-badge {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 12px;
  background: linear-gradient(135deg, #f0f9ff, #eff6ff);
  border: 1px solid rgba(59, 130, 246, 0.12);
  margin-bottom: 16px;
}

.badge-label {
  font-size: 12px;
  color: #94a3b8;
}

.badge-value {
  font-weight: 800;
  font-size: 15px;
  color: #1e293b;
}

.badge-diff {
  margin-left: auto;
  font-size: 12px;
  color: #64748b;
  padding: 2px 10px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.12);
}

.challenge-score-preview {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 8px;
}

.score-item {
  text-align: center;
  padding: 10px 6px;
  border-radius: 10px;
  background: #f8fafc;
}

.score-num {
  display: block;
  font-size: 22px;
  font-weight: 800;
  color: #1e293b;
}

.score-label {
  display: block;
  font-size: 11px;
  color: #94a3b8;
  margin-top: 2px;
}

.challenge-type-group {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 16px;
}

.type-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px;
  border-radius: 14px;
  border: 2px solid #e2e8f0;
  cursor: pointer;
  transition: all 0.2s ease;
}

.type-card:hover {
  border-color: #94a3b8;
}

.type-card.active {
  border-color: #2563eb;
  background: rgba(37, 99, 235, 0.04);
}

.type-icon {
  font-size: 24px;
  flex-shrink: 0;
}

.type-info strong {
  display: block;
  font-size: 13px;
  color: #1e293b;
}

.type-info p {
  margin: 2px 0 0;
  font-size: 11px;
  color: #94a3b8;
}

.friend-input {
  margin-top: 4px;
}

.success-body {
  text-align: center;
  padding: 10px 0;
}

.success-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.success-text {
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 6px;
}

.success-hint {
  font-size: 13px;
  color: #94a3b8;
  margin: 0;
}
</style>

<!-- 暗色主题 -->
<style lang="scss">
.dark, html.dark {
  .challenge-btn {
    border-color: rgba(248, 113, 113, 0.34) !important;
    background: linear-gradient(135deg, rgba(248, 113, 113, 0.1), rgba(127, 29, 29, 0.08)) !important;
    color: #fca5a5 !important;
  }
  .challenge-btn:hover {
    border-color: rgba(248, 113, 113, 0.5) !important;
    background: linear-gradient(135deg, rgba(248, 113, 113, 0.16), rgba(127, 29, 29, 0.12)) !important;
    box-shadow: 0 8px 20px rgba(127, 29, 29, 0.28);
  }
  .challenge-mode-badge {
    background: linear-gradient(135deg, rgba(30, 10, 14, 0.6), rgba(20, 20, 24, 0.8));
    border-color: rgba(248, 113, 113, 0.16);
  }
  .badge-value { color: #f8fafc; }
  .score-item { background: rgba(30, 30, 36, 0.6); }
  .score-num { color: #f8fafc; }
  .type-card { border-color: rgba(100, 116, 139, 0.3); }
  .type-card.active {
    border-color: #ef4444;
    background: rgba(239, 68, 68, 0.06);
  }
  .type-info strong { color: #f8fafc; }
  .success-text { color: #f8fafc; }
}
</style>
