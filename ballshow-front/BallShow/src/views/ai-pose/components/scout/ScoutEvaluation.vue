<template>
  <div class="scout-eval">
    <div class="eval-header" @click="isExpanded = !isExpanded">
      <div class="eval-title">
        <el-icon><MagicStick /></el-icon>
        <span>AI 球探评价</span>
      </div>
      <div class="eval-actions">
        <el-tag v-if="model" size="small" type="info" effect="plain">{{ model }}</el-tag>
        <el-icon class="expand-icon" :class="{ rotated: isExpanded }"><ArrowDown /></el-icon>
      </div>
    </div>

    <transition name="slide">
      <div v-show="isExpanded" class="eval-body">
        <!-- 加载状态 -->
        <div v-if="loading" class="eval-loading">
          <div class="typing-dots">
            <span></span><span></span><span></span>
          </div>
          <span class="loading-text">AI 球探正在撰写评价...</span>
        </div>

        <!-- 打字机效果显示 -->
        <div v-else-if="evaluation" class="eval-content">
          <p class="eval-text">{{ displayText }}</p>
        </div>

        <el-empty v-else description="暂无 AI 评价" :image-size="60" />
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, watch, computed, onUnmounted } from 'vue'
import { MagicStick, ArrowDown } from '@element-plus/icons-vue'

const props = defineProps({
  evaluation: { type: String, default: '' },
  model: { type: String, default: '' },
  loading: { type: Boolean, default: false }
})

const isExpanded = ref(true)
const displayText = ref('')
let typingTimer = null
let charIndex = 0

function startTypewriter(text) {
  displayText.value = ''
  charIndex = 0
  clearInterval(typingTimer)
  if (!text) return

  typingTimer = setInterval(() => {
    if (charIndex < text.length) {
      displayText.value += text[charIndex]
      charIndex++
    } else {
      clearInterval(typingTimer)
      typingTimer = null
    }
  }, 30)
}

watch(() => props.evaluation, (val) => {
  if (val) startTypewriter(val)
}, { immediate: true })

onUnmounted(() => {
  if (typingTimer) clearInterval(typingTimer)
})
</script>

<style scoped>
.scout-eval {
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: 16px;
  overflow: hidden;
  transition: all 0.3s ease;
}

.scout-eval:hover {
  border-color: var(--bs-primary-light);
}

.eval-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 24px;
  cursor: pointer;
  transition: background 0.2s;
}

.eval-header:hover {
  background: var(--bs-bg-dark-hover);
}

.eval-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  font-weight: 700;
  color: var(--bs-text-primary);
}

.eval-title .el-icon {
  color: #a78bfa;
}

.eval-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.expand-icon {
  color: var(--bs-text-tertiary);
  transition: transform 0.3s;
}

.expand-icon.rotated {
  transform: rotate(180deg);
}

.eval-body {
  padding: 0 24px 24px;
}

/* 加载动画 */
.eval-loading {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px 0;
}

.typing-dots {
  display: flex;
  gap: 5px;
}

.typing-dots span {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #a78bfa;
  animation: bounce 1.4s infinite;
}

.typing-dots span:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-dots span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes bounce {
  0%, 80%, 100% {
    transform: scale(0.6);
    opacity: 0.4;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}

.loading-text {
  font-size: 14px;
  color: var(--bs-text-tertiary);
}

/* 内容 */
.eval-content {
  padding: 18px;
  background: var(--bs-bg-dark-hover);
  border: 1px solid var(--bs-border);
  border-radius: 12px;
}

.eval-text {
  margin: 0;
  font-size: 14px;
  line-height: 1.8;
  color: var(--bs-text-secondary);
  white-space: pre-wrap;
}

/* 过渡 */
.slide-enter-active,
.slide-leave-active {
  transition: all 0.3s ease;
}

.slide-enter-from,
.slide-leave-to {
  opacity: 0;
  max-height: 0;
}
</style>
