<template>
  <Transition name="champion-enter">
    <div v-if="visible" class="champion-overlay" @click="dismiss">
      <div class="champion-stage" @click.stop>
        <!-- 旋转星 + 奖杯动画 -->
        <slot name="animation">
          <div class="trophy-container">
            <!-- 旋转八角星底座 -->
            <div class="trophy-star-wrap">
              <div class="star-eight"></div>
            </div>
            <!-- 奖杯 SVG -->
            <svg class="trophy-svg" height="100" preserveAspectRatio="xMidYMid meet" viewBox="0 0 100 100" width="100" xmlns="http://www.w3.org/2000/svg">
              <path d="M62.11,53.93c22.582-3.125,22.304-23.471,18.152-29.929-4.166-6.444-10.36-2.153-10.36-2.153v-4.166H30.099v4.166s-6.194-4.291-10.36,2.153c-4.152,6.458-4.43,26.804,18.152,29.929l5.236,7.777v8.249s-.944,4.597-4.833,4.986c-3.903,.389-7.791,4.028-7.791,7.374h38.997c0-3.347-3.889-6.986-7.791-7.374-3.889-.389-4.833-4.986-4.833-4.986v-8.249l5.236-7.777Zm7.388-24.818s2.833-3.097,5.111-1.347c2.292,1.75,2.292,15.86-8.999,18.138l3.889-16.791Zm-44.108-1.347c2.278-1.75,5.111,1.347,5.111,1.347l3.889,16.791c-11.291-2.278-11.291-16.388-8.999-18.138Z" />
            </svg>
            <!-- 粒子 -->
            <div class="trophy-burst">
              <span v-for="i in 20" :key="i" class="burst-particle" :style="particleStyle(i)"></span>
            </div>
          </div>
        </slot>

        <div class="champion-content">
          <div class="champion-badge">NEW RECORD</div>
          <h2 class="champion-score">{{ score }}</h2>
          <p class="champion-prev" v-if="previousBest > 0">
            打破个人纪录 <span class="prev-score">{{ previousBest }}</span>
          </p>
          <p class="champion-prev" v-else>
            首次挑战成功！
          </p>

          <!-- 称号 -->
          <div class="champion-title" v-if="title" :style="{ color: title.color }">
            <span class="champion-title-icon">{{ title.icon }}</span>
            <span class="champion-title-label">{{ title.label }}</span>
          </div>

          <!-- 新称号解锁 -->
          <div class="champion-unlock" v-if="titleUpgraded">
            <div class="unlock-badge">TITLE UNLOCKED</div>
            <div class="unlock-title" :style="{ color: title.color }">
              {{ title.icon }} {{ title.label }}
            </div>
            <div class="unlock-desc">{{ title.description }}</div>
          </div>

          <button class="champion-btn" @click="dismiss">继续</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
const props = defineProps({
  visible: { type: Boolean, default: false },
  score: { type: Number, default: 0 },
  previousBest: { type: Number, default: 0 },
  title: { type: Object, default: null },
  titleUpgraded: { type: Boolean, default: false }
})

const emit = defineEmits(['close'])

function dismiss() {
  emit('close')
}

function particleStyle(i) {
  const angle = (i / 20) * 360
  const distance = 90 + Math.random() * 50
  const size = 4 + Math.random() * 5
  const delay = Math.random() * 0.4
  const hue = 38 + Math.random() * 24
  return {
    '--angle': `${angle}deg`,
    '--distance': `${distance}px`,
    '--size': `${size}px`,
    '--delay': `${delay}s`,
    '--hue': hue
  }
}
</script>

<style scoped>
.champion-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(0, 0, 0, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(6px);
}

