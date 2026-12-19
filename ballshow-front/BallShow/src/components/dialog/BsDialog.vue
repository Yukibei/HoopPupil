<template>
  <div ref="card" class="bs-dialog-overlay" role="dialog" aria-modal="true"
    :aria-label="title || '提示'" @click.self="onBackdrop" @keydown="onKeydown">
    <AccountStatusCard :title="title || '提示'" :description="message" @dismiss="emit('cancel')">
      <input v-if="showInput" ref="input" v-model="value" class="bs-dialog-input"
        :placeholder="placeholder" :aria-invalid="!!validationError" :aria-describedby="validationError ? 'bs-dialog-error' : undefined"
        @input="validationError = ''" />
      <p v-if="validationError" id="bs-dialog-error" class="bs-dialog-error" role="alert">{{ validationError }}</p>
      <button v-if="showCancel" type="button" @click="emit('cancel')">{{ cancelButtonText }}</button>
      <button type="button" @click="confirm">{{ confirmButtonText }}</button>
    </AccountStatusCard>
  </div>
</template>

<script setup>
import { nextTick, onMounted, ref } from 'vue';

import AccountStatusCard from '@/views/login/components/auth/AccountStatusCard.vue';

const props = defineProps({
  message: { type: String, required: true },
  title: { type: String, default: '' },
  type: { type: String, default: 'warning' },
  showCancel: { type: Boolean, default: true },
  showInput: { type: Boolean, default: false },
  placeholder: { type: String, default: '' },
  inputValue: { type: String, default: '' },
  inputPattern: { type: RegExp, default: null },
  inputValidator: { type: Function, default: null },
  inputErrorMessage: { type: String, default: '输入内容不符合要求' },
  confirmButtonText: { type: String, default: '确定' },
  cancelButtonText: { type: String, default: '取消' },
  closeOnClickModal: { type: Boolean, default: true },
});
const emit = defineEmits(['confirm', 'cancel']);
const card = ref(null);
const input = ref(null);
const value = ref(props.inputValue);
const validationError = ref('');

function onBackdrop() {
  if (props.closeOnClickModal) emit('cancel');
}

function confirm() {
  if (props.showInput) {
    if (props.inputPattern && !props.inputPattern.test(value.value)) {
      validationError.value = props.inputErrorMessage;
      return;
    }
    const result = props.inputValidator?.(value.value);
    if (result === false || typeof result === 'string' && result) {
      validationError.value = typeof result === 'string' ? result : props.inputErrorMessage;
      return;
    }
  }
  emit('confirm', props.showInput ? { value: value.value } : 'confirm');
}

function onKeydown(event) {
  if (event.key === 'Escape') emit('cancel');
  if (event.key === 'Enter' && event.target === input.value) confirm();
  if (event.key !== 'Tab') return;
  const controls = [...card.value.querySelectorAll('input, button')];
  const current = controls.indexOf(document.activeElement);
  const next = event.shiftKey ? (current <= 0 ? controls.length - 1 : current - 1)
    : (current >= controls.length - 1 ? 0 : current + 1);
  event.preventDefault();
  controls[next].focus();
}

onMounted(async () => {
  await nextTick();
  (input.value || card.value.querySelector('button'))?.focus();
});
</script>

<style scoped>
.bs-dialog-overlay {
  position: fixed;
  inset: 0;
  z-index: 90000;
  display: grid;
  place-items: center;
  overflow: auto;
  padding: 16px;
  background: rgb(0 0 0 / 50%);
  backdrop-filter: blur(6px);
  overflow-wrap: anywhere;
}
.bs-dialog-input {
  box-sizing: border-box;
  width: 100%;
  padding: 8px;
  border: 1px solid white;
  border-radius: 5px;
  background: white;
  color: #172b47;
}
.bs-dialog-input:focus { outline: 2px solid white; outline-offset: 2px; }
.bs-dialog-error { width: 100%; margin: 0; color: white; font-size: 13px; }
</style>
