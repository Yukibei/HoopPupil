<template>
  <Teleport to="body">
    <Transition name="auth-modal">
      <div v-if="status !== 'idle'" class="auth-feedback-layer" @keydown="onKeydown">
        <section ref="dialog" class="auth-feedback-card" tabindex="-1"
          :role="status === 'error' ? 'alertdialog' : 'dialog'" aria-modal="true"
          aria-label="账户操作提示">
          <AccountStatusCard :title="status === 'loading' ? (isRegister ? '正在创建账号' : '正在登录') : status === 'error' ? '暂时未能完成' : '欢迎加入智瞳篮途'"
            :description="status === 'loading' ? '正在与平台建立连接，请稍候…' : status === 'error' ? error : '账号已创建，现在可以登录并开始体验。'"
            :busy="status === 'loading'" @dismiss="emit('dismiss')">
            <button v-if="status !== 'loading'" type="button" @click="emit('dismiss')">
              {{ status === 'success' ? '去登录' : '返回重试' }}
            </button>
          </AccountStatusCard>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from "vue";
import AccountStatusCard from "./AccountStatusCard.vue";
const props = defineProps({
  status: { type: String, default: "idle" },
  error: { type: String, default: "" },
  isRegister: { type: Boolean, default: false },
});
const emit = defineEmits(["dismiss"]);
const dialog = ref(null);
let previousFocus = null;
let previousOverflow = "";
watch(() => props.status, async (status, previous) => {
  if ((previous === "idle" || previous === undefined) && status !== "idle") {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  await nextTick();
  if (status !== "idle") dialog.value?.focus();
  else {
    document.body.style.overflow = previousOverflow;
    if (previousFocus?.isConnected) previousFocus.focus();
  }
}, { immediate: true });
function onKeydown(event) {
  if (event.key === "Escape" && props.status !== "loading") emit("dismiss");
  if (event.key !== "Tab") return;
  const buttons = dialog.value?.querySelectorAll("button:not(:disabled)");
  if (!buttons?.length) { event.preventDefault(); return; }
  const first = buttons[0];
  const last = buttons[buttons.length - 1];
  if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.value)) {
    event.preventDefault(); last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog.value)) {
    event.preventDefault(); first.focus();
  }
}
onBeforeUnmount(() => {
  if (props.status !== "idle") document.body.style.overflow = previousOverflow;
});
</script>