.champion-stage {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

/* ── 奖杯 + 旋转星组合 ── */
.trophy-container {
  position: relative;
  width: 180px;
  height: 180px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.trophy-star-wrap {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: star-drop-in 0.7s 0.15s ease-out both;
}

@keyframes star-drop-in {
  0% { transform: scale(0.3) rotate(-40deg); opacity: 0; }
  70% { transform: scale(1.1) rotate(5deg); opacity: 1; }
  100% { transform: scale(1) rotate(0deg); opacity: 1; }
}

.star-eight {
  background: #efd510;
  width: 140px;
  height: 140px;
  position: relative;
  animation: star-spin 3s ease-in-out infinite;
}

.star-eight::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  height: 140px;
  width: 140px;
  background: #efd510;
  transform: rotate(135deg);
}

@keyframes star-spin {
  0% { transform: rotate(0deg); }
  50% { transform: rotate(340deg); }
  100% { transform: rotate(360deg); }
}

.trophy-svg {
  position: relative;
  z-index: 2;
  fill: #e94822;
  width: 100px;
  height: 100px;
  filter: drop-shadow(0 4px 16px rgba(233, 72, 34, 0.5));
  animation: trophy-enter 0.6s 0.3s ease-out both, trophy-sway 2s 1s ease-in-out infinite;
}

@keyframes trophy-enter {
  0% { transform: scale(0) rotate(-15deg); opacity: 0; }
  60% { transform: scale(1.15) rotate(4deg); opacity: 1; }
  100% { transform: scale(1) rotate(0deg); opacity: 1; }
}

@keyframes trophy-sway {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(-5deg); }
  75% { transform: rotate(5deg); }
}

/* ── 粒子爆发 ── */
.trophy-burst {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
}

.burst-particle {
  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--size);
  height: var(--size);
  background: hsl(var(--hue), 90%, 58%);
  border-radius: 50%;
  animation: burst-fly 0.9s var(--delay) ease-out both;
}

@keyframes burst-fly {
  0% {
    transform: translate(-50%, -50%) scale(1);
    opacity: 1;
  }
  100% {
    transform:
      translate(
        calc(-50% + cos(var(--angle)) * var(--distance)),
        calc(-50% + sin(var(--angle)) * var(--distance))
      )
      scale(0);
    opacity: 0;
  }
}

/* ── 内容区 ── */
.champion-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}

.champion-badge {
  background: linear-gradient(135deg, #f59e0b, #e94822);
  color: #fff;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.15em;
  padding: 4px 18px;
  border-radius: 20px;
  animation: badge-pulse 1.5s ease-in-out infinite;
}

@keyframes badge-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.4); }
  50% { box-shadow: 0 0 0 8px rgba(245, 158, 11, 0); }
}

.champion-score {
  font-size: 56px;
  font-weight: 800;
  color: #fff;
  margin: 0;
  font-variant-numeric: tabular-nums;
  text-shadow: 0 0 30px rgba(245, 158, 11, 0.5);
}

.champion-prev {
  color: rgba(255, 255, 255, 0.65);
  font-size: 14px;
  margin: 0;
}

.prev-score {
  text-decoration: line-through;
  color: rgba(255, 255, 255, 0.4);
}

.champion-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 18px;
  font-weight: 700;
  margin-top: 4px;
}

.champion-title-icon {
  font-size: 22px;
}

/* ── 新称号解锁 ── */
.champion-unlock {
  margin-top: 8px;
  padding: 12px 20px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  animation: unlock-pop 0.4s 0.6s ease-out both;
}

@keyframes unlock-pop {
  0% { transform: scale(0.8); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

.unlock-badge {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #a78bfa;
}

.unlock-title {
  font-size: 20px;
  font-weight: 800;
}

.unlock-desc {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.champion-btn {
  margin-top: 14px;
  padding: 10px 44px;
  border: none;
  border-radius: 24px;
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s;
}

.champion-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(245, 158, 11, 0.4);
}

/* ── 入场/退场过渡 ── */
.champion-enter-enter-active {
  transition: opacity 0.3s ease;
}

.champion-enter-enter-active .champion-stage {
  animation: stage-in 0.4s ease-out;
}

.champion-enter-leave-active {
  transition: opacity 0.25s ease;
}

.champion-enter-enter-from,
.champion-enter-leave-to {
  opacity: 0;
}

@keyframes stage-in {
  0% { transform: scale(0.85); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
</style>
