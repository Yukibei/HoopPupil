<template>
  <span class="flip-tag" :class="[`flip-tag--${size}`, { 'is-dark': isDark }]">
    <span v-if="mode === 'word'" class="flip-tag__word" :data-label="normalizedLabel">
      <span
        class="flip-tag__word-text flip-tag__word-text--front"
      >
        {{ normalizedLabel }}
      </span>
      <span
        class="flip-tag__word-text flip-tag__word-text--back"
        aria-hidden="true"
      >
        {{ normalizedLabel }}
      </span>
    </span>

    <template v-else>
      <span
        v-for="(char, index) in characters"
        :key="`${label}-${index}`"
        class="flip-tag__slot"
        :class="{ 'flip-tag__slot--space': char === ' ' }"
      >
        <span
          class="flip-tag__char flip-tag__char--front"
          :style="{ transitionDelay: `${index * 28}ms` }"
        >
          {{ normalizeChar(char) }}
        </span>
        <span
          class="flip-tag__char flip-tag__char--back"
          :style="{ transitionDelay: `${index * 28}ms` }"
          aria-hidden="true"
        >
          {{ normalizeChar(char) }}
        </span>
      </span>
    </template>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    label: string
    isDark?: boolean
    mode?: 'char' | 'word'
    size?: 'xs' | 'sm' | 'md'
  }>(),
  {
    isDark: false,
    mode: 'char',
    size: 'sm',
  }
)

const characters = computed(() => Array.from(props.label))
const normalizedLabel = computed(() => props.label.replaceAll(' ', '\u00A0'))

function normalizeChar(char: string) {
  return char === ' ' ? '\u00A0' : char
}
</script>

<style scoped lang="scss">
.flip-tag {
  --tag-text: #345cff;
  --tag-border: rgba(52, 92, 255, 0.16);
  --tag-shadow: rgba(52, 92, 255, 0.1);
  --tag-slot-width: 1em;
  --tag-slot-height: 1em;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  overflow: hidden;
  border: 1px solid var(--tag-border);
  border-radius: 999px;
  color: var(--tag-text);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(243, 247, 255, 0.76));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.68),
    0 10px 20px var(--tag-shadow);
  white-space: nowrap;
  vertical-align: middle;
  line-height: 1;
}

.flip-tag::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(52, 92, 255, 0.08), transparent 60%);
  pointer-events: none;
}

.flip-tag.is-dark {
  --tag-text: #ffbaba;
  --tag-border: rgba(255, 77, 77, 0.22);
  --tag-shadow: rgba(0, 0, 0, 0.18);
  background:
    linear-gradient(180deg, rgba(42, 18, 22, 0.96), rgba(25, 12, 16, 0.92));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 12px 20px var(--tag-shadow);
}

.flip-tag.is-dark::before {
  background: linear-gradient(135deg, rgba(255, 77, 77, 0.16), transparent 60%);
}

.flip-tag--sm {
  min-height: 30px;
  padding: 0 12px;
  font-size: 12px;
}

.flip-tag--xs {
  --tag-slot-width: 0.88em;
  --tag-slot-height: 0.98em;
  min-height: 24px;
  padding: 0 10px;
  font-size: 11px;
}

.flip-tag--md {
  min-height: 34px;
  padding: 0 14px;
  font-size: 13px;
}

.flip-tag__slot {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--tag-slot-width);
  height: var(--tag-slot-height);
  overflow: hidden;
  line-height: var(--tag-slot-height);
}

.flip-tag__slot--space {
  width: 0.4em;
}

.flip-tag__word {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  height: 1.1em;
  overflow: hidden;
  line-height: 1.1em;
}

.flip-tag__word::before {
  content: attr(data-label);
  font-weight: 800;
  letter-spacing: 0.02em;
  visibility: hidden;
}

.flip-tag__word-text {
  position: absolute;
  inset: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  letter-spacing: 0.02em;
  white-space: nowrap;
  transform: translateY(0);
  transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
}

.flip-tag__word-text--back {
  transform: translateY(-110%);
}

.flip-tag__char {
  position: absolute;
  inset: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  letter-spacing: 0.02em;
  transform: translateY(0);
  transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
}

.flip-tag__char--back {
  transform: translateY(-110%);
}

.flip-tag:hover .flip-tag__char--front {
  transform: translateY(110%);
}

.flip-tag:hover .flip-tag__char--back {
  transform: translateY(0);
}

.flip-tag:hover .flip-tag__word-text--front {
  transform: translateY(110%);
}

.flip-tag:hover .flip-tag__word-text--back {
  transform: translateY(0);
}
</style>
