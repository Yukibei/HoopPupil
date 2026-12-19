<template>
  <div class="feature-page achievements-page" :class="{ 'is-dark': isDark }">
    <!-- 页面头部 -->
    <div class="feature-page-header achievements-header">
      <div class="achievements-header__title">
        <div class="achievements-header__copy">
          <ReidAnimatedTitle text="训练成就" tag="h1" size="2.5rem" tracking="0.04em" />
          <p class="achievements-header__desc">每一枚徽章，都是你挥洒汗水的证明。</p>
        </div>
        <div class="achievements-header__actions">
          <el-button round @click="$router.back()">
            <el-icon><ArrowLeft /></el-icon>
            返回训练
          </el-button>
        </div>
      </div>
    </div>

    <div class="achievements-content" :class="{ 'is-loading': loading }">
      <div v-if="loading" class="ach-status">正在同步成就墙...</div>
      <div v-else-if="loadError" class="ach-status ach-status--error">{{ loadError }}</div>

      <!-- ============ 总进度条 ============ -->
      <section class="ach-overview">
        <div class="ach-overview__card">
          <div class="ach-overview__left">
            <p class="ach-overview__eyebrow">ACHIEVEMENT WALL</p>
            <div class="ach-overview__stats">
              <span class="ach-overview__unlocked">{{ unlockedCount }}</span>
              <span class="ach-overview__sep">/</span>
              <span class="ach-overview__total">{{ totalCount }}</span>
            </div>
            <p class="ach-overview__hint">已解锁</p>
          </div>
          <div class="ach-overview__right">
            <div class="ach-progress-bar">
              <div
                class="ach-progress-fill"
                :style="{ width: `${progressPercent}%` }"
              ></div>
            </div>
            <span class="ach-progress-text">{{ progressPercent }}%</span>
          </div>
        </div>
      </section>

      <!-- ============ 分类成就展示 ============ -->
      <section
        v-for="category in achievementCategories"
        :key="category.key"
        class="ach-category"
      >
        <div class="ach-category__header">
          <span class="ach-category__icon">{{ category.icon }}</span>
          <h3 class="ach-category__title">{{ category.title }}</h3>
          <span class="ach-category__count">
            {{ getCategoryUnlocked(category.key) }}/{{ category.items.length }}
          </span>
        </div>
        <div class="ach-grid">
          <div
            v-for="ach in category.items"
            :key="ach.id"
            class="ach-badge"
            :class="{
              'ach-badge--locked': !ach.unlocked,
              'ach-badge--new': ach.isNew
            }"
            @mouseenter="hoveredAch = ach.id"
            @mouseleave="hoveredAch = null"
          >
            <!-- 发光环 (新解锁) -->
            <div class="ach-badge__glow" v-if="ach.isNew"></div>

            <!-- 图标区 -->
            <div class="ach-badge__icon" :class="{ 'ach-badge__icon--locked': !ach.unlocked }">
              <span class="ach-badge__emoji">{{ ach.icon }}</span>
              <!-- 锁定遮罩 -->
              <div class="ach-badge__lock" v-if="!ach.unlocked">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              </div>
            </div>

            <!-- 名称 -->
            <div class="ach-badge__name">{{ ach.name }}</div>

            <!-- 状态: 已解锁显示日期, 未解锁显示进度 -->
            <div class="ach-badge__status" v-if="ach.unlocked">
              <span class="ach-badge__check">&#x2714;</span>
              <span class="ach-badge__date">{{ ach.unlockedDate || '已解锁' }}</span>
            </div>
            <div class="ach-badge__progress" v-else-if="ach.current !== undefined">
              <div class="ach-mini-progress">
                <div
                  class="ach-mini-progress__fill"
                  :style="{ width: `${Math.min(100, (ach.current / ach.target) * 100)}%` }"
                ></div>
              </div>
              <span class="ach-badge__progress-text">{{ ach.current }}/{{ ach.target }}</span>
            </div>

            <!-- Hover 浮层: 完整描述 -->
            <transition name="ach-tooltip">
              <div class="ach-badge__tooltip" v-if="hoveredAch === ach.id">
                <strong>{{ ach.name }}</strong>
                <p>{{ ach.description }}</p>
                <p v-if="ach.unlocked && ach.unlockedDate" class="tooltip-date">
                  {{ ach.unlockedDate }} 解锁
                </p>
              </div>
            </transition>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup name="TrainingAchievements">
