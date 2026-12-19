<template>
  <div class="starter-prompts" :class="[{ 'is-dark': isDark }, `is-${layout}`]">
    <div v-if="layout === 'rail'" class="starter-rail-shell">
      <button
        type="button"
        class="starter-rail-nav"
        :disabled="disabled || !canScrollPrev"
        aria-label="查看左侧快捷入口"
        @click="scrollRail(-280)"
      >
        <svg viewBox="0 0 18 18" aria-hidden="true">
          <path d="M10.75 4.75L6.5 9l4.25 4.25" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>

      <div ref="railRef" class="starter-rail" @scroll="syncRailState">
        <button
          v-for="prompt in prompts"
          :key="prompt.id || prompt.content"
          type="button"
          class="starter-prompt starter-prompt--rail"
          :disabled="disabled"
          @click="emit('select', prompt)"
        >
          <span class="starter-prompt__label">{{ prompt.label }}</span>
          <span class="starter-prompt__arrow" aria-hidden="true">
            <svg viewBox="0 0 18 18">
              <path d="M3 9h8.25" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
              <path d="M9.75 6.25L12.5 9l-2.75 2.75" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
        </button>
      </div>

      <button
        type="button"
        class="starter-rail-nav"
        :disabled="disabled || !canScrollNext"
        aria-label="查看右侧快捷入口"
        @click="scrollRail(280)"
      >
        <svg viewBox="0 0 18 18" aria-hidden="true">
          <path d="M7.25 4.75L11.5 9l-4.25 4.25" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>

    <section v-for="group in promptGroups" v-else :key="group.key" class="starter-group">
      <header class="starter-group__header">
        <span class="starter-group__title">{{ group.title }}</span>
        <span class="starter-group__hint">{{ group.hint }}</span>
      </header>
      <div class="starter-group__list">
        <button
          v-for="prompt in group.prompts"
          :key="prompt.id || prompt.content"
          type="button"
          class="starter-prompt"
          :disabled="disabled"
          @click="emit('select', prompt)"
        >
          <span class="starter-prompt__top">
            <span class="starter-prompt__label">{{ prompt.label }}</span>
            <span class="starter-prompt__arrow" aria-hidden="true">
              <svg viewBox="0 0 18 18">
                <path d="M3 9h8.25" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                <path d="M9.75 6.25L12.5 9l-2.75 2.75" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          </span>
          <span class="starter-prompt__desc">{{ prompt.description }}</span>
        </button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  prompts: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
  isDark: { type: Boolean, default: false },
  layout: { type: String, default: 'grouped' }
})

const emit = defineEmits(['select'])
const railRef = ref(null)
const canScrollPrev = ref(false)
const canScrollNext = ref(false)

const GROUP_META = Object.freeze([
  { key: 'guide', title: '先看项目', hint: '适合第一次上手' },
  { key: 'demo', title: '直接演示', hint: '适合录屏和答辩' },
  { key: 'learn', title: '跟着实操', hint: '适合一步一步教学' }
])

const promptGroups = computed(() => GROUP_META
  .map((group) => ({ ...group, prompts: props.prompts.filter((prompt) => prompt?.group === group.key) }))
  .filter((group) => group.prompts.length > 0))

function syncRailState() {
  const rail = railRef.value
  if (!rail || props.layout !== 'rail') {
    canScrollPrev.value = false
    canScrollNext.value = false
    return
  }
  const maxScrollLeft = Math.max(rail.scrollWidth - rail.clientWidth, 0)
  canScrollPrev.value = rail.scrollLeft > 8
  canScrollNext.value = rail.scrollLeft < maxScrollLeft - 8
}

function scrollRail(distance) {
  if (!railRef.value) return
  railRef.value.scrollBy({ left: distance, behavior: 'smooth' })
}

function handleResize() {
  syncRailState()
}

onMounted(() => {
  window.addEventListener('resize', handleResize)
  nextTick(syncRailState)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
})

watch(() => `${props.layout}:${props.prompts.length}`, () => nextTick(syncRailState), { immediate: true })
</script>

<style scoped>
.starter-prompts, .starter-group { display: flex; flex-direction: column; }
.starter-prompts { gap: 14px; }
.starter-group { gap: 8px; }

