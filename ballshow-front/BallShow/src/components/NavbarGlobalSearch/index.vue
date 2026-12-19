<template>
  <div
    class="navbar-global-search"
    :class="{ 'is-active': dropdownVisible && options.length > 0 }"
  >
    <div class="brutalist-container">
      <input
        ref="inputRef"
        v-model="search"
        type="text"
        class="brutalist-input smooth-type"
        :placeholder="placeholderText"
        autocomplete="off"
        spellcheck="false"
        @input="handleInput"
        @focus="handleFocus"
        @blur="handleBlur"
        @keydown.enter.prevent="selectActiveResult"
        @keydown.up.prevent="navigateResult('up')"
        @keydown.down.prevent="navigateResult('down')"
        @keydown.esc.prevent="closeDropdown"
      />
      <label class="brutalist-label">全局搜索</label>
    </div>

    <div
      v-show="dropdownVisible && options.length > 0"
      class="brutalist-dropdown"
      @mousedown.prevent
    >
      <div
        v-for="(item, index) in options"
        :key="`${item.path}-${index}`"
        class="dropdown-item"
        :class="{ 'is-active': index === activeIndex }"
        @mouseenter="activeIndex = index"
        @mouseleave="activeIndex = -1"
        @click="change(item)"
      >
        <svg
          class="item-icon"
          viewBox="0 0 16 16"
          aria-hidden="true"
          focusable="false"
        >
          <rect x="3" y="3" width="10" height="10" fill="currentColor" />
        </svg>
        <div class="item-info">
          <div class="item-title">{{ item.title.join(' / ') }}</div>
          <div class="item-path">{{ item.path }}</div>
        </div>
        <svg-icon
          v-show="index === activeIndex"
          icon-class="enter"
          class="item-enter"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import Fuse from 'fuse.js'
import { ref, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useWorkspaceNavigation } from '@/workspace/navigation'

const placeholderText = '搜索菜单 / 输入关键词'

const search = ref('')
const options = ref([])
const { groups } = useWorkspaceNavigation()
const searchPool = computed(() => [
  { path: '/index', title: ['工作台'] },
  { path: '/apps', title: ['全部应用'] },
  { path: '/user/profile', title: ['个人中心'] },
  ...groups.value.flatMap(group => group.entries.map(entry => ({
    path: entry.path,
    title: [group.title, entry.title]
  })))
])
const activeIndex = ref(-1)
const dropdownVisible = ref(false)
const inputRef = ref(null)
const fuseInstance = ref(null)

const router = useRouter()
defineExpose({ focus: () => inputRef.value?.focus() })

function handleFocus() {
  dropdownVisible.value = true
  if (!search.value) {
    options.value = searchPool.value.slice(0, 8)
  }
}

function handleBlur() {
  // 留出点击下拉项的时机
  setTimeout(() => {
    dropdownVisible.value = false
    activeIndex.value = -1
  }, 160)
}

function closeDropdown() {
  dropdownVisible.value = false
  activeIndex.value = -1
  inputRef.value?.blur()
}

function handleInput() {
  activeIndex.value = -1
  const query = (search.value || '').trim()
  if (query) {
    options.value = fuseInstance.value
      ? fuseInstance.value.search(query).map((it) => it.item)
      : searchPool.value
    dropdownVisible.value = options.value.length > 0
  } else {
    options.value = searchPool.value.slice(0, 8)
    dropdownVisible.value = true
  }
}

function navigateResult(direction) {
  if (!options.value.length) return
  if (direction === 'up') {
    activeIndex.value =
      activeIndex.value <= 0 ? options.value.length - 1 : activeIndex.value - 1
  } else {
    activeIndex.value =
      activeIndex.value >= options.value.length - 1 ? 0 : activeIndex.value + 1
  }
}

function selectActiveResult() {
  if (!options.value.length) return
  if (activeIndex.value >= 0) {
    change(options.value[activeIndex.value])
  } else {
    change(options.value[0])
  }
}

function change(item) {
  if (!item) return
  router.push(item.path).catch(() => {})
  search.value = ''
  options.value = []
  nextTick(() => {
    dropdownVisible.value = false
    activeIndex.value = -1
  })
}

function initFuse(list) {
  fuseInstance.value = new Fuse(list, {
    shouldSort: true,
    threshold: 0.4,
    location: 0,
    distance: 100,
    minMatchCharLength: 1,
    keys: [
      { name: 'title', weight: 0.7 },
      { name: 'path', weight: 0.3 }
    ]
  })
}

watch(searchPool, (list) => {
  initFuse(list)
  if (dropdownVisible.value) handleInput()
}, { immediate: true })
</script>

<style lang="scss" scoped>
/* =========================================================
   Brutalist Global Search · 亮色默认 · 暗色蓝(#4a90e2) → 红(#ef4444)
   ========================================================= */