/**
 * 训练成就徽章墙
 *
 * 成就按分类展示: 训练里程碑 / 连续坚持 / 投篮专属 / 连击 / 称号 / 多模式
 * 已解锁: 正常颜色 + 日期 / 未解锁: 灰度 + 进度条
 * 新解锁: CSS 发光动画
 *
 * 数据来源: localStorage (trainingRecords) + TODO: 后端 API getAchievements()
 */
import { computed, onMounted, ref } from 'vue'
import { ArrowLeft } from '@element-plus/icons-vue'
import { getAchievements } from '@/api/training'
import { ElMessage } from '@/utils/element-message'
import useSettingsStore from '@/store/modules/settings'
import ReidAnimatedTitle from '@/views/reid/components/ReidAnimatedTitle.vue'
import {
  buildAchievementCategories,
  consumeLatestUnlockedAchievementKeys,
  countUnlockedAchievements,
  getTotalAchievementCount,
} from './achievementCatalog.js'

const settingsStore = useSettingsStore()
const isDark = computed(() => settingsStore.sideTheme === 'theme-dark' || settingsStore.isDark)
const hoveredAch = ref(null)
const loading = ref(false)
const loadError = ref('')
const achievements = ref([])
const latestUnlockedKeys = ref(consumeLatestUnlockedAchievementKeys())

async function loadAchievementWall() {
  loading.value = true
  loadError.value = ''

  try {
    const response = await getAchievements()
    achievements.value = Array.isArray(response?.data) ? response.data : []
  } catch (error) {
    achievements.value = []
    loadError.value = '\u6210\u5c31\u6570\u636e\u540c\u6b65\u5931\u8d25\uff0c\u5f53\u524d\u4ec5\u663e\u793a\u6210\u5c31\u76ee\u5f55\u3002'
    ElMessage.error(error?.message || '\u6210\u5c31\u6570\u636e\u540c\u6b65\u5931\u8d25')
    /*
    loadError.value = '成就数据同步失败，当前仅显示成就目录。'
    ElMessage.error(error?.message || '成就数据同步失败')
    loadError.value = '成就数据同步失败，当前仅显示成就目录。'
    ElMessage.error(error?.message || '成就数据同步失败')
    */
  } finally {
    loading.value = false
  }
}

const achievementCategories = computed(() =>
  buildAchievementCategories(achievements.value, latestUnlockedKeys.value),
)

const totalCount = computed(() => getTotalAchievementCount())
const unlockedCount = computed(() => countUnlockedAchievements(achievementCategories.value))
const progressPercent = computed(() => {
  if (totalCount.value === 0) return 0
  return Math.round((unlockedCount.value / totalCount.value) * 100)
})

function getCategoryUnlocked(key) {
  const cat = achievementCategories.value.find(c => c.key === key)
  return cat ? cat.items.filter(a => a.unlocked).length : 0
}

// ─── 生命周期 ─────────────────────────────────────────────
onMounted(() => {
  loadAchievementWall()
})
</script>

<style scoped lang="scss">
/* ================================================================
   成就墙 — 亮色主题 (默认)
   ================================================================ */

.achievements-page {
  min-height: 100vh;
  padding-bottom: 60px;
}

.achievements-header {
  margin-bottom: 30px;
}

.achievements-header__title {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
}

.achievements-header__copy {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 14px;
}

.achievements-header__desc {
  max-width: 720px;
  margin: 0;
  font-size: 14px;
  line-height: 1.75;
  color: #64748b;
}

.achievements-header__actions :deep(.el-button) {
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  background: rgba(255, 255, 255, 0.9);
  color: #475569;
  font-weight: 700;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.06);
}

.achievements-content {
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
}

.achievements-content.is-loading {
  pointer-events: none;
}

