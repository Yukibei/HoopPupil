<!--
  AiChatInputBar — AI 聊天输入栏组件
  职责: textarea 文本输入、附件选择、语音识别、发送/停止按钮
  使用场景: 作为 AiChatWindow footer 中的输入区域
-->
<template>
  <div :class="{ 'is-dark': isDark }">
    <div v-if="selectedFiles.length" class="ai-attachment-list">
      <span
        v-for="(file, idx) in selectedFiles"
        :key="file.name || idx"
        class="ai-attachment-chip"
      >
        {{ file.name || file?.file?.name || '附件' }}
        <button type="button" class="ai-attachment-remove" @click="removeFile(idx)">&times;</button>
      </span>
    </div>

    <div class="ai-input-shell">
      <input
        ref="fileInputRef"
        type="file"
        accept="image/*"
        multiple
        class="ai-file-input"
        @change="handleFileChange"
      >

      <button
        type="button"
        class="ai-attach-btn"
        :disabled="streaming"
        aria-label="上传附件"
        @click="openFilePicker"
      >
        <svg viewBox="0 0 24 24">
          <path
            d="M8.5 12.5L13.8 7.2C15.2 5.8 17.5 5.8 18.9 7.2C20.3 8.6 20.3 10.9 18.9 12.3L10.4 20.8C8.2 23 4.6 23 2.4 20.8C0.2 18.6 0.2 15 2.4 12.8L11.2 4"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>

      <!-- 语音输入按钮: 使用 Web Speech API 进行中文语音识别 -->
      <button
        type="button"
        class="ai-voice-btn"
        :class="{ 'is-recording': isRecording }"
        :disabled="!speechSupported || streaming"
        :title="voiceButtonTitle"
        @click="toggleVoice"
      >
        <span v-if="isRecording" class="ai-voice-pulse" />
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M12 1a3.5 3.5 0 0 0-3.5 3.5v7a3.5 3.5 0 0 0 7 0v-7A3.5 3.5 0 0 0 12 1Z"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M19 10v1.5a7 7 0 0 1-14 0V10"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M12 19v4M8 23h8"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>

      <textarea
        ref="textareaRef"
        :value="modelValue"
        rows="1"
        maxlength="3000"
        class="ai-input"
        :placeholder="buildAiPlaceholder()"
        @input="handleInput"
        @keydown.enter="handleEnter"
      />

      <button
        type="button"
        class="ai-send-btn"
        :class="{ 'is-stop': streaming }"
        :disabled="!streaming && !canSend"
        @click="streaming ? emit('stop') : emitSend()"
      >
        <span v-if="streaming" class="ai-send-btn__stop">停止</span>
        <svg
          v-else
          fill="none"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            stroke-linejoin="round"
            stroke-linecap="round"
            stroke-width="1.5"
            d="M7.39999 6.32003L15.89 3.49003C19.7 2.22003 21.77 4.30003 20.51 8.11003L17.68 16.6C15.78 22.31 12.66 22.31 10.76 16.6L9.91999 14.08L7.39999 13.24C1.68999 11.34 1.68999 8.23003 7.39999 6.32003Z"
            stroke="currentColor"
          />
          <path
            stroke-linejoin="round"
            stroke-linecap="round"
            stroke-width="1.5"
            d="M10.11 13.6501L13.69 10.0601"
            stroke="currentColor"
          />
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { ElMessage } from '@/utils/element-message'
import { buildAiPlaceholder } from '../support/aiBrand.js'
import {
  buildVoiceRecognitionErrorMessage,
  buildVoiceRecognitionTitle,
  resolveVoiceRecognitionSupport
} from '../support/voiceRecognitionSupport.js'

const props = defineProps({
  /** 双向绑定的文本内容 */
  modelValue: { type: String, default: '' },
  /** 是否正在流式输出 */
  streaming: { type: Boolean, default: false },
  /** 是否可以发送（文本非空等条件满足时为 true） */
  canSend: { type: Boolean, default: false },
  selectedFiles: { type: Array, default: () => [] },
  /** 深色主题（由父组件透传，用于在父级 .is-dark 作用域下保持样式一致） */
  isDark: { type: Boolean, default: false }
})

