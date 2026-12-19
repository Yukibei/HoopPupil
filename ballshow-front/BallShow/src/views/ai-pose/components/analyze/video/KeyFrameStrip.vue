<template>
  <div class="keyframe-strip">
    <h4 class="strip-title">
      <el-icon><Film /></el-icon>
      关键帧
    </h4>
    <div class="strip-scroll" ref="scrollRef">
      <div
        v-for="(frame, idx) in frames"
        :key="frame.frameIndex"
        class="frame-item"
        :class="{ selected: idx === selectedIndex }"
        @click="handleSelect(idx)"
      >
        <div class="frame-thumb-wrap">
          <SkeletonCanvas
            v-if="frame.thumbnailUrl"
            :image-url="frame.thumbnailUrl"
            :keypoints="frame.keypoints || []"
            :width="104"
            :height="66"
            :show-labels="showLabels"
          />
          <div v-else class="frame-thumb frame-thumb-placeholder">
            <el-icon class="placeholder-icon"><Picture /></el-icon>
            <span class="placeholder-text">加载中</span>
          </div>
        </div>
        <span class="frame-time">{{ formatTime(frame.timestampSec) }}</span>
        <span class="frame-idx">{{ frame.frameIndex }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Film, Picture } from '@element-plus/icons-vue'
import SkeletonCanvas from '../../SkeletonCanvas.vue'

const props = defineProps({
  frames: { type: Array, default: () => [] },
  selectedIndex: { type: Number, default: 0 },
  showLabels: { type: Boolean, default: true }
})

const emit = defineEmits(['select'])

function handleSelect(idx) {
  emit('select', idx)
}

function formatTime(sec) {
  if (sec == null) return '--'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}
</script>

<style scoped>
.keyframe-strip {
  background:
    radial-gradient(circle, rgba(148, 163, 184, 0.22) 1.1px, transparent 1.2px),
    linear-gradient(155deg, rgba(255, 255, 255, 0.98), rgba(241, 245, 249, 0.95));
  background-size: 22px 22px, 100% 100%;
  border: 1px solid rgba(191, 219, 254, 0.85);
  border-radius: 16px;
  padding: 16px;
  box-shadow: 0 8px 20px rgba(148, 163, 184, 0.24);
}

.strip-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 12px;
}

.strip-title .el-icon { color: #f59e0b; }

.strip-scroll { display: flex; gap: 10px; overflow-x: auto; padding-bottom: 6px; }
.strip-scroll::-webkit-scrollbar { height: 4px; }
.strip-scroll::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.5); border-radius: 2px; }

.frame-item {
  flex-shrink: 0;
  width: 104px;
  cursor: pointer;
  border-radius: 12px;
  border: 1px solid rgba(191, 219, 254, 0.85);
  overflow: hidden;
  transition: all 0.22s;
  text-align: center;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.98), rgba(241, 245, 249, 0.95));
}

.frame-item:hover {
  border-color: rgba(125, 211, 252, 0.75);
  transform: translateY(-2px);
}

.frame-item.selected {
  border-color: #7dd3fc;
  box-shadow: 0 0 0 1px rgba(125, 211, 252, 0.35), 0 6px 14px rgba(14, 165, 233, 0.2);
}

.frame-thumb-wrap { width: 100%; height: 66px; overflow: hidden; background: rgba(0, 0, 0, 0.06); }
.frame-thumb { width: 100%; height: 66px; object-fit: cover; display: block; }
.frame-thumb-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  color: #94a3b8;
  font-size: 10px;
}
.frame-thumb-placeholder .placeholder-icon { font-size: 20px; }
.frame-time { display: block; font-size: 11px; color: #334155; padding: 4px 0 0; }
.frame-idx { display: block; font-size: 10px; color: #64748b; padding-bottom: 4px; }

.frame-thumb-wrap :deep(.skeleton-canvas-wrap) {
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
}

.frame-thumb-wrap :deep(.skeleton-canvas) {
  width: 100%;
  height: 100%;
  border-radius: 0;
}

:global(html.dark) .keyframe-strip,
:global(html.theme-dark) .keyframe-strip,
:global(body.dark) .keyframe-strip,
:global(body.theme-dark) .keyframe-strip,
:global(.dark) .keyframe-strip,
:global(.theme-dark) .keyframe-strip {
  background:
    radial-gradient(circle, rgba(248, 113, 113, 0.16) 1.1px, transparent 1.2px),
    linear-gradient(160deg, rgba(22, 27, 34, 0.96), rgba(33, 38, 45, 0.9));
  border-color: var(--bs-border, #30363d);
  box-shadow: 0 8px 20px rgba(2, 6, 23, 0.34);
}

:global(html.dark) .strip-title,
:global(html.dark) .frame-time,
:global(html.theme-dark) .strip-title,
:global(html.theme-dark) .frame-time,
:global(body.dark) .strip-title,
:global(body.dark) .frame-time,
:global(body.theme-dark) .strip-title,
:global(body.theme-dark) .frame-time,
:global(.dark) .strip-title,
:global(.dark) .frame-time,
:global(.theme-dark) .strip-title,
:global(.theme-dark) .frame-time {
  color: var(--bs-text-primary, #e6edf3);
}

:global(html.dark) .frame-item,
:global(html.theme-dark) .frame-item,
:global(body.dark) .frame-item,
:global(body.theme-dark) .frame-item,
:global(.dark) .frame-item,
:global(.theme-dark) .frame-item {
  background: linear-gradient(160deg, rgba(22, 27, 34, 0.9), rgba(33, 38, 45, 0.82));
  border-color: var(--bs-border, #30363d);
}

:global(html.dark) .frame-idx,
:global(html.theme-dark) .frame-idx,
:global(body.dark) .frame-idx,
:global(body.theme-dark) .frame-idx,
:global(.dark) .frame-idx,
:global(.theme-dark) .frame-idx {
  color: var(--bs-text-tertiary, #6e7681);
}

:global(html.dark) .frame-thumb-placeholder,
:global(html.theme-dark) .frame-thumb-placeholder,
:global(body.dark) .frame-thumb-placeholder,
:global(body.theme-dark) .frame-thumb-placeholder {
  color: var(--bs-text-tertiary, #6e7681);
}
</style>