.ach-status {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 52px;
  margin-bottom: 20px;
  padding: 14px 18px;
  border-radius: 18px;
  border: 1px solid rgba(37, 99, 235, 0.12);
  background: rgba(239, 246, 255, 0.9);
  color: #1d4ed8;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.ach-status--error {
  border-color: rgba(239, 68, 68, 0.14);
  background: rgba(254, 242, 242, 0.92);
  color: #b91c1c;
}

/* ================================================================
   总进度概览
   ================================================================ */
.ach-overview__card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 32px;
  padding: 32px 38px;
  border-radius: 30px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: linear-gradient(155deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.94));
  box-shadow:
    0 24px 50px rgba(15, 23, 42, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(14px);
  margin-bottom: 36px;
}

.ach-overview__eyebrow {
  margin: 0 0 10px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.24em;
  color: rgba(37, 99, 235, 0.84);
}

.ach-overview__stats {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.ach-overview__unlocked {
  font-size: 48px;
  font-weight: 900;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
}

.ach-overview__sep {
  font-size: 28px;
  font-weight: 700;
  color: #94a3b8;
}

.ach-overview__total {
  font-size: 28px;
  font-weight: 700;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}

.ach-overview__hint {
  margin: 4px 0 0;
  font-size: 13px;
  font-weight: 700;
  color: #64748b;
}

.ach-overview__right {
  flex: 1;
  max-width: 480px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.ach-progress-bar {
  flex: 1;
  height: 14px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.14);
  overflow: hidden;
}

.ach-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #2563eb, #3b82f6);
  transition: width 0.8s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 0 14px rgba(37, 99, 235, 0.3);
}

.ach-progress-text {
  font-size: 18px;
  font-weight: 900;
  color: #2563eb;
  min-width: 50px;
  text-align: right;
}

/* ================================================================
   分类区块
   ================================================================ */
.ach-category {
  margin-bottom: 36px;
}

.ach-category__header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
}

.ach-category__icon {
  font-size: 22px;
}

.ach-category__title {
  margin: 0;
  font-size: 18px;
  font-weight: 900;
  color: #0f172a;
}

.ach-category__count {
  font-size: 13px;
  font-weight: 700;
  color: #94a3b8;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.1);
}

/* ================================================================
   成就徽章卡片网格
   ================================================================ */
.ach-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 18px;
}

.ach-badge {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 24px 16px 20px;
  border-radius: 24px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.96));
  box-shadow:
    0 12px 28px rgba(15, 23, 42, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(14px);
  cursor: default;
  transition: transform 0.22s ease, box-shadow 0.22s ease;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 18px 36px rgba(15, 23, 42, 0.1);
  }
}

/* 锁定状态 */
.ach-badge--locked {
  .ach-badge__emoji { filter: grayscale(1) opacity(0.4); }
  .ach-badge__name { color: #94a3b8; }
}

/* 新解锁发光效果 */
.ach-badge--new {
  border-color: rgba(37, 99, 235, 0.36);
  box-shadow:
    0 12px 28px rgba(37, 99, 235, 0.14),
    0 0 20px rgba(37, 99, 235, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
}

.ach-badge__glow {
  position: absolute;
  inset: -2px;
  border-radius: 26px;
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.3), rgba(59, 130, 246, 0.1), rgba(37, 99, 235, 0.3));
  background-size: 200% 200%;
  animation: badge-glow 2.4s ease-in-out infinite;
  pointer-events: none;
  z-index: 0;
}

@keyframes badge-glow {
  0%, 100% { opacity: 0.6; background-position: 0% 50%; }
  50% { opacity: 1; background-position: 100% 50%; }
}

/* 图标容器 */
.ach-badge__icon {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.14);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.92),
    0 8px 18px rgba(15, 23, 42, 0.06);

  &--locked {
    background: rgba(241, 245, 249, 0.8);
    box-shadow: none;
  }
}

.ach-badge__emoji {
  font-size: 32px;
  transition: filter 0.3s ease;
}

