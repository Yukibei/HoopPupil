/**
 * 阶段卡 — 展示 agent 工作流中的步骤状态
 *
 * 垂直步骤条组件，在聊天消息流中紧凑呈现多步骤执行进度。
 * 每个步骤含圆点 + 连线 + 标签，支持四种状态和深浅主题。
 */
<template>
  <transition name="ai-step-appear">
    <div class="ai-step-card" :class="{ 'is-dark': isDark }">
      <ol class="step-list">
        <li
          v-for="(step, idx) in normalizedSteps"
          :key="idx"
          class="step-item"
          :class="[`is-${step.status}`]"
        >
          <!-- 连线（首个步骤不画上方连线） -->
          <span v-if="idx > 0" class="step-line" :class="lineClass(idx)" />

          <!-- 圆点指示器 -->
          <span class="step-dot">
            <!-- done: 勾号 -->
            <svg v-if="step.status === 'done'" class="step-icon" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <!-- failed: 叉号 -->
            <svg v-else-if="step.status === 'failed'" class="step-icon" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M3.5 3.5l5 5M8.5 3.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
            </svg>
          </span>

          <!-- 步骤标签 -->
          <span class="step-label">{{ step.label }}</span>
        </li>
      </ol>
    </div>
  </transition>
</template>

<script setup>
import { computed } from 'vue'

const STATUS_ORDER = ['pending', 'running', 'done', 'failed']

const props = defineProps({
  /** 深色主题 */
  isDark: { type: Boolean, default: false },
  /** 步骤列表 */
  steps: {
    type: Array,
    default: () => []
  },
  /** 当前步骤索引（0-based），会覆盖 steps 中未设置的 status */
  currentStep: { type: Number, default: -1 }
})

/**
 * 根据 currentStep 自动推断未显式设定状态的步骤：
 * - idx < currentStep => done
 * - idx === currentStep => running
 * - idx > currentStep => pending
 * 如果步骤自身已有 status 且为 failed，保留 failed 不覆盖。
 */
const normalizedSteps = computed(() => {
  return props.steps.map((step, idx) => {
    if (step.status === 'failed') {
      return { label: step.label, status: 'failed' }
    }
    if (props.currentStep < 0) {
      const status = STATUS_ORDER.includes(step.status) ? step.status : 'pending'
      return { label: step.label, status }
    }
    let status
    if (idx < props.currentStep) {
      status = 'done'
    } else if (idx === props.currentStep) {
      status = 'running'
    } else {
      status = 'pending'
    }
    return { label: step.label, status }
  })
})

/**
 * 连线颜色：如果当前步骤及上一步都已完成/运行中，连线着色
 */
function lineClass(idx) {
  const prev = normalizedSteps.value[idx - 1]
  const cur = normalizedSteps.value[idx]
  if (!prev) return ''
  const activePrev = prev.status === 'done' || prev.status === 'running'
  const activeCur = cur.status === 'done' || cur.status === 'running' || cur.status === 'failed'
  return activePrev && activeCur ? 'line-active' : ''
}
</script>

<style scoped>
/* ---- 卡片容器 ---- */
.ai-step-card {
  max-width: min(88%, 316px);
  padding: 12px 14px;
  border-radius: 16px;
  background: rgba(248, 250, 252, 0.92);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.06);
}

/* ---- 步骤列表 ---- */
.step-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

/* ---- 单个步骤 ---- */
.step-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 0;
}

/* ---- 连线 ---- */
.step-line {
  position: absolute;
  left: 6px;
  bottom: calc(50% + 7px);
  width: 2px;
  height: calc(100% - 6px);
  background: rgba(148, 163, 184, 0.22);
  border-radius: 1px;
  pointer-events: none;
}

.step-line.line-active {
  background: rgba(59, 130, 246, 0.35);
}

/* ---- 圆点 ---- */
.step-dot {
  position: relative;
  z-index: 1;
  width: 14px;
  height: 14px;
  flex: 0 0 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: background 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;
}

/* pending: 灰色空心圆 */
.is-pending .step-dot {
  background: transparent;
  border: 2px solid #cbd5e1;
}

/* running: 蓝色实心 + 脉动 */
.is-running .step-dot {
  background: #3b82f6;
  border: 2px solid #3b82f6;
  box-shadow: 0 0 8px rgba(59, 130, 246, 0.45);
  animation: step-dot-pulse 1.4s ease-in-out infinite;
}

/* done: 绿色实心 + 勾号 */
.is-done .step-dot {
  background: #22c55e;
  border: 2px solid #22c55e;
  box-shadow: 0 0 5px rgba(34, 197, 94, 0.35);
  color: #fff;
}

/* failed: 红色实心 + 叉号 */
.is-failed .step-dot {
  background: #ef4444;
  border: 2px solid #ef4444;
  box-shadow: 0 0 5px rgba(239, 68, 68, 0.4);
  color: #fff;
}

.step-icon {
  width: 10px;
  height: 10px;
}

@keyframes step-dot-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.55; transform: scale(0.82); }
}

/* ---- 标签 ---- */
.step-label {
  font-size: 12px;
  line-height: 1.5;
  color: #334155;
  word-break: break-word;
}

.is-pending .step-label {
  color: #94a3b8;
}

.is-running .step-label {
  color: #1d4ed8;
  font-weight: 600;
}

.is-done .step-label {
  color: #334155;
}

.is-failed .step-label {
  color: #dc2626;
  font-weight: 600;
}

/* ---- 深色主题 ---- */
.ai-step-card.is-dark {
  background: rgba(18, 18, 22, 0.96);
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.3);
}

.ai-step-card.is-dark .step-line {
  background: rgba(63, 63, 70, 0.45);
}

.ai-step-card.is-dark .step-line.line-active {
  background: rgba(96, 165, 250, 0.35);
}

.ai-step-card.is-dark .is-pending .step-dot {
  border-color: #52525b;
}

.ai-step-card.is-dark .is-running .step-dot {
  background: #60a5fa;
  border-color: #60a5fa;
  box-shadow: 0 0 8px rgba(96, 165, 250, 0.4);
}

.ai-step-card.is-dark .is-done .step-dot {
  background: #4ade80;
  border-color: #4ade80;
  box-shadow: 0 0 5px rgba(74, 222, 128, 0.3);
}

.ai-step-card.is-dark .is-failed .step-dot {
  background: #f87171;
  border-color: #f87171;
  box-shadow: 0 0 5px rgba(248, 113, 113, 0.35);
}

.ai-step-card.is-dark .step-label {
  color: #d4d4d8;
}

.ai-step-card.is-dark .is-pending .step-label {
  color: #71717a;
}

.ai-step-card.is-dark .is-running .step-label {
  color: #93c5fd;
}

.ai-step-card.is-dark .is-done .step-label {
  color: #d4d4d8;
}

.ai-step-card.is-dark .is-failed .step-label {
  color: #fca5a5;
}

/* ---- 出场动画: fade + scale ---- */
.ai-step-appear-enter-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.ai-step-appear-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.ai-step-appear-enter-from,
.ai-step-appear-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
</style>
