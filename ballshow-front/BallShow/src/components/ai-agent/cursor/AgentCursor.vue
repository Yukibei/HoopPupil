<template>
  <teleport to="body">
    <div
      class="agent-target-cursor"
      :class="[`is-${state}`, { 'is-visible': visible, 'is-focused': targetFrame.active }]"
      :style="cursorStyle"
      aria-hidden="true"
    >
      <div class="agent-pointer-shell">
        <svg class="agent-pointer-svg" viewBox="0 0 32 32" aria-hidden="true">
          <path
            class="agent-pointer-shape"
            d="M 8.0410156 3.7070312 C 7.6598868 3.7547633 7.3183714 3.9253258 7.0351562 4.1640625 A 1.0001 1.0001 0 0 0 6.859375 4.296875 C 4.3042071 6.6687608 4.21864 8.4901891 4.3222656 9.1464844 A 1.0001 1.0001 0 0 0 4.3242188 9.1601562 C 5.2938207 14.765649 6.7231274 20.19995 8.9785156 25.964844 C 9.5129194 27.335705 11.348481 27.696441 12.376953 26.667969 A 1.0001 1.0001 0 0 0 12.382812 26.662109 C 13.532329 25.495688 14.241227 24.270289 14.933594 23.072266 C 16.362389 24.556147 17.728018 25.934243 19.306641 27.330078 A 1.0001 1.0001 0 0 0 19.310547 27.332031 C 20.357625 28.248225 21.883312 28.378441 23.072266 27.667969 C 23.688766 27.300232 24.287938 26.874917 24.800781 26.429688 L 24.804688 26.425781 C 27.31261 24.271122 27.691406 21.130859 27.691406 21.130859 A 1.0001 1.0001 0 0 0 27.677734 20.751953 C 27.663653 20.243539 27.499649 19.740825 27.144531 19.333984 L 27.142578 19.332031 C 25.636278 17.602064 24.017832 15.981075 22.367188 14.386719 C 23.542707 13.667541 24.714201 12.975568 25.894531 11.917969 L 25.894531 11.916016 C 26.922521 11.000314 26.724942 9.1877939 25.421875 8.6152344 A 1.0001 1.0001 0 0 0 25.419922 8.6132812 C 19.724545 6.1248309 14.084788 4.3921518 8.5136719 3.7070312 L 8.5117188 3.7070312 C 8.3508875 3.6870977 8.1936567 3.6879147 8.0410156 3.7070312 z M 8.3164062 5.703125 C 13.611098 6.3599931 19.035168 8.0155502 24.5625 10.425781 C 23.186908 11.659071 21.829815 12.506349 20.335938 13.376953 A 1.0001 1.0001 0 0 0 20.15625 14.96875 C 22.083206 16.777124 23.909893 18.663102 25.636719 20.646484 A 1.0001 1.0001 0 0 0 25.636719 20.648438 C 25.701939 20.722977 25.71874 20.849346 25.65625 20.96875 C 25.65625 20.96875 25.65625 20.970703 25.65625 20.970703 C 25.151907 21.909406 24.473095 22.597036 23.53125 23.097656 C 23.411201 23.161516 23.283978 23.143745 23.208984 23.078125 A 1.0001 1.0001 0 0 0 23.205078 23.074219 C 21.182635 21.318146 19.259047 19.453866 17.431641 17.498047 A 1.0001 1.0001 0 0 0 15.847656 17.658203 C 14.883052 19.23476 14.211327 20.635968 13.027344 21.837891 A 1.0001 1.0001 0 0 0 13.025391 21.839844 C 13.003331 21.862324 13.002028 21.855598 12.986328 21.861328 C 10.846951 16.383449 9.2296114 10.989313 8.3164062 5.703125 z M 6.6582031 7.7089844 C 7.6378493 12.642636 9.1784964 17.630774 11.148438 22.664062 C 11.339595 23.152577 11.733266 23.520775 12.177734 23.71875 C 11.816171 24.256036 11.432557 24.772624 10.960938 25.251953 C 10.910858 25.300713 10.867758 25.305041 10.841797 25.238281 A 1.0001 1.0001 0 0 0 10.841797 25.236328 C 8.6390027 19.605913 7.2472187 14.323619 6.296875 8.8339844 L 6.296875 8.8320312 C 6.3233506 9.0007426 6.2189434 8.5549502 6.6582031 7.7089844 z M 16.916016 19.777344 C 18.515584 21.435363 20.146556 23.067445 21.890625 24.582031 C 22.276629 24.919784 22.7504 25.091066 23.232422 25.121094 C 22.872504 25.409471 22.467716 25.700144 22.046875 25.951172 C 21.596446 26.220331 21.023739 26.170659 20.630859 25.828125 L 20.628906 25.828125 C 18.943101 24.337324 17.504734 22.936859 15.972656 21.322266 C 16.311206 20.806829 16.620673 20.288623 16.916016 19.777344 z"
          />
          <path
            class="agent-pointer-rim"
            d="M 8.0410156 3.7070312 C 7.6598868 3.7547633 7.3183714 3.9253258 7.0351562 4.1640625 A 1.0001 1.0001 0 0 0 6.859375 4.296875 C 4.3042071 6.6687608 4.21864 8.4901891 4.3222656 9.1464844 A 1.0001 1.0001 0 0 0 4.3242188 9.1601562 C 5.2938207 14.765649 6.7231274 20.19995 8.9785156 25.964844 C 9.5129194 27.335705 11.348481 27.696441 12.376953 26.667969 A 1.0001 1.0001 0 0 0 12.382812 26.662109 C 13.532329 25.495688 14.241227 24.270289 14.933594 23.072266 C 16.362389 24.556147 17.728018 25.934243 19.306641 27.330078 A 1.0001 1.0001 0 0 0 19.310547 27.332031 C 20.357625 28.248225 21.883312 28.378441 23.072266 27.667969 C 23.688766 27.300232 24.287938 26.874917 24.800781 26.429688 L 24.804688 26.425781 C 27.31261 24.271122 27.691406 21.130859 27.691406 21.130859 A 1.0001 1.0001 0 0 0 27.677734 20.751953 C 27.663653 20.243539 27.499649 19.740825 27.144531 19.333984 L 27.142578 19.332031 C 25.636278 17.602064 24.017832 15.981075 22.367188 14.386719 C 23.542707 13.667541 24.714201 12.975568 25.894531 11.917969 L 25.894531 11.916016 C 26.922521 11.000314 26.724942 9.1877939 25.421875 8.6152344 A 1.0001 1.0001 0 0 0 25.419922 8.6132812 C 19.724545 6.1248309 14.084788 4.3921518 8.5136719 3.7070312 L 8.5117188 3.7070312 C 8.3508875 3.6870977 8.1936567 3.6879147 8.0410156 3.7070312 z M 8.3164062 5.703125 C 13.611098 6.3599931 19.035168 8.0155502 24.5625 10.425781 C 23.186908 11.659071 21.829815 12.506349 20.335938 13.376953 A 1.0001 1.0001 0 0 0 20.15625 14.96875 C 22.083206 16.777124 23.909893 18.663102 25.636719 20.646484 A 1.0001 1.0001 0 0 0 25.636719 20.648438 C 25.701939 20.722977 25.71874 20.849346 25.65625 20.96875 C 25.65625 20.96875 25.65625 20.970703 25.65625 20.970703 C 25.151907 21.909406 24.473095 22.597036 23.53125 23.097656 C 23.411201 23.161516 23.283978 23.143745 23.208984 23.078125 A 1.0001 1.0001 0 0 0 23.205078 23.074219 C 21.182635 21.318146 19.259047 19.453866 17.431641 17.498047 A 1.0001 1.0001 0 0 0 15.847656 17.658203 C 14.883052 19.23476 14.211327 20.635968 13.027344 21.837891 A 1.0001 1.0001 0 0 0 13.025391 21.839844 C 13.003331 21.862324 13.002028 21.855598 12.986328 21.861328 C 10.846951 16.383449 9.2296114 10.989313 8.3164062 5.703125 z M 6.6582031 7.7089844 C 7.6378493 12.642636 9.1784964 17.630774 11.148438 22.664062 C 11.339595 23.152577 11.733266 23.520775 12.177734 23.71875 C 11.816171 24.256036 11.432557 24.772624 10.960938 25.251953 C 10.910858 25.300713 10.867758 25.305041 10.841797 25.238281 A 1.0001 1.0001 0 0 0 10.841797 25.236328 C 8.6390027 19.605913 7.2472187 14.323619 6.296875 8.8339844 L 6.296875 8.8320312 C 6.3233506 9.0007426 6.2189434 8.5549502 6.6582031 7.7089844 z M 16.916016 19.777344 C 18.515584 21.435363 20.146556 23.067445 21.890625 24.582031 C 22.276629 24.919784 22.7504 25.091066 23.232422 25.121094 C 22.872504 25.409471 22.467716 25.700144 22.046875 25.951172 C 21.596446 26.220331 21.023739 26.170659 20.630859 25.828125 L 20.628906 25.828125 C 18.943101 24.337324 17.504734 22.936859 15.972656 21.322266 C 16.311206 20.806829 16.620673 20.288623 16.916016 19.777344 z"
          />
        </svg>
      </div>

      <span class="agent-pointer-focus" />
      <span v-if="showPlace" class="agent-pointer-pulse" />
      <span v-if="showCircle" class="agent-pointer-lock" />
      <span v-if="showRipple" class="agent-pointer-ripple-core" />
      <span v-if="showRipple" class="agent-pointer-ripple" />
      <span v-if="showRipple" class="agent-pointer-ripple ripple-echo" />
    </div>
  </teleport>