.ach-badge__lock {
  position: absolute;
  right: -4px;
  bottom: -4px;
  width: 22px;
  height: 22px;
  border-radius: 8px;
  background: #e2e8f0;
  border: 2px solid #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;

  svg {
    width: 12px;
    height: 12px;
    color: #94a3b8;
  }
}

.ach-badge__name {
  position: relative;
  z-index: 1;
  font-size: 14px;
  font-weight: 800;
  color: #0f172a;
  text-align: center;
  line-height: 1.2;
}

/* 已解锁状态 */
.ach-badge__status {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
}

.ach-badge__check {
  color: #22c55e;
  font-weight: 700;
}

.ach-badge__date {
  color: #64748b;
  font-weight: 600;
}

/* 未解锁进度 */
.ach-badge__progress {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 100%;
  padding: 0 8px;
}

.ach-mini-progress {
  width: 100%;
  height: 5px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.14);
  overflow: hidden;
}

.ach-mini-progress__fill {
  height: 100%;
  border-radius: 999px;
  background: #94a3b8;
  transition: width 0.6s ease;
}

.ach-badge__progress-text {
  font-size: 11px;
  font-weight: 700;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}

/* Tooltip 浮层 */
.ach-badge__tooltip {
  position: absolute;
  bottom: calc(100% + 10px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 20;
  min-width: 200px;
  max-width: 260px;
  padding: 14px 16px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(148, 163, 184, 0.18);
  box-shadow: 0 16px 40px rgba(15, 23, 42, 0.14);
  backdrop-filter: blur(14px);
  pointer-events: none;

  strong {
    display: block;
    font-size: 14px;
    font-weight: 800;
    color: #0f172a;
    margin-bottom: 6px;
  }

  p {
    margin: 0;
    font-size: 12px;
    line-height: 1.65;
    color: #64748b;
  }

  .tooltip-date {
    margin-top: 6px;
    font-size: 11px;
    color: #22c55e;
    font-weight: 700;
  }
}

/* Tooltip 动画 */
.ach-tooltip-enter-active,
.ach-tooltip-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.ach-tooltip-enter-from,
.ach-tooltip-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(6px);
}

/* ================================================================
   响应式布局
   ================================================================ */
@media (max-width: 900px) {
  .ach-overview__card {
    flex-direction: column;
    text-align: center;
  }
  .ach-overview__right {
    max-width: 100%;
    width: 100%;
  }
}

@media (max-width: 768px) {
  .achievements-header__title {
    flex-direction: column;
  }
  .ach-grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 14px;
  }
  .ach-badge {
    padding: 18px 12px 16px;
  }
  .ach-badge__icon {
    width: 52px;
    height: 52px;
    border-radius: 18px;
  }
  .ach-badge__emoji {
    font-size: 26px;
  }
}

@media (max-width: 480px) {
  .ach-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
}
</style>

