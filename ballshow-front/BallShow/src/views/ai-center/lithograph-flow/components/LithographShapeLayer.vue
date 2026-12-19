<template>
  <svg
    class="aperture-layer"
    :viewBox="`0 0 ${width} ${height}`"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="roadSurface" x1="12%" y1="10%" x2="92%" y2="88%">
        <stop offset="0%" style="stop-color: var(--road-surface-start); stop-opacity: 0.96" />
        <stop offset="58%" style="stop-color: var(--road-surface-mid); stop-opacity: 0.9" />
        <stop offset="100%" style="stop-color: var(--road-surface-end); stop-opacity: 0.84" />
      </linearGradient>
      <linearGradient id="roadGloss" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" style="stop-color: var(--road-gloss-color); stop-opacity: 0.18" />
        <stop offset="44%" style="stop-color: var(--road-gloss-color); stop-opacity: 0.54" />
        <stop offset="100%" style="stop-color: var(--road-gloss-color); stop-opacity: 0.08" />
      </linearGradient>
      <linearGradient id="roadEdge" x1="8%" y1="0%" x2="92%" y2="100%">
        <stop offset="0%" style="stop-color: var(--road-edge-start); stop-opacity: 0.5" />
        <stop offset="100%" style="stop-color: var(--road-edge-end); stop-opacity: 0.16" />
      </linearGradient>
      <linearGradient id="roadLane" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" style="stop-color: var(--road-lane-start); stop-opacity: 0.12" />
        <stop offset="20%" style="stop-color: var(--road-lane-mid); stop-opacity: 0.42" />
        <stop offset="72%" style="stop-color: var(--road-lane-signal); stop-opacity: 0.96" />
        <stop offset="100%" style="stop-color: var(--road-lane-end); stop-opacity: 0.18" />
      </linearGradient>
      <linearGradient id="roadWake" x1="10%" y1="50%" x2="90%" y2="50%">
        <stop offset="0%" style="stop-color: var(--road-wake-start); stop-opacity: 0" />
        <stop offset="28%" style="stop-color: var(--road-wake-core); stop-opacity: 0.82" />
        <stop offset="100%" style="stop-color: var(--road-wake-end); stop-opacity: 0" />
      </linearGradient>
      <filter id="roadSoft" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="7" />
      </filter>
      <filter id="roadShadow" x="-36%" y="-36%" width="172%" height="172%">
        <feGaussianBlur stdDeviation="11" />
      </filter>
      <filter id="roadGlow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="3" />
      </filter>
      <filter id="roadWakeBlur" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="2.2" />
      </filter>
    </defs>

    <path v-if="haloPathData" :d="haloPathData" class="aperture-layer__aura" />
    <path
      v-if="windowPathData"
      :d="windowPathData"
      class="aperture-layer__road aperture-layer__road--shadow"
    />
    <path
      v-if="windowPathData"
      :d="windowPathData"
      class="aperture-layer__road aperture-layer__road--body"
    />
    <path
      v-if="innerPathData"
      :d="innerPathData"
      class="aperture-layer__road aperture-layer__road--gloss"
    />
    <path
      v-if="windowPathData"
      :d="windowPathData"
      class="aperture-layer__road aperture-layer__road--rim"
    />
    <path
      v-if="innerPathData"
      :d="innerPathData"
      class="aperture-layer__road aperture-layer__road--inner-rim"
    />
    <path
      v-if="guidePathData"
      :d="guidePathData"
      :class="['aperture-layer__lane', 'aperture-layer__lane--glow', { 'is-active': guideActive }]"
    />
    <path
      v-if="guidePathData"
      :d="guidePathData"
      :class="['aperture-layer__lane', { 'is-active': guideActive }]"
    />
    <path
      v-if="wakePathData"
      :d="wakePathData"
      :class="['aperture-layer__wake', 'aperture-layer__wake--blur', { 'is-active': guideActive }]"
    />
    <path
      v-if="wakePathData"
      :d="wakePathData"
      :class="['aperture-layer__wake', { 'is-active': guideActive }]"
    />
    <path v-if="foldPathData" :d="foldPathData" class="aperture-layer__mark" />
  </svg>
</template>