const emit = defineEmits([
  'update:modelValue',
  'update:selectedFiles',
  'send',
  'stop',
  'voice-text'
])

/* ---- DOM 引用 ---- */
const textareaRef = ref(null)
const fileInputRef = ref(null)

/* ---- 语音识别 ---- */
const voiceSupport = resolveVoiceRecognitionSupport(window)
const SpeechRecognitionCtor = voiceSupport.ctor
const speechSupported = voiceSupport.apiSupported
const isRecording = ref(false)
const voiceButtonTitle = computed(() => buildVoiceRecognitionTitle(voiceSupport, isRecording.value))
let recognition = null

function showVoiceRecognitionMessage(error) {
  const message = typeof error === 'string'
    ? error
    : buildVoiceRecognitionErrorMessage(error, voiceSupport)

  if (message) {
    ElMessage.warning(message)
  }
}

if (SpeechRecognitionCtor) {
  recognition = new SpeechRecognitionCtor()
  recognition.lang = 'zh-CN'
  recognition.continuous = true
  recognition.interimResults = false

  recognition.onresult = (event) => {
    const lastIdx = event.results.length - 1
    const transcript = event.results[lastIdx][0].transcript
    // 将识别结果追加到当前输入
    const next = (props.modelValue || '') + transcript
    emit('update:modelValue', next)
    emit('voice-text', transcript)
    resizeTextarea()
  }

  recognition.onerror = (event) => {
    isRecording.value = false
    showVoiceRecognitionMessage(event)
  }

  recognition.onend = () => {
    isRecording.value = false
  }
}

/** 切换语音录制状态 */
function toggleVoice() {
  if (!recognition) {
    showVoiceRecognitionMessage(voiceSupport.unavailableReason)
    return
  }
  if (isRecording.value) {
    recognition.stop()
  } else {
    try {
      recognition.start()
      isRecording.value = true
    } catch (error) {
      isRecording.value = false
      showVoiceRecognitionMessage(error)
    }
  }
}

/* ---- 文本输入 ---- */
function resizeTextarea() {
  nextTick(() => {
    if (!textareaRef.value) return
    textareaRef.value.style.height = 'auto'
    textareaRef.value.style.height = `${Math.min(textareaRef.value.scrollHeight, 140)}px`
  })
}

function handleInput(event) {
  emit('update:modelValue', event.target.value)
  resizeTextarea()
}

function handleEnter(event) {
  if (event.isComposing || props.streaming || event.shiftKey) {
    return
  }
  event.preventDefault()
  emitSend()
}

function emitSend() {
  emit('send')
}

/* ---- 文件选择 ---- */
function openFilePicker() {
  if (props.streaming) return
  fileInputRef.value?.click()
}

