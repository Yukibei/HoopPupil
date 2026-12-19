<template>
  <transition name="calib-fade">
    <div v-if="visible" class="calibration-overlay" :class="{ 'is-dark': isDark }" ref="overlayRef">

      <!-- ── 手动标记模式：可拖动篮筐框 ── -->
      <template v-if="phase === 'manual'">
        <div
          class="manual-hoop-box"
          :style="manualBoxStyle"
          @pointerdown.prevent="onDragStart"
        >
          <div class="manual-hoop-ring"></div>
          <div class="manual-hoop-label">拖动调整篮筐位置</div>
        </div>
        <div class="manual-bottom-bar">
          <p class="calib-message">{{ message }}</p>
          <div class="calib-actions">
            <button class="calib-btn calib-btn--confirm" @click="confirmManual">确认位置</button>
            <button class="calib-btn calib-btn--skip" @click="$emit('skip')">跳过</button>
          </div>
        </div>
      </template>

      <!-- ── 其他阶段：居中状态面板 ── -->
      <template v-else>
        <div class="calib-status">
          <div class="calib-phase-icon" :class="`calib-phase--${phase}`">
            <svg v-if="phase === 'detecting' || phase === 'confirming'" class="calib-spinner" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" stroke-width="2.5"
                stroke-dasharray="70 30" stroke-linecap="round" />
            </svg>
            <span v-else-if="phase === 'calibrated'" class="calib-check">&#x2713;</span>
            <span v-else-if="phase === 'failed'" class="calib-excl">!</span>
            <span v-else class="calib-dot">&#x25CF;</span>
          </div>
          <p class="calib-message">{{ message }}</p>
        </div>

        <div v-if="phase === 'detecting' || phase === 'confirming'" class="calib-progress-wrap">
          <div class="calib-progress-bar">
            <div class="calib-progress-fill" :style="{ width: `${progress}%` }"></div>
          </div>
          <span class="calib-progress-label">{{ progress }}%</span>
        </div>

        <div class="calib-actions">
          <button v-if="phase === 'failed' || phase === 'detecting'" class="calib-btn calib-btn--manual" @click="$emit('manual')">
            手动标记篮筐
          </button>
          <button v-if="phase === 'calibrated'" class="calib-btn calib-btn--confirm" @click="$emit('confirm')">
            开始训练
          </button>
          <button v-if="phase === 'calibrated' && fromCache" class="calib-btn calib-btn--recalib" @click="$emit('recalibrate')">
            重新校准
          </button>
          <button v-if="phase === 'failed'" class="calib-btn calib-btn--skip" @click="$emit('skip')">
            跳过，使用默认
          </button>
        </div>

        <p v-if="phase === 'failed'" class="calib-recover-hint">将篮筐移入画面后将自动重新检测</p>

        <ul class="calib-tips">
          <li>篮筐需完整出现在画面上方</li>
          <li>保持摄像头固定不动</li>
          <li>避免强逆光环境</li>
        </ul>
      </template>
    </div>
  </transition>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  phase: { type: String, default: 'idle' },
  message: { type: String, default: '' },
  progress: { type: Number, default: 0 },
  fromCache: { type: Boolean, default: false },
  isDark: { type: Boolean, default: false },
})

const emit = defineEmits(['confirm', 'manual', 'recalibrate', 'skip', 'set-hoop'])

const overlayRef = ref(null)

// ── 手动标记：可拖动篮筐框 ──────────────────────────
// 归一化坐标 (0-1)，默认画面上方中央
const manualBox = reactive({ x: 0.38, y: 0.12, w: 0.24, h: 0.16 })

const manualBoxStyle = computed(() => ({
  left: `${manualBox.x * 100}%`,
  top: `${manualBox.y * 100}%`,
  width: `${manualBox.w * 100}%`,
  height: `${manualBox.h * 100}%`,
}))

let dragOffset = { dx: 0, dy: 0 }

function onDragStart(e) {
  const rect = overlayRef.value?.getBoundingClientRect()
  if (!rect) return
  const px = (e.clientX - rect.left) / rect.width
  const py = (e.clientY - rect.top) / rect.height
  dragOffset = { dx: px - manualBox.x, dy: py - manualBox.y }
  document.addEventListener('pointermove', onDragMove)
  document.addEventListener('pointerup', onDragEnd)
}