.starter-rail-shell {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) 36px;
  align-items: center;
  gap: 10px;
}

.starter-rail {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding: 2px 2px 6px;
  scroll-snap-type: x proximity;
  scrollbar-width: none;
}

.starter-rail::-webkit-scrollbar { display: none; }

.starter-rail-nav {
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(148, 163, 184, 0.24);
  border-radius: 999px;
  background: #fff;
  color: #111827;
  cursor: pointer;
  transition: transform 0.18s ease, border-color 0.18s ease, background-color 0.18s ease, color 0.18s ease;
}

.starter-rail-nav:hover:not(:disabled), .starter-rail-nav:focus-visible {
  transform: translateY(-1px);
  border-color: rgba(148, 163, 184, 0.36);
  background: #fff;
  color: #111827;
}

.starter-rail-nav:disabled {
  cursor: not-allowed;
  opacity: 0.42;
  transform: none;
}

.starter-rail-nav svg { width: 16px; height: 16px; }

.starter-group__header, .starter-prompt__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.starter-group__header { align-items: baseline; gap: 10px; }
.starter-group__list { display: flex; flex-direction: column; gap: 8px; }
.starter-group__title { font-size: 12px; font-weight: 800; letter-spacing: 0.1em; color: #29559d; }
.starter-group__hint { font-size: 11px; color: #7a8aa3; }

.starter-prompt {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 13px;
  border: 1px solid rgba(37, 99, 235, 0.14);
  border-radius: 14px;
  background:
    radial-gradient(circle at top right, rgba(191, 219, 254, 0.24), transparent 46%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(243, 248, 255, 0.96));
  text-align: left;
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease, background-color 0.18s ease;
}

.starter-prompt--rail {
  flex: 0 0 auto;
  flex-direction: row;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 16px;
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 999px;
  background: #fff;
  color: #111827;
  scroll-snap-align: start;
}

.starter-prompt--rail .starter-prompt__label,
.starter-prompt--rail .starter-prompt__arrow {
  color: #111827;
}

.starter-prompt:hover:not(:disabled), .starter-prompt:focus-visible {
  transform: translateY(-1px);
  border-color: rgba(37, 99, 235, 0.26);
  box-shadow: 0 12px 24px rgba(37, 99, 235, 0.1);
}

.starter-prompt:disabled { cursor: not-allowed; opacity: 0.58; }
.starter-prompt__top { gap: 12px; }
.starter-prompt__label { font-size: 14px; font-weight: 700; color: #10213f; }

.starter-prompt__arrow {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  color: #4d74b8;
}

.starter-prompt__arrow svg { width: 16px; height: 16px; }
.starter-prompt__desc { font-size: 12px; line-height: 1.5; color: #5e6f88; }
.starter-prompts.is-dark .starter-group__title { color: #fca5a5; }
.starter-prompts.is-dark .starter-group__hint, .starter-prompts.is-dark .starter-prompt__desc { color: #a1a1aa; }

.starter-prompts.is-dark .starter-rail-nav {
  border-color: rgba(248, 113, 113, 0.12);
  background: rgba(18, 18, 22, 0.9);
  color: #fca5a5;
}

.starter-prompts.is-dark .starter-rail-nav:hover:not(:disabled), .starter-prompts.is-dark .starter-rail-nav:focus-visible {
  border-color: rgba(248, 113, 113, 0.2);
  background: rgba(28, 12, 16, 0.96);
  color: #fff1f2;
}

.starter-prompts.is-dark .starter-prompt {
  border-color: rgba(248, 113, 113, 0.1);
  background:
    radial-gradient(circle at top right, rgba(127, 29, 29, 0.18), transparent 48%),
    linear-gradient(180deg, rgba(18, 18, 22, 0.96), rgba(10, 10, 12, 0.99));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
}

.starter-prompts.is-dark .starter-prompt:hover:not(:disabled), .starter-prompts.is-dark .starter-prompt:focus-visible {
  border-color: rgba(248, 113, 113, 0.22);
  box-shadow: 0 14px 28px rgba(0, 0, 0, 0.34);
}

.starter-prompts.is-dark .starter-prompt__label { color: #fafafa; }
.starter-prompts.is-dark .starter-prompt__arrow { color: #fca5a5; }
</style>