</template>

<script setup>
import { computed } from 'vue'
import { CURSOR_MOVE_DURATION_MS } from './cursorTimings.js'

const props = defineProps({
  visible: { type: Boolean, default: false },
  position: { type: Object, default: () => ({ x: 0, y: 0 }) },
  targetFrame: {
    type: Object,
    default: () => ({ width: 36, height: 36, offsetX: -18, offsetY: -18, radius: 18, active: false })
  },
  state: {
    type: String,
    default: 'idle',
    validator: (value) => ['idle', 'moving', 'clicking'].includes(value)
  },
  showRipple: { type: Boolean, default: false },
  showCircle: { type: Boolean, default: false },
  showPlace: { type: Boolean, default: false }
})

const cursorStyle = computed(() => ({
  transform: `translate(${props.position.x}px, ${props.position.y}px)`,
  visibility: props.visible ? 'visible' : 'hidden',
  opacity: props.visible ? 1 : 0,
  transitionDuration: props.state === 'moving' ? `${CURSOR_MOVE_DURATION_MS}ms` : undefined
}))
</script>

<style scoped>
.agent-target-cursor {
  --pointer-fill: #111111;
  --pointer-stroke: rgba(17, 17, 17, 0.98);
  --pointer-rim: rgba(255, 255, 255, 0.32);
  --pointer-shadow: rgba(10, 20, 36, 0.1);
  --pointer-ripple: rgba(59, 130, 246, 0.42);
  --pointer-ripple-strong: rgba(59, 130, 246, 0.58);
  --pointer-ripple-core: rgba(96, 165, 250, 0.26);
  --pointer-ripple-glow: rgba(96, 165, 250, 0.18);
  position: fixed;
  top: 0;
  left: 0;
  width: 0;
  height: 0;
  z-index: 2400;
  pointer-events: none;
  will-change: transform, opacity;
  transition: transform 0.18s cubic-bezier(0.33, 1, 0.68, 1), opacity 0.18s ease;
}