function onDragMove(e) {
  const rect = overlayRef.value?.getBoundingClientRect()
  if (!rect) return
  const px = (e.clientX - rect.left) / rect.width
  const py = (e.clientY - rect.top) / rect.height
  manualBox.x = Math.max(0, Math.min(1 - manualBox.w, px - dragOffset.dx))
  manualBox.y = Math.max(0, Math.min(1 - manualBox.h, py - dragOffset.dy))
}

function onDragEnd() {
  document.removeEventListener('pointermove', onDragMove)
  document.removeEventListener('pointerup', onDragEnd)
}

function confirmManual() {
  emit('set-hoop', {
    x: manualBox.x,
    y: manualBox.y,
    w: manualBox.w,
    h: manualBox.h,
    source: 'manual',
  })
}
</script>

<style scoped>
.calibration-overlay {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  background: rgba(15, 23, 42, 0.68);
  backdrop-filter: blur(6px);
  border-radius: 24px;
  padding: 24px;
  text-align: center;
  color: #f1f5f9;
}

.calibration-overlay.is-dark {
  background: rgba(0, 0, 0, 0.75);
}

/* ── 手动标记框 ── */

.manual-hoop-box {
  position: absolute;
  border: 2.5px dashed rgba(59, 130, 246, 0.8);
  border-radius: 8px;
  cursor: grab;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  touch-action: none;
  z-index: 25;
  background: rgba(59, 130, 246, 0.08);
  transition: border-color 0.2s;
}

.manual-hoop-box:active {
  cursor: grabbing;
  border-color: rgba(34, 197, 94, 0.9);
}

.manual-hoop-ring {
  width: 60%;
  height: 4px;
  border-radius: 2px;
  background: rgba(239, 68, 68, 0.6);
}

.manual-hoop-label {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.7);
  pointer-events: none;
}

.manual-bottom-bar {
  position: absolute;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  z-index: 26;
}

/* ── 状态面板 ── */

.calib-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.calib-phase-icon {
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
}

.calib-phase--detecting,
.calib-phase--confirming { color: #60a5fa; }
.calib-phase--calibrated { background: rgba(34, 197, 94, 0.2); color: #22c55e; }
.calib-phase--failed { background: rgba(239, 68, 68, 0.2); color: #ef4444; }

.calib-spinner {
  width: 38px;
  height: 38px;
  animation: calibSpin 1.2s linear infinite;
}
@keyframes calibSpin { to { transform: rotate(360deg); } }

.calib-check, .calib-excl {
  font-size: 24px;
  font-weight: 800;
}

.calib-message {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  max-width: 300px;
}

.calib-progress-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 200px;
}

.calib-progress-bar {
  flex: 1;
  height: 5px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.15);
  overflow: hidden;
}

.calib-progress-fill {
  height: 100%;
  border-radius: 3px;
  background: linear-gradient(90deg, #3b82f6, #22c55e);
  transition: width 0.3s ease;
}

.calib-progress-label {
  font-size: 11px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.65);
  min-width: 32px;
}

.calib-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}

.calib-btn {
  padding: 8px 18px;
  border: none;
  border-radius: 18px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.15s ease;
}
.calib-btn:hover { transform: translateY(-1px); }

.calib-btn--confirm {
  background: linear-gradient(135deg, #22c55e, #16a34a);
  color: #fff;
  box-shadow: 0 6px 16px rgba(34, 197, 94, 0.3);
}
.calib-btn--manual {
  background: rgba(255, 255, 255, 0.12);
  color: #f1f5f9;
  border: 1px solid rgba(255, 255, 255, 0.2);
}
.calib-btn--recalib {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.12);
}
.calib-btn--skip {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.6);
}

.calib-recover-hint {
  margin: 0;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.45);
  font-style: italic;
  animation: calib-hint-pulse 2s ease-in-out infinite;
}
@keyframes calib-hint-pulse {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 0.85; }
}

.calib-tips {
  list-style: none;
  margin: 4px 0 0;
  padding: 0;
  display: flex;
  gap: 14px;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.4);
}
.calib-tips li::before { content: "\25B8 "; }

.calib-fade-enter-active { transition: opacity 0.3s ease; }
.calib-fade-leave-active { transition: opacity 0.2s ease; }
.calib-fade-enter-from,
.calib-fade-leave-to { opacity: 0; }
</style>