function handleFileChange(event) {
  const nextFiles = Array.from(event.target.files || []).filter(Boolean)
  const imageFiles = nextFiles.filter((file) => String(file?.type || '').startsWith('image/'))
  if (!imageFiles.length && nextFiles.length > 0) {
    ElMessage.warning('当前 AI 会话仅支持上传图片')
  }
  // 从已有附件提取原始 File（selectedFiles 可能是 normalized 格式）
  const existingRaw = props.selectedFiles
    .map(f => (f instanceof File) ? f : f?.file)
    .filter(f => f instanceof File)
  const existingNames = new Set(existingRaw.map(f => f.name))
  const deduped = imageFiles.filter(f => !existingNames.has(f.name))
  // 始终 emit 原始 File 数组，由 setPendingAttachments 统一 normalize
  emit('update:selectedFiles', [...existingRaw, ...deduped])
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

/* ---- 侦听器 ---- */
watch(() => props.modelValue, resizeTextarea, { immediate: true })
watch(
  () => props.selectedFiles.length,
  (count) => {
    if (count === 0 && fileInputRef.value) {
      fileInputRef.value.value = ''
    }
  }
)

/**
 * 向父组件暴露 resetFiles 方法，
 * 以便在会话切换时由父组件调用来清空附件
 */
function resetFiles() {
  emit('update:selectedFiles', [])
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

function removeFile(index) {
  const rawFiles = props.selectedFiles
    .map(f => (f instanceof File) ? f : f?.file)
    .filter(f => f instanceof File)
  rawFiles.splice(index, 1)
  emit('update:selectedFiles', rawFiles)
}

defineExpose({ resetFiles })
</script>

<style scoped>
/* ---- 附件列表 ---- */
.ai-attachment-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.ai-attachment-chip {
  max-width: 220px;
  min-height: 28px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 6px 0 10px;
  border-radius: 999px;
  background: rgba(37, 99, 235, 0.08);
  color: #34548b;
  font-size: 11px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ai-attachment-remove {
  all: unset;
  cursor: pointer;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  line-height: 1;
  color: inherit;
  opacity: 0.5;
  flex-shrink: 0;
  transition: all 0.15s ease;

  &:hover {
    opacity: 1;
    background: rgba(239, 68, 68, 0.15);
    color: #ef4444;
  }
}

.ai-file-input {
  display: none;
}

/* ---- 输入壳 ---- */
.ai-input-shell {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 8px 8px 12px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 20px;
  background: rgba(248, 251, 255, 0.98);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.62), 0 6px 16px rgba(15, 23, 42, 0.04);
  transition:
    min-height 0.28s ease,
    padding 0.28s ease,
    border-radius 0.28s ease,
    border-color 0.28s ease,
    background 0.28s ease,
    box-shadow 0.28s ease;
}

.ai-input-shell:focus-within {
  border-color: rgba(59, 130, 246, 0.24);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.72),
    0 10px 22px rgba(37, 99, 235, 0.08);
}

/* ---- 附件按钮 ---- */
.ai-attach-btn {
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 12px;
  background: rgba(37, 99, 235, 0.08);
  color: #33538a;
  cursor: pointer;
  transition: background-color 0.18s ease, color 0.18s ease, transform 0.18s ease;
  align-self: center;
}

.ai-attach-btn:hover:not(:disabled),
.ai-attach-btn:focus-visible {
  transform: translateY(-1px);
  background: rgba(37, 99, 235, 0.14);
  color: #1d4ed8;
}

.ai-attach-btn:disabled {
  cursor: not-allowed;
  opacity: 0.56;
}

.ai-attach-btn svg {
  width: 18px;
  height: 18px;
}

/* ---- 语音输入按钮 ---- */
.ai-voice-btn {
  position: relative;
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 12px;
  background: rgba(37, 99, 235, 0.08);
  color: #33538a;
  cursor: pointer;
  transition: background-color 0.18s ease, color 0.18s ease, transform 0.18s ease;
  align-self: center;
}

.ai-voice-btn:hover:not(:disabled),
.ai-voice-btn:focus-visible {
  transform: translateY(-1px);
  background: rgba(37, 99, 235, 0.14);
  color: #1d4ed8;
}

.ai-voice-btn:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

.ai-voice-btn svg {
  width: 18px;
  height: 18px;
  position: relative;
  z-index: 1;
}

.ai-voice-btn.is-recording {
  background: rgba(239, 68, 68, 0.14);
  color: #dc2626;
}

/* 录音脉动动画 */
.ai-voice-pulse {
  position: absolute;
  inset: 0;
  border-radius: 12px;
  background: rgba(239, 68, 68, 0.18);
  animation: ai-voice-pulse-anim 1.2s ease-in-out infinite;
  pointer-events: none;
}

@keyframes ai-voice-pulse-anim {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.4;
    transform: scale(1.12);
  }
}