:global(html.dark) .agent-target-cursor,
:global(html.theme-dark) .agent-target-cursor,
:global(body.dark) .agent-target-cursor,
:global(body.theme-dark) .agent-target-cursor {
  --pointer-fill: #ffffff;
  --pointer-stroke: rgba(255, 255, 255, 0.98);
  --pointer-rim: rgba(0, 0, 0, 0.28);
  --pointer-shadow: rgba(255, 255, 255, 0.08);
  --pointer-ripple: rgba(248, 113, 113, 0.44);
  --pointer-ripple-strong: rgba(248, 113, 113, 0.62);
  --pointer-ripple-core: rgba(248, 113, 113, 0.24);
  --pointer-ripple-glow: rgba(248, 113, 113, 0.18);
}

.agent-pointer-shell,
.agent-pointer-focus,
.agent-pointer-pulse,
.agent-pointer-lock,
.agent-pointer-ripple-core,
.agent-pointer-ripple {
  position: absolute;
  left: 0;
  top: 0;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.agent-pointer-shell {
  width: 22px;
  height: 22px;
  transform: translate(-20%, -17%);
  filter: drop-shadow(0 1px 2px var(--pointer-shadow));
  transform-origin: 18% 14%;
}

.agent-pointer-svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  shape-rendering: geometricPrecision;
}

