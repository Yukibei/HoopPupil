<template>
  <span class="stage-flip-label" :aria-label="text">
    <span class="stage-flip-label__window">
      <span class="stage-flip-label__track stage-flip-label__track--front" aria-hidden="true">
        <span
          v-for="(char, index) in chars"
          :key="`front-${index}-${char}`"
          class="stage-flip-label__char"
          :style="{ '--flip-delay': `${index * 0.04}s` }"
        >
          {{ char }}
        </span>
      </span>

      <span class="stage-flip-label__track stage-flip-label__track--back" aria-hidden="true">
        <span
          v-for="(char, index) in chars"
          :key="`back-${index}-${char}`"
          class="stage-flip-label__char"
          :style="{ '--flip-delay': `${index * 0.04}s` }"
        >
          {{ char }}
        </span>
      </span>
    </span>
  </span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  text: {
    type: String,
    default: ''
  }
})

const chars = computed(() =>
  Array.from(props.text || '').map((char) => (char === ' ' ? '\u00A0' : char))
)
</script>

<style scoped>
.stage-flip-label {
  --stage-flip-height: 1.2em;
  --stage-flip-offset: 1.32em;
  position: relative;
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  min-height: 30px;
  max-width: 100%;
  padding: 0 12px;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--bs-primary) 16%, rgba(255, 255, 255, 0.58));
  border-radius: 999px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.78), rgba(255, 255, 255, 0.14) 60%),
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--bs-primary) 18%, transparent),
      color-mix(in srgb, var(--bs-bg-dark) 74%, white)
    );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.56),
    0 8px 18px color-mix(in srgb, var(--bs-primary) 12%, transparent);
  backdrop-filter: blur(12px);
  color: color-mix(in srgb, var(--bs-text-primary) 88%, var(--bs-primary));
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1;
  white-space: nowrap;
}

.stage-flip-label__window {
  position: relative;
  display: inline-grid;
  align-items: center;
  justify-content: center;
  height: var(--stage-flip-height);
  overflow: hidden;
}

.stage-flip-label__track {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  grid-area: 1 / 1;
}

.stage-flip-label__char {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 0.78em;
  transform: translateY(0);
  transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: var(--flip-delay);
}

.stage-flip-label__track--back .stage-flip-label__char {
  transform: translateY(calc(var(--stage-flip-offset) * -1));
}

.stage-flip-label:hover .stage-flip-label__track--front .stage-flip-label__char {
  transform: translateY(var(--stage-flip-offset));
}

.stage-flip-label:hover .stage-flip-label__track--back .stage-flip-label__char {
  transform: translateY(0);
}

:global(html.dark) .stage-flip-label,
:global(html.theme-dark) .stage-flip-label,
:global(body.dark) .stage-flip-label,
:global(body.theme-dark) .stage-flip-label {
  border-color: color-mix(in srgb, var(--bs-primary) 18%, rgba(255, 255, 255, 0.16));
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.02) 58%),
    linear-gradient(135deg, rgba(17, 24, 39, 0.86), rgba(9, 9, 12, 0.94));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 10px 22px rgba(0, 0, 0, 0.28);
  color: color-mix(in srgb, #f8fafc 78%, var(--bs-primary));
}
</style>