.navbar-global-search {
  --brutal-fg: #000;            /* 边框 & 阴影主色 */
  --brutal-bg: #fff;            /* 输入框 & 下拉背景 */
  --brutal-accent: #4a90e2;     /* 强调色（焦点 / 高亮） */
  --brutal-text: #000;          /* 正文文字 */
  --brutal-placeholder: #888;   /* placeholder */

  position: relative;
  width: 220px;
  margin-right: 4px;
  font-family: 'JetBrains Mono', 'Fira Code', Consolas, 'Courier New', monospace;
}

/* ---------- 输入框容器 ---------- */
.brutalist-container {
  position: relative;
  width: 100%;
}

/* ---------- 输入框本体 ---------- */
.brutalist-input {
  width: 100%;
  height: 36px;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: var(--brutal-text);
  background: var(--brutal-bg);
  border: 3px solid var(--brutal-fg);
  border-radius: 0;
  outline: none;
  box-sizing: border-box;
  font-family: inherit;
  box-shadow:
    3px 3px 0 var(--brutal-fg),
    6px 6px 0 var(--brutal-accent);
  transition:
    transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1),
    box-shadow 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.brutalist-input::placeholder {
  color: var(--brutal-placeholder);
  font-weight: 600;
  transition: color 0.3s ease;
}

.brutalist-input:focus::placeholder {
  color: transparent;
}

.brutalist-input:focus {
  animation:
    nbgs-focus-pulse 4s cubic-bezier(0.25, 0.8, 0.25, 1) infinite,
    nbgs-glitch 0.32s cubic-bezier(0.25, 0.8, 0.25, 1) infinite;
}

@keyframes nbgs-glitch {
  0%, 100% { transform: translate(0); }
  20%      { transform: translate(-0.5px, 0.5px); }
  40%      { transform: translate(-0.5px, -0.5px); }
  60%      { transform: translate(0.5px, 0.5px); }
  80%      { transform: translate(0.5px, -0.5px); }
}

@keyframes nbgs-focus-pulse {
  0%, 100% { border-color: var(--brutal-fg); }
  50%      { border-color: var(--brutal-accent); }
}

/* ---------- 顶部斜标签 ---------- */
.brutalist-label {
  position: absolute;
  left: -2px;
  top: -13px;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.2px;
  color: var(--brutal-bg);
  background: var(--brutal-fg);
  padding: 2px 7px;
  transform: rotate(-2deg);
  z-index: 2;
  user-select: none;
  pointer-events: none;
  transition:
    transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1),
    background 0.3s ease,
    color 0.3s ease;
}

.brutalist-input:focus ~ .brutalist-label {
  transform: rotate(0deg) scale(1.05);
  background: var(--brutal-accent);
  color: #fff;
}

/* ---------- 下拉结果面板 ---------- */
.brutalist-dropdown {
  position: absolute;
  top: calc(100% + 12px);
  left: 0;
  right: 0;
  max-height: 360px;
  overflow-y: auto;
  background: var(--brutal-bg);
  border: 3px solid var(--brutal-fg);
  box-shadow:
    3px 3px 0 var(--brutal-fg),
    6px 6px 0 var(--brutal-accent);
  z-index: 2000;
  font-family: inherit;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  cursor: pointer;
  border-bottom: 2px solid var(--brutal-fg);
  color: var(--brutal-text);
  transition: background 0.15s ease, color 0.15s ease;
}

.dropdown-item:last-child {
  border-bottom: none;
}

.dropdown-item.is-active {
  background: var(--brutal-accent);
  color: #fff;
}

.item-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  display: block;
  color: var(--brutal-text);
}

.dropdown-item.is-active .item-icon {
  color: #fff;
}

.item-info {
  flex: 1;
  min-width: 0;
}

.item-title {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-path {
  margin-top: 2px;
  font-size: 10px;
  font-weight: 500;
  opacity: 0.65;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-enter {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

/* 滚动条全隐：保留滚动能力，仅视觉不可见 */
.brutalist-dropdown {
  scrollbar-width: none;        /* Firefox */
  -ms-overflow-style: none;     /* IE / Edge legacy */
}
.brutalist-dropdown::-webkit-scrollbar {
  width: 0;
  height: 0;
  display: none;                /* Chrome / Safari / Edge */
}

/* =========================================================
   暗色模式：蓝色 #4a90e2  →  红色 #ef4444
   边框 / 文字 / 背景 全部反相
   ========================================================= */
html.dark .navbar-global-search,
html.theme-dark .navbar-global-search {
  --brutal-fg: #fff;
  --brutal-bg: #0a0a0c;
  --brutal-accent: #ef4444;
  --brutal-text: #fff;
  --brutal-placeholder: #6b7280;
}
</style>
