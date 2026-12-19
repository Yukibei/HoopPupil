<template>
  <div class="comment-input-wrapper">
    <div class="input-row">
      <input
        ref="inputRef"
        type="text"
        autocomplete="off"
        name="text"
        class="input"
        :value="modelValue"
        :placeholder="placeholder"
        @input="handleInput"
        @keydown.enter="handleSubmit"
        @blur="handleBlur"
      />
      <button v-if="showSubmit" class="submit-btn" :disabled="!modelValue?.trim()" @click="handleSubmit">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18">
          <path fill="currentColor" d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"></path>
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  placeholder: {
    type: String,
    default: 'Comment here'
  },
  autoFocus: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const inputRef = ref(null)

watch(() => props.autoFocus, (val) => {
  if (val) {
    nextTick(() => {
      inputRef.value?.focus()
    })
  }
})

function handleInput(e) {
  emit('update:modelValue', e.target.value)
}

function handleSubmit() {
  const content = props.modelValue?.trim()
  if (content) {
    emit('submit', content)
  }
}

function handleBlur(e) {
  // 如果输入框为空且失去焦点，触发取消事件
  if (!props.modelValue?.trim()) {
    emit('cancel')
  }
}

defineExpose({
  focus: () => inputRef.value?.focus(),
  blur: () => inputRef.value?.blur()
})
</script>

<style scoped>
.comment-input-wrapper {
  width: 100%;
}

.input-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.input {
  flex: 1;
  border: none;
  outline: none;
  border-radius: 15px;
  padding: 0.8em 1em;
  background-color: #ccc;
  box-shadow: inset 2px 5px 10px rgba(0, 0, 0, 0.3);
  transition: 300ms ease-in-out;
  font-size: 14px;
  color: #333;
}

.input::placeholder {
  color: #666;
}

.input:focus {
  background-color: white;
  transform: scale(1.02);
  box-shadow: 13px 13px 100px #969696,
             -13px -13px 100px #ffffff;
}

.submit-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: var(--bs-primary, #3b82f6);
  color: white;
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.submit-btn:hover:not(:disabled) {
  transform: scale(1.1);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
}

.submit-btn:disabled {
  background: #999;
  cursor: not-allowed;
  opacity: 0.5;
}
</style>
