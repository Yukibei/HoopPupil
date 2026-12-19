/**
 * 证据卡 — 展示 agent 动作执行后的结果证据
 *
 * 用于在聊天消息流中紧凑地呈现键值对形式的结构化数据，
 * 支持图标、高亮值和深浅主题切换。
 */
<template>
  <transition name="ai-evidence-appear">
    <div class="ai-evidence-card" :class="{ 'is-dark': isDark }">
      <div class="evidence-header">
        <svg
          v-if="iconPath"
          class="evidence-icon"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path :d="iconPath" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span class="evidence-title">{{ title }}</span>
      </div>
      <ul v-if="items.length" class="evidence-list">
        <li
          v-for="(item, idx) in items"
          :key="idx"
          class="evidence-item"
        >
          <span class="evidence-label">{{ item.label }}</span>
          <span
            class="evidence-value"
            :class="{ 'is-highlight': highlight && String(item.value) === String(highlight) }"
          >{{ item.value }}</span>
        </li>
      </ul>
      <p v-else class="evidence-empty">暂无数据</p>
    </div>
  </transition>
</template>

<script setup>
import { computed } from 'vue'

/**
 * 图标 name -> SVG path 映射
 * 每个 path 在 20x20 viewBox 内绘制
 */
const ICON_MAP = {
  /* 放大镜 */
  search: 'M9 3.5a5.5 5.5 0 1 0 0 11 9 3.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.08 3.08a.75.75 0 1 1-1.06 1.06l-3.08-3.08A7 7 0 0 1 2 9Z',
  /* 柱状图 */
  chart: 'M3 17V10h3v7H3Zm5.5 0V3h3v14h-3ZM14 17V8h3v9h-3Z',
  /* 报告 / 文件 */
  report: 'M6 2.5h5.5L15 6v11.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Zm5 0V6h3.5M8 10h4M8 13h4',
  /* 球员 */
  player: 'M10 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm-5 13a5 5 0 0 1 10 0'
}

const props = defineProps({
  /** 深色主题 */
  isDark: { type: Boolean, default: false },
  /** 卡片标题 */
  title: { type: String, default: '证据摘要' },
  /** 图标类型 */
  icon: {
    type: String,
    default: '',
    validator: (v) => v === '' || Object.keys(ICON_MAP).includes(v)
  },
  /** 键值对列表 */
  items: {
    type: Array,
    default: () => []
  },
  /** 需高亮的值（与 item.value 字符串比较） */
  highlight: { type: String, default: '' }
})

/** 根据 icon prop 获取对应 SVG path */
const iconPath = computed(() => ICON_MAP[props.icon] || '')
</script>

<style scoped>
/* ---- 卡片容器 ---- */
.ai-evidence-card {
  max-width: min(88%, 316px);
  padding: 10px 14px;
  border-radius: 16px;
  border-left: 3px solid #3b82f6;
  background: rgba(248, 250, 252, 0.92);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.06);
}

/* ---- 头部 ---- */
.evidence-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.evidence-icon {
  width: 16px;
  height: 16px;
  flex: 0 0 16px;
  color: #3b82f6;
}

.evidence-title {
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
  line-height: 1.3;
}

/* ---- 列表 ---- */
.evidence-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.evidence-item {
  display: flex;
  align-items: baseline;
  gap: 6px;
  padding: 3px 0;
  font-size: 12px;
  line-height: 1.5;
}

.evidence-item + .evidence-item {
  border-top: 1px solid rgba(148, 163, 184, 0.1);
}

.evidence-label {
  flex: 0 0 auto;
  color: #64748b;
  white-space: nowrap;
}

.evidence-label::after {
  content: ':';
  margin-right: 2px;
}

.evidence-value {
  flex: 1 1 auto;
  color: #334155;
  word-break: break-all;
  font-variant-numeric: tabular-nums;
}

.evidence-value.is-highlight {
  color: #2563eb;
  font-weight: 700;
  background: rgba(59, 130, 246, 0.08);
  padding: 0 4px;
  border-radius: 4px;
}

.evidence-empty {
  margin: 0;
  font-size: 12px;
  color: #94a3b8;
}

/* ---- 深色主题 ---- */
.ai-evidence-card.is-dark {
  background: rgba(18, 18, 22, 0.96);
  border-left-color: #60a5fa;
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.3);
}

.ai-evidence-card.is-dark .evidence-icon {
  color: #60a5fa;
}

.ai-evidence-card.is-dark .evidence-title {
  color: #f4f4f5;
}

.ai-evidence-card.is-dark .evidence-label {
  color: #a1a1aa;
}

.ai-evidence-card.is-dark .evidence-value {
  color: #d4d4d8;
}

.ai-evidence-card.is-dark .evidence-value.is-highlight {
  color: #93c5fd;
  background: rgba(96, 165, 250, 0.14);
}

.ai-evidence-card.is-dark .evidence-item + .evidence-item {
  border-top-color: rgba(63, 63, 70, 0.4);
}

.ai-evidence-card.is-dark .evidence-empty {
  color: #71717a;
}

/* ---- 出场动画: fade + scale ---- */
.ai-evidence-appear-enter-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.ai-evidence-appear-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.ai-evidence-appear-enter-from,
.ai-evidence-appear-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
</style>
