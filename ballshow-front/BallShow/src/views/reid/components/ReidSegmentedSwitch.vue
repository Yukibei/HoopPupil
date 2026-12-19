<template>
  <div
    class="reid-segmented-switch"
    :class="{ compact }"
    :style="{
      '--segment-count': options.length,
      '--segment-active-index': activeIndex,
      '--segment-min-width': minWidth
    }"
  >
    <div class="slider"></div>
    <button
      v-for="(item, index) in options"
      :key="item.key"
      type="button"
      class="segment-option"
      :class="{ 'is-active': modelValue === item.key }"
      @click="$emit('update:modelValue', item.key)"
    >
      <span class="segment-label">
        <el-icon v-if="item.icon" class="segment-icon">
          <component :is="item.icon" />
        </el-icon>
        <span>{{ item.label }}</span>
      </span>
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: String, required: true },
  options: { type: Array, default: () => [] },
  compact: { type: Boolean, default: false },
  minWidth: { type: String, default: '220px' }
})

defineEmits(['update:modelValue'])

const activeIndex = computed(() => {
  const index = props.options.findIndex((item) => item.key === props.modelValue)
  return index < 0 ? 0 : index
})
</script>

<style scoped>
.reid-segmented-switch {
  position: relative;
  display: inline-grid;
  grid-template-columns: repeat(var(--segment-count), minmax(0, 1fr));
  align-items: stretch;
  min-width: var(--segment-min-width);
  height: 44px;
  padding: 4px;
  gap: 0;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, #ffffff 28%, transparent);
  background: color-mix(in srgb, var(--bs-bg-dark-hover) 72%, rgba(255, 255, 255, 0.08));
  backdrop-filter: blur(20px);
  box-shadow:
    0 10px 28px rgba(15, 23, 42, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.28);
  animation: segment-slide-in 0.45s ease-out;
  overflow: hidden;
}

.reid-segmented-switch.compact {
  min-width: 188px;
  height: 40px;
}

.slider {
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: calc(4px + (100% - 8px) / var(--segment-count) * var(--segment-active-index));
  width: calc((100% - 8px) / var(--segment-count));
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow:
    0 3px 12px rgba(15, 23, 42, 0.12),
    0 1px 4px rgba(15, 23, 42, 0.08);
  transition: all 0.4s cubic-bezier(0.68, -0.4, 0.265, 1.4);
  z-index: 0;
}

.segment-option {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding: 0 14px;
  border: none;
  background: transparent;
  border-radius: 999px;
  color: var(--bs-text-secondary);
  transition: color 0.28s ease, transform 0.28s ease;
}

.segment-option:hover {
  color: color-mix(in srgb, var(--bs-text-primary) 90%, #ffffff);
}

.segment-option.is-active {
  color: var(--bs-primary);
}

.segment-label {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 100%;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 700;
  user-select: none;
}

.segment-label::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  opacity: 0;
  transition: opacity 0.28s ease;
}

.segment-option:hover .segment-label::before {
  opacity: 1;
}

.segment-icon {
  font-size: 14px;
}

.reid-segmented-switch::before {
  content: '';
  position: absolute;
  inset: -2px;
  border-radius: 999px;
  background: linear-gradient(120deg, transparent, rgba(255, 255, 255, 0.14), transparent);
  opacity: 0;
  animation: segment-shine 3.2s linear infinite;
  z-index: -1;
}

@keyframes segment-slide-in {
  from {
    opacity: 0;
    transform: scale(0.94);
  }

  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes segment-shine {
  0% {
    transform: translateX(-100%);
  }

  100% {
    transform: translateX(100%);
  }
}

@media (max-width: 768px) {
  .reid-segmented-switch {
    width: 100%;
    min-width: 0;
  }
}

:global(body.dark) .reid-segmented-switch,
:global(body.theme-dark) .reid-segmented-switch {
  border-color: rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.07);
  box-shadow:
    0 12px 30px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.14);
}

:global(body.dark) .reid-segmented-switch .slider,
:global(body.theme-dark) .reid-segmented-switch .slider {
  background: rgba(255, 255, 255, 0.94);
}

:global(body.dark) .reid-segmented-switch .segment-option,
:global(body.theme-dark) .reid-segmented-switch .segment-option {
  color: rgba(255, 255, 255, 0.74);
}

:global(body.dark) .reid-segmented-switch .segment-option.is-active,
:global(body.theme-dark) .reid-segmented-switch .segment-option.is-active {
  color: #2563eb;
}
</style>