/* ---- 文本输入 ---- */
.ai-input {
  flex: 1;
  min-height: 38px;
  max-height: 140px;
  padding: 8px 0;
  border: 0;
  outline: none;
  resize: none;
  background: transparent;
  color: #0f172a;
  font-size: 13px;
  line-height: 1.46;
  transition: min-height 0.28s ease, padding 0.28s ease, font-size 0.28s ease;
}

.ai-input::placeholder {
  color: #6f86ac;
  line-height: 1.46;
}

/* ---- 发送/停止按钮 ---- */
.ai-send-btn {
  width: 44px;
  height: 44px;
  flex: 0 0 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #f1f5f9;
  color: #475569;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
  align-self: center;
}

.ai-send-btn:hover:not(:disabled),
.ai-send-btn:focus-visible {
  transform: translateY(-1px);
  border-color: #475569;
  background: #60a5fa;
  color: #ffffff;
}

.ai-send-btn.is-stop {
  width: auto;
  min-width: 58px;
  height: 44px;
  padding: 0 12px;
  border-color: rgba(127, 29, 29, 0.16);
  background: linear-gradient(180deg, #7b3037, #60262c);
  color: #fff7f7;
  box-shadow: 0 10px 22px rgba(96, 38, 44, 0.18);
}

.ai-send-btn:disabled {
  cursor: not-allowed;
  opacity: 0.55;
  transform: none;
}

.ai-send-btn svg {
  width: 26px;
  height: 26px;
}

.ai-send-btn__stop {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

/* ---- 深色主题 ---- */
.is-dark .ai-attachment-chip {
  background: rgba(248, 113, 113, 0.1);
  color: #fecaca;
}

.is-dark .ai-input-shell {
  border-color: rgba(248, 113, 113, 0.1);
  background: rgba(7, 7, 10, 0.98);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.03), 0 10px 24px rgba(0, 0, 0, 0.28);
}

.is-dark .ai-input-shell:focus-within {
  border-color: rgba(248, 113, 113, 0.24);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.04),
    0 14px 28px rgba(127, 29, 29, 0.2);
}

.is-dark .ai-attach-btn {
  background: rgba(248, 113, 113, 0.08);
  color: #fca5a5;
}

.is-dark .ai-attach-btn:hover:not(:disabled),
.is-dark .ai-attach-btn:focus-visible {
  background: rgba(248, 113, 113, 0.14);
  color: #fff1f2;
}

.is-dark .ai-voice-btn {
  background: rgba(248, 113, 113, 0.08);
  color: #fca5a5;
}

.is-dark .ai-voice-btn:hover:not(:disabled),
.is-dark .ai-voice-btn:focus-visible {
  background: rgba(248, 113, 113, 0.14);
  color: #fff1f2;
}

.is-dark .ai-voice-btn.is-recording {
  background: rgba(248, 113, 113, 0.18);
  color: #f87171;
}

.is-dark .ai-voice-pulse {
  background: rgba(248, 113, 113, 0.16);
}

.is-dark .ai-input {
  color: #eef5ff;
}

.is-dark .ai-input::placeholder {
  color: #a78b93;
}

.is-dark .ai-send-btn {
  border-color: rgba(248, 113, 113, 0.16);
  background: linear-gradient(180deg, rgba(22, 10, 13, 0.96), rgba(11, 6, 8, 0.98));
  color: #fecaca;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.04),
    0 12px 26px rgba(0, 0, 0, 0.32);
}

.is-dark .ai-send-btn:hover:not(:disabled),
.is-dark .ai-send-btn:focus-visible {
  border-color: #f87171;
  background: linear-gradient(180deg, #c43c4e, #8d2531);
  color: #fff5f5;
  box-shadow: 0 12px 24px rgba(127, 29, 29, 0.26);
}

.is-dark .ai-send-btn.is-stop {
  border-color: rgba(248, 113, 113, 0.18);
  background: linear-gradient(180deg, #7b3037, #4e1d24);
  color: #fff5f5;
  box-shadow: 0 12px 24px rgba(78, 29, 36, 0.34);
}
</style>
