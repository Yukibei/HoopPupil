<!--
  AiOrganicSphere - AI 有机球体动画组件
  用于 AI 聊天界面，通过有机变形动画反映 AI 的工作状态（空闲/思考/流式输出）。
  纯 CSS shape() + SVG filter 实现，无第三方依赖。
-->
<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps({
  /** 控制动画强度: idle / thinking / streaming */
  state: { type: String, default: 'idle' },
  /** 暗色主题 */
  isDark: { type: Boolean, default: false },
  /** 球体尺寸（px） */
  size: { type: Number, default: 120 }
})

// 状态对应的 depth 值
const DEPTH_MAP = {
  idle: 0.2,
  thinking: 0.5,
  streaming: 0.8,
}

// 状态对应的动画速率
const SPEED_MAP = {
  idle: 1,
  thinking: 2.5,
  streaming: 4,
}

const blobRef = ref(null)
const currentDepth = ref(DEPTH_MAP[props.state])
let animFrameId = 0

/** 平滑过渡 depth 值 */
function animateDepth() {
  const target = DEPTH_MAP[props.state] || 0.2
  const diff = target - currentDepth.value
  if (Math.abs(diff) > 0.001) {
    currentDepth.value += diff * 0.08
  } else {
    currentDepth.value = target
  }
  if (blobRef.value) {
    blobRef.value.style.setProperty('--depth', currentDepth.value.toFixed(3))
  }
  animFrameId = requestAnimationFrame(animateDepth)
}

/** 根据状态调整 CSS 动画速率 */
function updatePlaybackRate() {
  if (!blobRef.value) return
  const rate = SPEED_MAP[props.state] || 1
  const animations = blobRef.value.getAnimations()
  animations.forEach((anim) => {
    anim.playbackRate = rate
  })
}

watch(() => props.state, updatePlaybackRate)

onMounted(() => {
  animFrameId = requestAnimationFrame(animateDepth)
  requestAnimationFrame(updatePlaybackRate)
})

onUnmounted(() => {
  cancelAnimationFrame(animFrameId)
})

/** 球体容器尺寸样式 */
const wrapperStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
}))

/** 用于 SVG filter 的唯一 ID 前缀，避免多实例冲突 */
const filterId = `sphere-${Math.random().toString(36).slice(2, 8)}`
</script>

<template>
  <div class="sphere-root" :class="{ 'is-dark': isDark }">
    <!-- SVG Filters -->
    <svg width="0" height="0" aria-hidden="true">
      <defs>
        <filter :id="`${filterId}-grain`">
          <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="4" seed="42" result="noise" />
          <feColorMatrix in="noise" type="saturate" values="0" result="dn" />
          <feComponentTransfer in="dn" result="grain">
            <feFuncA type="discrete" tableValues="0 0 0 1 1" />
          </feComponentTransfer>
        </filter>
        <filter :id="`${filterId}-glow`" x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="30" result="blurred" />
          <feComponentTransfer in="blurred" result="bg">
            <feFuncA type="linear" slope="0.8" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode in="bg" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
    </svg>

    <!-- 球体 -->
    <div
      class="blob-wrapper"
      :style="wrapperStyle"
    >
      <div ref="blobRef" class="blob blob-shape" :style="wrapperStyle">
        <!-- 纹理叠加层（已禁用以保持清晰度） -->
        <!--
        <div
          class="grain-overlay"
          :style="{ filter: `url(#${filterId}-grain)` }"
        />
        -->
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ---- CSS 自定义属性动画注册 ---- */
@property --s1 {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}
@property --s2 {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}
@property --s3 {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}
@property --rotation {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}

/* 网格渐变颜色属性 - 还原原参考配色 */
@property --mesh-c-0 { syntax: "<color>"; inherits: false; initial-value: hsla(150.88, 62%, 73%, 1); }
@property --mesh-c-1 { syntax: "<color>"; inherits: false; initial-value: hsla(220, 100%, 72%, 1); }
@property --mesh-c-2 { syntax: "<color>"; inherits: false; initial-value: hsla(297.79, 100%, 55%, 0.49); }
@property --mesh-c-3 { syntax: "<color>"; inherits: false; initial-value: hsla(182, 72%, 68%, 1); }

