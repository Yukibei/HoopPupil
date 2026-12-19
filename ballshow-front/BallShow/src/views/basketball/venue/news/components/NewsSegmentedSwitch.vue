<template>
  <div
    class="news-segmented-switch"
    :class="switchClasses"
    :style="styleVars"
    role="tablist"
    :aria-label="ariaLabel"
  >
    <button
      v-for="option in options"
      :key="String(option.value)"
      type="button"
      role="tab"
      class="news-segmented-switch__tab"
      :class="{ 'is-active': isActive(option.value) }"
      :aria-selected="isActive(option.value)"
      @click="handleChange(option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import useSettingsStore from '@/store/modules/settings'

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  options: { type: Array, default: () => [] },
  size: { type: String, default: 'md' },
  ariaLabel: { type: String, default: '' }
})

const emit = defineEmits(['update:modelValue', 'change'])
const settingsStore = useSettingsStore()

const switchClasses = computed(() => [
  `news-segmented-switch--${props.size}`,
  { 'is-dark-mode': settingsStore.isDark }
])

const activeIndex = computed(() => {
  const index = props.options.findIndex((option) => isSameValue(option.value, props.modelValue))
  return index >= 0 ? index : 0
})

const styleVars = computed(() => ({
  '--seg-count': String(Math.max(props.options.length, 1)),
  '--seg-active-index': String(activeIndex.value)
}))

function isSameValue(left, right) {
  return String(left) === String(right)
}

function isActive(value) {
  return isSameValue(value, props.modelValue)
}

function handleChange(value) {
  if (isActive(value)) return
  emit('update:modelValue', value)
  emit('change', value)
}
</script>

<style scoped>
.news-segmented-switch {
  --seg-switch-bg: #eef3ff;
  --seg-switch-border: rgba(37, 99, 235, 0.14);
  --seg-switch-shadow: 0 6px 18px rgba(15, 23, 42, 0.06);
  --seg-indicator-bg: linear-gradient(180deg, #ffffff, #f8fbff);
  --seg-indicator-border: rgba(37, 99, 235, 0.16);
  --seg-indicator-shadow:
    0 3px 8px rgba(37, 99, 235, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.94);
  --seg-tab-text: #5b6884;
  --seg-tab-text-hover: #31405f;
  --seg-tab-text-active: #2563eb;
  --seg-tab-outline: rgba(37, 99, 235, 0.22);
  display: inline-flex;
  align-items: center;
  position: relative;
  width: var(--seg-switch-width, max-content);
  min-width: var(--seg-switch-min-width, auto);
  max-width: var(--seg-switch-max-width, 100%);
  padding: 4px;
  border-radius: 999px;
  background: var(--seg-switch-bg);
  box-shadow:
    inset 0 0 0 1px var(--seg-switch-border),
    var(--seg-switch-shadow);
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  isolation: isolate;
}

.news-segmented-switch::-webkit-scrollbar {
  height: 0;
}

.news-segmented-switch::before {
  content: '';
  position: absolute;
  top: 4px;
  left: 4px;
  width: calc((100% - 8px) / var(--seg-count));
  height: calc(100% - 8px);
  border-radius: 999px;
  background: var(--seg-indicator-bg);
  box-shadow:
    inset 0 0 0 1px var(--seg-indicator-border),
    var(--seg-indicator-shadow);
  transform: translateX(calc(var(--seg-active-index) * 100%));
  transition:
    transform 0.22s ease,
    box-shadow 0.22s ease,
    background-color 0.22s ease;
  z-index: 0;
}

.news-segmented-switch__tab {
  flex: var(--seg-tab-flex, 1 0 0);
  min-width: var(--seg-tab-min-width, 96px);
  padding: var(--seg-tab-padding, 0.7rem 1rem);
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--seg-tab-text);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  position: relative;
  z-index: 1;
  transition:
    color 0.18s ease,
    transform 0.18s ease;
}

.news-segmented-switch__tab:hover,
.news-segmented-switch__tab:focus-visible {
  color: var(--seg-tab-text-hover);
}

.news-segmented-switch__tab:focus-visible {
  outline: 2px solid var(--seg-tab-outline);
  outline-offset: 2px;
}

.news-segmented-switch__tab.is-active {
  color: var(--seg-tab-text-active);
}

.news-segmented-switch__tab:active {
  transform: translateY(1px);
}

.news-segmented-switch--sm .news-segmented-switch__tab {
  min-width: var(--seg-tab-min-width-sm, 82px);
  padding: var(--seg-tab-padding-sm, 0.58rem 0.82rem);
  font-size: 12px;
}

.news-segmented-switch.is-dark-mode {
  --seg-switch-bg: rgba(255, 255, 255, 0.04);
  --seg-switch-border: rgba(255, 255, 255, 0.08);
  --seg-switch-shadow: 0 8px 18px rgba(5, 8, 14, 0.2);
  --seg-indicator-bg: linear-gradient(180deg, rgba(18, 22, 31, 0.96), rgba(11, 14, 20, 0.96));
  --seg-indicator-border: rgba(255, 77, 77, 0.2);
  --seg-indicator-shadow:
    0 4px 12px rgba(5, 8, 14, 0.26),
    inset 0 1px 0 rgba(255, 255, 255, 0.04);
  --seg-tab-text: rgba(230, 237, 243, 0.62);
  --seg-tab-text-hover: rgba(230, 237, 243, 0.84);
  --seg-tab-text-active: #ff4d4d;
  --seg-tab-outline: rgba(255, 77, 77, 0.24);
}

@media (max-width: 768px) {
  .news-segmented-switch {
    width: var(--seg-switch-width-mobile, 100%);
    min-width: var(--seg-switch-min-width-mobile, var(--seg-switch-min-width, auto));
    max-width: var(--seg-switch-max-width-mobile, var(--seg-switch-max-width, 100%));
  }

  .news-segmented-switch__tab {
    min-width: var(--seg-tab-min-width-mobile, 84px);
    padding: var(--seg-tab-padding-mobile, 0.62rem 0.88rem);
  }

  .news-segmented-switch--sm .news-segmented-switch__tab {
    min-width: var(--seg-tab-min-width-sm-mobile, 76px);
    padding: var(--seg-tab-padding-sm-mobile, 0.55rem 0.72rem);
  }
}
</style>
