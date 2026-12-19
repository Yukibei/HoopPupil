/**
 * Agent 任务进度指示器
 *
 * 在悬浮窗或主聊天页中展示当前 agent 任务的执行状态，
 * 包括状态点、状态文字、当前页面名称和动作计数。
 * 当 taskMemoryState.runId 不为空时自动显示。
 */
<template>
  <transition name="ai-task-slide">
    <div v-if="isActive" class="ai-task-progress" :class="{ 'is-dark': isDark }">
      <div class="task-progress-bar">
        <span class="task-progress-dot" :class="statusClass" />
        <span class="task-progress-label">{{ statusLabel }}</span>
        <span v-if="currentPage" class="task-progress-page">{{ currentPage }}</span>
        <span v-if="actionCount > 0" class="task-progress-count">{{ actionCount }} 步</span>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { computed } from 'vue'
import { taskMemoryState } from '@/components/ai-agent/support/agentTaskMemory'

defineProps({
  isDark: { type: Boolean, default: false }
})

/** 页面 key 到中文名称的映射 */
const PAGE_NAMES = {
  'reid-image-search': '图片检索',
  'reid-video-search': '视频检索',
  'shot-chart': '投篮热图',
  'pose-match': '动作匹配',
  'shooting-lab': '投篮实验室',
  'home-index': '首页'
}

/** 任务是否正在执行（runId 不为空） */
const isActive = computed(() => Boolean(taskMemoryState.runId))

/** 当前页面中文名称 */
const currentPage = computed(() => {
  const key = taskMemoryState.currentPageKey
  if (!key) return ''
  return PAGE_NAMES[key] || key
})

/** 最近一次 action 的状态 */
const lastStatus = computed(() => {
  const result = taskMemoryState.lastActionResult
  if (!result) return 'running'
  return result.status || 'running'
})

/** 状态文字 */
const statusLabel = computed(() => {
  const map = {
    running: '执行中',
    streaming: '执行中',
    ok: '已完成',
    done: '已完成',
    failed: '失败',
    error: '失败'
  }
  return map[lastStatus.value] || '执行中'
})

/** 状态点颜色类名 */
const statusClass = computed(() => {
  const s = lastStatus.value
  if (s === 'failed' || s === 'error') return 'dot-failed'
  if (s === 'ok' || s === 'done') return 'dot-ok'
  return 'dot-running'
})

/** 已执行动作计数 */
const actionCount = computed(() => taskMemoryState.actionLog?.length || 0)
</script>

<style scoped>
/* ---- 容器 ---- */
.ai-task-progress {
  width: 100%;
  padding: 0 4px;
}

.task-progress-bar {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 30px;
  padding: 0 12px;
  border-radius: 15px;
  background: rgba(241, 245, 249, 0.88);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  font-size: 11px;
  line-height: 1;
  color: #475569;
  overflow: hidden;
  white-space: nowrap;
}

/* ---- 状态圆点 ---- */
.task-progress-dot {
  width: 7px;
  height: 7px;
  flex: 0 0 7px;
  border-radius: 50%;
  transition: background 0.25s ease;
}

.dot-running {
  background: #3b82f6;
  box-shadow: 0 0 6px rgba(59, 130, 246, 0.5);
  animation: dot-pulse 1.4s ease-in-out infinite;
}

.dot-ok {
  background: #22c55e;
  box-shadow: 0 0 5px rgba(34, 197, 94, 0.4);
}

.dot-failed {
  background: #ef4444;
  box-shadow: 0 0 5px rgba(239, 68, 68, 0.45);
}

@keyframes dot-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.55; transform: scale(0.82); }
}

/* ---- 文字区 ---- */
.task-progress-label {
  font-weight: 600;
  color: #334155;
  flex: 0 0 auto;
}

.task-progress-page {
  color: #64748b;
  flex: 0 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
}

.task-progress-page::before {
  content: '\00b7';
  margin-right: 6px;
  color: #94a3b8;
}

.task-progress-count {
  margin-left: auto;
  flex: 0 0 auto;
  padding: 1px 6px;
  border-radius: 8px;
  background: rgba(148, 163, 184, 0.16);
  color: #64748b;
  font-size: 10px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

/* ---- 深色主题 ---- */
.ai-task-progress.is-dark .task-progress-bar {
  background: rgba(24, 24, 28, 0.92);
  color: #a1a1aa;
}

.ai-task-progress.is-dark .task-progress-label {
  color: #e4e4e7;
}

.ai-task-progress.is-dark .task-progress-page {
  color: #a1a1aa;
}

.ai-task-progress.is-dark .task-progress-page::before {
  color: #52525b;
}

.ai-task-progress.is-dark .task-progress-count {
  background: rgba(63, 63, 70, 0.6);
  color: #a1a1aa;
}

.ai-task-progress.is-dark .dot-running {
  background: #60a5fa;
  box-shadow: 0 0 6px rgba(96, 165, 250, 0.45);
}

.ai-task-progress.is-dark .dot-ok {
  background: #4ade80;
  box-shadow: 0 0 5px rgba(74, 222, 128, 0.35);
}

.ai-task-progress.is-dark .dot-failed {
  background: #f87171;
  box-shadow: 0 0 5px rgba(248, 113, 113, 0.4);
}

/* ---- 过渡动画: slide-down + fade ---- */
.ai-task-slide-enter-active,
.ai-task-slide-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease, max-height 0.22s ease;
  max-height: 36px;
  overflow: hidden;
}

.ai-task-slide-enter-from,
.ai-task-slide-leave-to {
  opacity: 0;
  transform: translateY(-6px);
  max-height: 0;
}
</style>