/* 网格渐变位置属性 */
@property --mesh-x-0 { syntax: "<percentage>"; inherits: false; initial-value: 85%; }
@property --mesh-y-0 { syntax: "<percentage>"; inherits: false; initial-value: 80%; }
@property --mesh-x-1 { syntax: "<percentage>"; inherits: false; initial-value: 60%; }
@property --mesh-y-1 { syntax: "<percentage>"; inherits: false; initial-value: 24%; }
@property --mesh-x-2 { syntax: "<percentage>"; inherits: false; initial-value: 13%; }
@property --mesh-y-2 { syntax: "<percentage>"; inherits: false; initial-value: 82%; }
@property --mesh-x-3 { syntax: "<percentage>"; inherits: false; initial-value: 24%; }
@property --mesh-y-3 { syntax: "<percentage>"; inherits: false; initial-value: 7%; }

/* ---- 正弦波关键帧 ---- */
@keyframes s1 { to { --s1: 360deg; } }
@keyframes s2 { to { --s2: 360deg; } }
@keyframes s3 { to { --s3: 360deg; } }

/* ---- 网格渐变位置+颜色动画（还原原参考） ---- */
@keyframes mesh-gradient-light {
  0% {
    --mesh-x-0: 85%; --mesh-y-0: 80%;
    --mesh-c-0: hsla(154, 62%, 73%, 0.96);
    --mesh-c-1: hsla(220, 100%, 82%, 1);
    --mesh-c-2: hsla(298, 100%, 68%, 0.42);
    --mesh-c-3: hsla(182, 72%, 68%, 0.98);
    --mesh-x-1: 60%; --mesh-y-1: 24%;
    --mesh-x-2: 13%; --mesh-y-2: 82%;
    --mesh-x-3: 24%; --mesh-y-3: 7%;
  }
  100% {
    --mesh-x-0: 31%; --mesh-y-0: 94%;
    --mesh-c-0: hsla(174, 78%, 82%, 0.94);
    --mesh-c-1: hsla(220, 82%, 95%, 1);
    --mesh-c-2: hsla(274, 100%, 74%, 0.34);
    --mesh-c-3: hsla(198, 88%, 74%, 0.9);
    --mesh-x-1: 2%;  --mesh-y-1: 25%;
    --mesh-x-2: 98%; --mesh-y-2: 20%;
    --mesh-x-3: 95%; --mesh-y-3: 92%;
  }
}

@keyframes mesh-gradient-dark {
  0% {
    --mesh-x-0: 76%; --mesh-y-0: 78%;
    --mesh-c-0: hsla(344, 76%, 58%, 0.9);
    --mesh-c-1: hsla(18, 100%, 63%, 0.9);
    --mesh-c-2: hsla(262, 92%, 70%, 0.36);
    --mesh-c-3: hsla(198, 82%, 60%, 0.34);
    --mesh-x-1: 62%; --mesh-y-1: 20%;
    --mesh-x-2: 18%; --mesh-y-2: 84%;
    --mesh-x-3: 20%; --mesh-y-3: 10%;
  }
  100% {
    --mesh-x-0: 28%; --mesh-y-0: 92%;
    --mesh-c-0: hsla(6, 86%, 60%, 0.88);
    --mesh-c-1: hsla(38, 100%, 70%, 0.84);
    --mesh-c-2: hsla(280, 88%, 74%, 0.32);
    --mesh-c-3: hsla(215, 88%, 64%, 0.38);
    --mesh-x-1: 5%;  --mesh-y-1: 28%;
    --mesh-x-2: 95%; --mesh-y-2: 18%;
    --mesh-x-3: 92%; --mesh-y-3: 88%;
  }
}

