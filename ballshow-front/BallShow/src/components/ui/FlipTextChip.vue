<template>
  <component
    :is="tag"
    class="flip-text-chip"
    :class="[`flip-text-chip--${variant}`, `flip-text-chip--${size}`]"
    :title="title || text"
  >
    <span class="flip-text-chip__text" aria-hidden="true">
      <span
        v-for="(char, index) in characters"
        :key="`${index}-${char}`"
        class="flip-text-chip__slot"
        :style="{ '--char-delay': `${index * 0.035}s` }"
      >
        <span class="flip-text-chip__glyph flip-text-chip__glyph--front">
          {{ normalizeChar(char) }}
        </span>
        <span class="flip-text-chip__glyph flip-text-chip__glyph--back">
          {{ normalizeChar(char) }}
        </span>
      </span>
    </span>

    <span class="flip-text-chip__sr">{{ text }}</span>
  </component>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  text: { type: String, default: '' },
  title: { type: String, default: '' },
  tag: { type: String, default: 'span' },
  variant: {
    type: String,
    default: 'neutral',
    validator: (value) => ['neutral', 'accent', 'soft'].includes(value)
  },
  size: {
    type: String,
    default: 'md',
    validator: (value) => ['sm', 'md'].includes(value)
  }
})

const characters = computed(() => Array.from(props.text || ''))

function normalizeChar(char) {
  return char === ' ' ? '\u00A0' : char
}
</script>

<style scoped>
.flip-text-chip {
  --chip-border: color-mix(in srgb, var(--bs-border) 78%, transparent);
  --chip-text: var(--bs-text-secondary);
  --chip-bg:
    linear-gradient(180deg, color-mix(in srgb, #ffffff 8%, transparent), transparent 78%),
    color-mix(in srgb, var(--bs-bg-dark) 82%, transparent);
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--chip-border);
  border-radius: 999px;
  background: var(--chip-bg);
  color: var(--chip-text);
  white-space: nowrap;
  vertical-align: middle;
  backdrop-filter: blur(10px);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, #ffffff 18%, transparent),
    0 8px 16px color-mix(in srgb, #000000 8%, transparent);
  transition:
    transform 180ms ease,
    border-color 180ms ease,
    box-shadow 180ms ease,
    background 180ms ease;
}

.flip-text-chip::before {
  position: absolute;
  inset: 1px;
  border-radius: inherit;
  background: linear-gradient(160deg, color-mix(in srgb, #ffffff 14%, transparent), transparent 34%);
  content: '';
  pointer-events: none;
}

.flip-text-chip:hover {
  transform: translateY(-1px);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, #ffffff 22%, transparent),
    0 10px 18px color-mix(in srgb, #000000 10%, transparent);
}

.flip-text-chip--sm {
  min-height: 32px;
  padding: 7px 12px;
}

.flip-text-chip--md {
  min-height: 36px;
  padding: 9px 14px;
}

.flip-text-chip--neutral {
  --chip-border: color-mix(in srgb, var(--bs-border) 78%, transparent);
  --chip-text: var(--bs-text-secondary);
  --chip-bg:
    linear-gradient(180deg, color-mix(in srgb, #ffffff 8%, transparent), transparent 78%),
    color-mix(in srgb, var(--bs-bg-dark) 82%, transparent);
}

.flip-text-chip--accent {
  --chip-border: color-mix(in srgb, var(--bs-primary) 22%, var(--bs-border));
  --chip-text: color-mix(in srgb, var(--bs-primary) 76%, var(--bs-text-primary));
  --chip-bg:
    linear-gradient(180deg, color-mix(in srgb, #ffffff 12%, transparent), transparent 76%),
    linear-gradient(135deg, color-mix(in srgb, var(--bs-primary) 10%, transparent), color-mix(in srgb, var(--bs-bg-dark) 88%, transparent));
}

.flip-text-chip--soft {
  --chip-border: color-mix(in srgb, var(--bs-primary) 14%, var(--bs-border));
  --chip-text: color-mix(in srgb, var(--bs-text-secondary) 90%, var(--bs-primary) 10%);
  --chip-bg:
    linear-gradient(180deg, color-mix(in srgb, #ffffff 10%, transparent), transparent 76%),
    color-mix(in srgb, var(--bs-bg-dark) 84%, transparent);
}

.flip-text-chip__text {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  height: 1em;
  overflow: hidden;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.02em;
}

.flip-text-chip__slot {
  position: relative;
  display: inline-grid;
  flex: 0 0 auto;
  place-items: center;
  height: 1em;
  overflow: hidden;
  vertical-align: top;
}

.flip-text-chip__glyph {
  grid-area: 1 / 1;
  display: block;
  line-height: 1;
  white-space: pre;
  transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: var(--char-delay);
}

.flip-text-chip__glyph--front {
  transform: translateY(0);
}

.flip-text-chip__glyph--back {
  transform: translateY(-1.15em);
}

.flip-text-chip:hover .flip-text-chip__glyph--front {
  transform: translateY(1.15em);
}

.flip-text-chip:hover .flip-text-chip__glyph--back {
  transform: translateY(0);
}

.flip-text-chip__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