<!-- 暗色主题覆盖 -->
<style lang="scss">
.dark, html.dark {
  /* 页面背景 */
  .achievements-page { background: var(--bs-bg-darkest) !important; }
  .achievements-page .achievements-header__desc {
    color: var(--bs-text-secondary) !important;
  }

  /* 总进度卡片 */
  .achievements-page .ach-overview__card {
    background:
      radial-gradient(circle at top right, rgba(248, 113, 113, 0.12), transparent 30%),
      linear-gradient(155deg, rgba(10, 10, 12, 0.98), rgba(22, 8, 10, 0.96)) !important;
    border-color: rgba(153, 27, 27, 0.3) !important;
    box-shadow:
      0 24px 50px rgba(0, 0, 0, 0.38),
      inset 0 1px 0 rgba(255, 255, 255, 0.04),
      inset 0 -20px 36px rgba(127, 29, 29, 0.12) !important;
  }
  .achievements-page .ach-overview__eyebrow {
    color: #fca5a5 !important;
  }
  .achievements-page .ach-overview__unlocked { color: #fff7f7 !important; }
  .achievements-page .ach-overview__sep,
  .achievements-page .ach-overview__total { color: rgba(252, 165, 165, 0.5) !important; }
  .achievements-page .ach-overview__hint { color: rgba(254, 226, 226, 0.64) !important; }
  .achievements-page .ach-progress-bar {
    background: rgba(127, 29, 29, 0.22) !important;
  }
  .achievements-page .ach-progress-fill {
    background: linear-gradient(90deg, #ef4444, #f87171) !important;
    box-shadow: 0 0 14px rgba(239, 68, 68, 0.34) !important;
  }
  .achievements-page .ach-progress-text { color: #f87171 !important; }

  /* 分类标题 */
  .achievements-page .ach-category__title { color: #fff7f7 !important; }
  .achievements-page .ach-category__count {
    color: rgba(252, 165, 165, 0.64) !important;
    background: rgba(127, 29, 29, 0.16) !important;
  }

  /* 徽章卡片 */
  .achievements-page .ach-badge {
    background:
      radial-gradient(circle at top right, rgba(248, 113, 113, 0.08), transparent 34%),
      linear-gradient(160deg, rgba(14, 14, 18, 0.96), rgba(28, 10, 14, 0.94)) !important;
    border-color: rgba(248, 113, 113, 0.16) !important;
    box-shadow:
      0 12px 28px rgba(0, 0, 0, 0.24),
      inset 0 1px 0 rgba(255, 255, 255, 0.04) !important;
  }
  .achievements-page .ach-badge:hover {
    box-shadow:
      0 18px 36px rgba(0, 0, 0, 0.32),
      inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
  }
  .achievements-page .ach-badge--new {
    border-color: rgba(248, 113, 113, 0.38) !important;
    box-shadow:
      0 12px 28px rgba(127, 29, 29, 0.2),
      0 0 20px rgba(248, 113, 113, 0.14),
      inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
  }
  .achievements-page .ach-badge__glow {
    background: linear-gradient(135deg, rgba(248, 113, 113, 0.3), rgba(239, 68, 68, 0.08), rgba(248, 113, 113, 0.3)) !important;
  }
  .achievements-page .ach-badge__icon {
    background: linear-gradient(145deg, rgba(52, 16, 20, 0.92), rgba(18, 18, 22, 0.98)) !important;
    border-color: rgba(248, 113, 113, 0.18) !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.06),
      0 8px 18px rgba(127, 29, 29, 0.16) !important;
  }
  .achievements-page .ach-badge__icon--locked {
    background: rgba(18, 18, 22, 0.6) !important;
    box-shadow: none !important;
  }
  .achievements-page .ach-badge__lock {
    background: rgba(30, 30, 38, 0.92) !important;
    border-color: rgba(248, 113, 113, 0.16) !important;
    svg { color: rgba(252, 165, 165, 0.4) !important; }
  }
  .achievements-page .ach-badge__name { color: #fff7f7 !important; }
  .achievements-page .ach-badge--locked .ach-badge__name {
    color: rgba(252, 165, 165, 0.4) !important;
  }
  .achievements-page .ach-badge__date { color: rgba(254, 226, 226, 0.56) !important; }
  .achievements-page .ach-badge__check { color: #4ade80 !important; }
  .achievements-page .ach-mini-progress {
    background: rgba(127, 29, 29, 0.2) !important;
  }
  .achievements-page .ach-mini-progress__fill {
    background: rgba(252, 165, 165, 0.5) !important;
  }
  .achievements-page .ach-badge__progress-text {
    color: rgba(252, 165, 165, 0.5) !important;
  }

  /* Tooltip */
  .achievements-page .ach-badge__tooltip {
    background: rgba(12, 12, 16, 0.98) !important;
    border-color: rgba(248, 113, 113, 0.22) !important;
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.42) !important;

    strong { color: #fff7f7 !important; }
    p { color: rgba(254, 226, 226, 0.68) !important; }
    .tooltip-date { color: #4ade80 !important; }
  }

  /* 返回按钮 */
  .achievements-page .achievements-header__actions .el-button {
    background: rgba(18, 18, 22, 0.84) !important;
    color: #fecaca !important;
    border-color: rgba(248, 113, 113, 0.22) !important;
    box-shadow: 0 8px 18px rgba(0, 0, 0, 0.24) !important;
  }
}
</style>
