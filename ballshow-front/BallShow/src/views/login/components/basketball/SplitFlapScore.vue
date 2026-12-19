<template>
  <div class="split-flap-score" role="status" aria-atomic="true">
    <span class="score-label">进球数：{{ score }}</span>
    <span v-for="(tile, index) in tiles" :key="index" class="score-tile" aria-hidden="true">
      <span class="score-half score-half--top"><span>{{ tile.current }}</span></span>
      <span class="score-half score-half--bottom"><span>{{ tile.current }}</span></span>
      <template v-if="tile.turn" :key="tile.turn">
        <span class="score-half score-half--bottom score-cover"><span>{{ tile.previous }}</span></span>
        <span class="score-half score-half--top score-flap score-flap--out"><span>{{ tile.previous }}</span></span>
        <span class="score-half score-half--bottom score-flap score-flap--in"><span>{{ tile.current }}</span></span>
      </template>
    </span>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";

const props = defineProps<{ score: number }>();
const formatScore = (score: number) => String(score).padStart(2, "0");
const tiles = ref(Array.from(formatScore(props.score), (digit) => ({
  current: digit,
  previous: digit,
  turn: 0,
})));

watch(() => props.score, (score) => {
  const digits = formatScore(score);
  tiles.value = tiles.value.map((tile, index) => {
    const current = digits.charAt(index);
    return current === tile.current ? tile : { current, previous: tile.current, turn: tile.turn + 1 };
  });
});
</script>

<style scoped>
.split-flap-score {
  --score-flip-duration: 280ms;
  --score-top: #ffffff;
  --score-bottom: #eaf2ff;
  position: relative;
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border: 1px solid #abc4eb;
  border-radius: 9px;
  background: #d7e6fb;
  box-shadow: 0 3px 8px #244d8233;
  color: #1d4fa5;
  font: 800 28px/1 ui-monospace, "Cascadia Mono", monospace;
  font-variant-numeric: tabular-nums;
  user-select: none;
}

.score-label {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.score-tile {
  position: relative;
  width: 0.94em;
  height: 1.15em;
  overflow: hidden;
  border-radius: 5px;
  background: var(--score-bottom);
  perspective: 8em;
  isolation: isolate;
}

.score-tile::after {
  content: "";
  position: absolute;
  z-index: 3;
  inset: calc(50% - 0.5px) 0 auto;
  height: 1px;
  background: #93aed5;
  box-shadow: 0 1px #ffffffb3;
}

.score-half {
  position: absolute;
  inset-inline: 0;
  height: 50%;
  overflow: hidden;
  backface-visibility: hidden;
}

.score-half > span {
  position: absolute;
  inset-inline: 0;
  display: grid;
  height: 200%;
  place-items: center;
  text-shadow: 0 1px #ffffff;
}

.score-half--top {
  top: 0;
  background: linear-gradient(#ffffff12, transparent), var(--score-top);
}

.score-half--bottom {
  bottom: 0;
  background: linear-gradient(transparent, #3972bb12), var(--score-bottom);
}

.score-half--top > span { top: 0; }
.score-half--bottom > span { bottom: 0; }

.score-cover {
  z-index: 1;
  animation: score-cover var(--score-flip-duration) step-end both;
}

.score-flap {
  z-index: 2;
  animation-duration: var(--score-flip-duration);
  animation-fill-mode: both;
}

.score-flap--out {
  transform-origin: center bottom;
  animation-name: score-flip-out;
}

.score-flap--in {
  transform-origin: center top;
  animation-name: score-flip-in;
}

@keyframes score-cover {
  from { opacity: 1; }
  50%, to { opacity: 0; }
}

@keyframes score-flip-out {
  from { transform: rotateX(0); filter: brightness(1.05); animation-timing-function: ease-in; }
  50%, to { transform: rotateX(-90deg); filter: brightness(0.55); opacity: 0; }
}

@keyframes score-flip-in {
  from, 50% { transform: rotateX(90deg); filter: brightness(0.55); animation-timing-function: ease-out; }
  to { transform: rotateX(0); filter: brightness(1); }
}

@media (prefers-reduced-motion: reduce) {
  .score-cover, .score-flap { display: none; }
}
</style>