<script setup>
defineProps({
  beadCircles: {
    type: Array,
    default: () => [],
  },
  facetPaths: {
    type: Array,
    default: () => [],
  },
  foldPathData: {
    type: String,
    default: '',
  },
  guideActive: {
    type: Boolean,
    default: false,
  },
  guidePathData: {
    type: String,
    default: '',
  },
  haloPathData: {
    type: String,
    default: '',
  },
  height: {
    type: Number,
    required: true,
  },
  innerPathData: {
    type: String,
    default: '',
  },
  sparkPaths: {
    type: Array,
    default: () => [],
  },
  wakePathData: {
    type: String,
    default: '',
  },
  windowPathData: {
    type: String,
    default: '',
  },
  width: {
    type: Number,
    required: true,
  },
})
</script>

<style scoped lang="scss">
.aperture-layer {
  --road-primary: var(--flow-road-primary, var(--bs-primary, #345cff));
  --road-surface-start: var(--flow-road-surface-start, #ffffff);
  --road-surface-mid: var(
    --flow-road-surface-mid,
    color-mix(in srgb, #ffffff 72%, var(--road-primary) 28%)
  );
  --road-surface-end: var(
    --flow-road-surface-end,
    color-mix(in srgb, #ffffff 60%, var(--road-primary) 40%)
  );
  --road-gloss-color: var(--flow-road-gloss-color, #ffffff);
  --road-edge-start: var(
    --flow-road-edge-start,
    color-mix(in srgb, var(--road-primary) 68%, #ffffff 32%)
  );
  --road-edge-end: var(--flow-road-edge-end, var(--road-primary));
  --road-lane-start: var(--flow-road-lane-start, #ffffff);
  --road-lane-mid: var(
    --flow-road-lane-mid,
    color-mix(in srgb, #ffffff 54%, var(--road-primary) 46%)
  );
  --road-lane-signal: var(--flow-road-lane-signal, #ff9d52);
  --road-lane-end: var(--flow-road-lane-end, #ffffff);
  --road-wake-start: var(--flow-road-wake-start, #ffffff);
  --road-wake-core: var(
    --flow-road-wake-core,
    color-mix(in srgb, #ffffff 24%, var(--road-primary) 76%)
  );
  --road-wake-end: var(--flow-road-wake-end, #ffffff);
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.aperture-layer__wake,
.aperture-layer__road,
.aperture-layer__lane,
.aperture-layer__mark {
  fill: none;
}

.aperture-layer__aura {
  fill: color-mix(in srgb, var(--road-primary) 8%, transparent);
  filter: url(#roadSoft);
}

.aperture-layer__road--shadow {
  fill: none;
  stroke: color-mix(in srgb, var(--road-primary) 22%, transparent);
  stroke-width: 4px;
  filter: url(#roadShadow);
  opacity: 0.14;
}

.aperture-layer__road--body {
  fill: none;
  stroke: color-mix(in srgb, #ffffff 62%, var(--road-primary) 38%);
  stroke-width: 1px;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.72;
}

.aperture-layer__road--gloss {
  fill: none;
  stroke: rgba(255, 255, 255, 0.38);
  stroke-width: 0.7px;
  stroke-dasharray: 14 16;
  opacity: 0.28;
}

.aperture-layer__road--rim {
  stroke: url(#roadEdge);
  stroke-width: 1.1px;
  opacity: 0.76;
}

.aperture-layer__road--inner-rim {
  stroke: color-mix(in srgb, #ffffff 88%, var(--road-primary) 12%);
  stroke-width: 0.72px;
  opacity: 0.4;
}

.aperture-layer__lane {
  stroke: url(#roadLane);
  stroke-width: 1.5px;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 10 16;
  opacity: 0.84;
}

.aperture-layer__lane--glow {
  stroke-width: 4px;
  filter: url(#roadGlow);
  opacity: 0.08;
}

.aperture-layer__lane.is-active {
  opacity: 1;
  animation: aperture-lane-run 1.2s linear infinite;
}

.aperture-layer__wake {
  stroke: url(#roadWake);
  stroke-width: 1.1px;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.34;
}

.aperture-layer__wake--blur {
  stroke-width: 3.4px;
  opacity: 0.06;
  filter: url(#roadWakeBlur);
}

.aperture-layer__wake.is-active {
  opacity: 0.52;
}

.aperture-layer__mark {
  stroke: color-mix(in srgb, var(--road-primary) 34%, transparent);
  stroke-width: 0.75px;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 2 14;
  opacity: 0.08;
}

@keyframes aperture-lane-run {
  to {
    stroke-dashoffset: -22;
  }
}
</style>