/* ---- 纹理抖动 ---- */
@keyframes grain-jitter {
  0%   { transform: translate(1px, 6px); }
  10%  { transform: translate(-8px, 14px); }
  20%  { transform: translate(9px, 13px); }
  30%  { transform: translate(-10px, -11px); }
  40%  { transform: translate(14px, -7px); }
  50%  { transform: translate(-13px, -6px); }
  60%  { transform: translate(10px, 9px); }
  70%  { transform: translate(-14px, -8px); }
  80%  { transform: translate(9px, 6px); }
  90%  { transform: translate(-10px, 7px); }
  100% { transform: translate(14px, -9px); }
}

/* ---- 根容器 ---- */
.sphere-root {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

/* ---- 外发光包裹 ---- */
.blob-wrapper {
  position: relative;
  isolation: isolate;
  filter: drop-shadow(0 12px 20px rgba(59, 130, 246, 0.12));
}

.blob-wrapper::before,
.blob-wrapper::after {
  content: '';
  position: absolute;
  pointer-events: none;
  z-index: 0;
}

.blob-wrapper::before {
  inset: -12%;
  border-radius: 50%;
  background:
    radial-gradient(circle at 36% 32%, rgba(255, 255, 255, 0.82) 0%, rgba(147, 230, 210, 0.54) 20%, rgba(96, 165, 250, 0.28) 46%, rgba(216, 180, 254, 0.14) 62%, transparent 78%);
  filter: blur(14px);
  opacity: 0.92;
  transform: scale(1.04);
}

.blob-wrapper::after {
  top: 12%;
  right: 14%;
  left: 20%;
  height: 28%;
  border-radius: 999px;
  background: radial-gradient(circle at center, rgba(255, 255, 255, 0.84), rgba(255, 255, 255, 0.22) 48%, transparent 74%);
  mix-blend-mode: screen;
  opacity: 0.7;
  filter: blur(2px);
}

.sphere-root.is-dark .blob-wrapper {
  filter:
    drop-shadow(0 14px 22px rgba(9, 7, 13, 0.42))
    drop-shadow(0 0 18px rgba(224, 78, 95, 0.22))
    drop-shadow(0 0 34px rgba(92, 57, 184, 0.18));
}

.sphere-root.is-dark .blob-wrapper::before {
  background:
    radial-gradient(circle at 36% 30%, rgba(255, 224, 196, 0.4) 0%, rgba(255, 128, 74, 0.28) 18%, rgba(210, 54, 92, 0.22) 42%, rgba(93, 57, 184, 0.2) 62%, transparent 80%);
  filter: blur(16px);
}

.sphere-root.is-dark .blob-wrapper::after {
  background: radial-gradient(circle at center, rgba(255, 246, 238, 0.72), rgba(255, 182, 116, 0.24) 46%, transparent 74%);
  opacity: 0.58;
}

/* ---- 球体主体 ---- */
.blob {
  position: relative;
  z-index: 1;
  aspect-ratio: 1;
  overflow: hidden;
  --depth: 0.2;
  --rotation: 0deg;

  animation:
    s1 7s linear infinite,
    s2 11s linear infinite,
    s3 13s linear infinite,
    mesh-gradient-light 10s linear infinite alternate;

  transition: background-color 0.6s ease, box-shadow 0.6s ease, filter 0.6s ease;
}

/* 统一配色 - 还原原参考的绿+蓝+紫+青 mesh gradient */
.blob {
  background-color: hsla(194, 100%, 98%, 1);
  background-image:
    radial-gradient(circle at var(--mesh-x-0) var(--mesh-y-0), var(--mesh-c-0) 9%, transparent 55%),
    radial-gradient(circle at var(--mesh-x-1) var(--mesh-y-1), var(--mesh-c-1) 5%, transparent 72%),
    radial-gradient(circle at var(--mesh-x-2) var(--mesh-y-2), var(--mesh-c-2) 5%, transparent 52%),
    radial-gradient(circle at var(--mesh-x-3) var(--mesh-y-3), var(--mesh-c-3) 13%, transparent 68%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.74),
    inset 0 -12px 18px rgba(71, 124, 214, 0.08),
    0 16px 28px rgba(60, 130, 246, 0.14);
}

.sphere-root.is-dark .blob {
  background-color: hsl(245 18% 10%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    inset 0 -18px 28px rgba(0, 0, 0, 0.34),
    0 18px 30px rgba(10, 8, 14, 0.36);
  animation:
    s1 7s linear infinite,
    s2 11s linear infinite,
    s3 13s linear infinite,
    mesh-gradient-dark 10s linear infinite alternate;
}

/* ---- 有机变形（shape() 路径） ---- */
.blob-shape {
  --angle0: 0deg;
  --p1-0: 0deg;    --p2-0: 0deg;    --p3-0: 0deg;
  --angle1: 51.43deg;
  --p1-1: 137.5deg; --p2-1: 222.5deg; --p3-1: 360.1deg;
  --angle2: 102.86deg;
  --p1-2: 275deg;  --p2-2: 85deg;   --p3-2: 80.2deg;
  --angle3: 154.29deg;
  --p1-3: 52.5deg; --p2-3: 307.5deg; --p3-3: 200.3deg;
  --angle4: 205.71deg;
  --p1-4: 190deg;  --p2-4: 170deg;  --p3-4: 320.4deg;
  --angle5: 257.14deg;
  --p1-5: 327.5deg; --p2-5: 32.5deg; --p3-5: 80.5deg;
  --angle6: 308.57deg;
  --p1-6: 105deg;  --p2-6: 255deg;  --p3-6: 200.6deg;

  /* 7 个控制点的随机半径（三层正弦波叠加） */
  --rand0: calc(0.5 + 0.5 * (0.5 * sin(var(--s1) + var(--p1-0)) + 0.3 * sin(var(--s2) + var(--p2-0)) + 0.2 * sin(var(--s3) + var(--p3-0))));
  --d0: calc(50 * (1 - var(--depth)) + 50 * var(--rand0) * var(--depth));
  --x0: calc((50 + var(--d0) * cos(var(--rotation) + var(--angle0))) * 1%);
  --y0: calc((50 + var(--d0) * sin(var(--rotation) + var(--angle0))) * 1%);

  --rand1: calc(0.5 + 0.5 * (0.5 * sin(var(--s1) + var(--p1-1)) + 0.3 * sin(var(--s2) + var(--p2-1)) + 0.2 * sin(var(--s3) + var(--p3-1))));
  --d1: calc(50 * (1 - var(--depth)) + 50 * var(--rand1) * var(--depth));
  --x1: calc((50 + var(--d1) * cos(var(--rotation) + var(--angle1))) * 1%);
  --y1: calc((50 + var(--d1) * sin(var(--rotation) + var(--angle1))) * 1%);

  --rand2: calc(0.5 + 0.5 * (0.5 * sin(var(--s1) + var(--p1-2)) + 0.3 * sin(var(--s2) + var(--p2-2)) + 0.2 * sin(var(--s3) + var(--p3-2))));
  --d2: calc(50 * (1 - var(--depth)) + 50 * var(--rand2) * var(--depth));
  --x2: calc((50 + var(--d2) * cos(var(--rotation) + var(--angle2))) * 1%);
  --y2: calc((50 + var(--d2) * sin(var(--rotation) + var(--angle2))) * 1%);

  --rand3: calc(0.5 + 0.5 * (0.5 * sin(var(--s1) + var(--p1-3)) + 0.3 * sin(var(--s2) + var(--p2-3)) + 0.2 * sin(var(--s3) + var(--p3-3))));
  --d3: calc(50 * (1 - var(--depth)) + 50 * var(--rand3) * var(--depth));
  --x3: calc((50 + var(--d3) * cos(var(--rotation) + var(--angle3))) * 1%);
  --y3: calc((50 + var(--d3) * sin(var(--rotation) + var(--angle3))) * 1%);

  --rand4: calc(0.5 + 0.5 * (0.5 * sin(var(--s1) + var(--p1-4)) + 0.3 * sin(var(--s2) + var(--p2-4)) + 0.2 * sin(var(--s3) + var(--p3-4))));
  --d4: calc(50 * (1 - var(--depth)) + 50 * var(--rand4) * var(--depth));
  --x4: calc((50 + var(--d4) * cos(var(--rotation) + var(--angle4))) * 1%);
  --y4: calc((50 + var(--d4) * sin(var(--rotation) + var(--angle4))) * 1%);

  --rand5: calc(0.5 + 0.5 * (0.5 * sin(var(--s1) + var(--p1-5)) + 0.3 * sin(var(--s2) + var(--p2-5)) + 0.2 * sin(var(--s3) + var(--p3-5))));
  --d5: calc(50 * (1 - var(--depth)) + 50 * var(--rand5) * var(--depth));
  --x5: calc((50 + var(--d5) * cos(var(--rotation) + var(--angle5))) * 1%);
  --y5: calc((50 + var(--d5) * sin(var(--rotation) + var(--angle5))) * 1%);

  --rand6: calc(0.5 + 0.5 * (0.5 * sin(var(--s1) + var(--p1-6)) + 0.3 * sin(var(--s2) + var(--p2-6)) + 0.2 * sin(var(--s3) + var(--p3-6))));
  --d6: calc(50 * (1 - var(--depth)) + 50 * var(--rand6) * var(--depth));
  --x6: calc((50 + var(--d6) * cos(var(--rotation) + var(--angle6))) * 1%);
  --y6: calc((50 + var(--d6) * sin(var(--rotation) + var(--angle6))) * 1%);

  /* 中点（用于平滑曲线） */
  --mx0: calc((var(--x0) + var(--x1)) / 2); --my0: calc((var(--y0) + var(--y1)) / 2);
  --mx1: calc((var(--x1) + var(--x2)) / 2); --my1: calc((var(--y1) + var(--y2)) / 2);
  --mx2: calc((var(--x2) + var(--x3)) / 2); --my2: calc((var(--y2) + var(--y3)) / 2);
  --mx3: calc((var(--x3) + var(--x4)) / 2); --my3: calc((var(--y3) + var(--y4)) / 2);
  --mx4: calc((var(--x4) + var(--x5)) / 2); --my4: calc((var(--y4) + var(--y5)) / 2);
  --mx5: calc((var(--x5) + var(--x6)) / 2); --my5: calc((var(--y5) + var(--y6)) / 2);
  --mx6: calc((var(--x6) + var(--x0)) / 2); --my6: calc((var(--y6) + var(--y0)) / 2);

  /* 回退：简单圆形 */
  clip-path: circle(50%);
  transform: scale(calc(0.5 + var(--depth) * 0.5));
}

/* 渐进增强：支持 shape() 时使用有机变形 */
@supports (clip-path: shape(from 0% 0%, move to 100% 100%)) {
  .blob-shape {
    clip-path: content-box shape(
      from var(--mx6) var(--my6),
      curve to var(--mx0) var(--my0) with var(--x0) var(--y0),
      curve to var(--mx1) var(--my1) with var(--x1) var(--y1),
      curve to var(--mx2) var(--my2) with var(--x2) var(--y2),
      curve to var(--mx3) var(--my3) with var(--x3) var(--y3),
      curve to var(--mx4) var(--my4) with var(--x4) var(--y4),
      curve to var(--mx5) var(--my5) with var(--x5) var(--y5),
      curve to var(--mx6) var(--my6) with var(--x6) var(--y6)
    );
    border-radius: 0;
    transform: scale(calc(1 + var(--depth)));
  }
}

/* ---- 纹理叠加层 ---- */
.grain-overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  background: white;
  mix-blend-mode: multiply;
  opacity: 0.3;
  animation: grain-jitter 1s infinite steps(1);
}

.sphere-root.is-dark .grain-overlay {
  background: #333;
  mix-blend-mode: screen;
}

/* ---- Firefox 回退（不支持 SVG filter 动画） ---- */
@-moz-document url-prefix() {
  .blob-wrapper {
    filter: none !important;
  }
  .grain-overlay {
    filter: none !important;
    opacity: 0;
  }
}
</style>