.agent-pointer-shape {
  fill: var(--pointer-fill);
  stroke: var(--pointer-stroke);
  stroke-width: 1.28;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.agent-pointer-rim {
  fill: none;
  stroke: var(--pointer-rim);
  stroke-width: 0.4;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.agent-pointer-focus,
.agent-pointer-pulse,
.agent-pointer-lock,
.agent-pointer-ripple-core,
.agent-pointer-ripple {
  border-radius: 999px;
}

.agent-pointer-focus {
  width: 12px;
  height: 12px;
  background: radial-gradient(circle, var(--pointer-ripple-strong) 0%, transparent 72%);
  opacity: 0;
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.agent-pointer-pulse {
  width: 22px;
  height: 22px;
  background: radial-gradient(circle, var(--pointer-ripple-strong) 0%, transparent 72%);
  animation: pointer-pulse 0.5s ease-out forwards;
}

.agent-pointer-lock {
  width: 44px;
  height: 44px;
  border: 1.4px solid var(--pointer-ripple);
  animation: pointer-lock 0.76s ease-out forwards;
}

.agent-pointer-ripple-core {
  width: 18px;
  height: 18px;
  background: radial-gradient(circle, var(--pointer-ripple-strong) 0%, var(--pointer-ripple-core) 42%, transparent 74%);
  box-shadow: 0 0 0 4px var(--pointer-ripple-glow);
  animation: pointer-ripple-core 0.36s ease-out forwards;
}

.agent-pointer-ripple {
  width: 30px;
  height: 30px;
  border: 1.6px solid var(--pointer-ripple-strong);
  box-shadow: 0 0 0 2px var(--pointer-ripple-glow);
  animation: pointer-ripple 0.42s ease-out forwards;
}

.ripple-echo {
  animation-delay: 60ms;
}

.agent-target-cursor.is-focused .agent-pointer-focus {
  opacity: 1;
  transform: translate(-50%, -50%) scale(1.14);
}

.agent-target-cursor.is-clicking .agent-pointer-shell {
  animation: pointer-click 0.2s ease-out forwards;
}

@keyframes pointer-click {
  0% { transform: translate(-20%, -17%) scale(1); }
  48% { transform: translate(-19%, -15%) scale(0.9); }
  100% { transform: translate(-20%, -17%) scale(1); }
}

@keyframes pointer-pulse {
  0% { transform: translate(-50%, -50%) scale(0.7); opacity: 0.9; }
  100% { transform: translate(-50%, -50%) scale(1.4); opacity: 0; }
}

@keyframes pointer-lock {
  0% { transform: translate(-50%, -50%) scale(0.72); opacity: 0.84; }
  100% { transform: translate(-50%, -50%) scale(1.06); opacity: 0; }
}

@keyframes pointer-ripple-core {
  0% { transform: translate(-50%, -50%) scale(0.46); opacity: 0.95; }
  100% { transform: translate(-50%, -50%) scale(1.18); opacity: 0; }
}

@keyframes pointer-ripple {
  0% { transform: translate(-50%, -50%) scale(0.62); opacity: 0.98; }
  100% { transform: translate(-50%, -50%) scale(1.34); opacity: 0; }
}
</style>
