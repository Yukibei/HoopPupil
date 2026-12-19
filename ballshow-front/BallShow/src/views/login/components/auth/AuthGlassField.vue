<template>
  <div class="auth-input-wrap">
    <label :for="id" class="auth-input-label" :class="{ 'is-hidden': !floatingLabel }">{{ label }}</label>
    <div class="auth-glass-input">
      <span class="auth-input-reflection" aria-hidden="true"></span>
      <span class="auth-input-icon">
        <button v-if="type === 'password' && modelValue" class="auth-visibility-toggle" type="button"
          :aria-label="visible ? '隐藏密码' : '显示密码'" :aria-pressed="visible" @click="visible = !visible">
          <component :is="visible ? Hide : View" aria-hidden="true" />
        </button>
        <component :is="type === 'password' ? Lock : icon" v-else aria-hidden="true" />
      </span>
      <input :id="id" ref="input" :value="modelValue" :name="name" :type="inputType"
        :placeholder="label" :autocomplete="autocomplete" :maxlength="maxlength"
        :aria-invalid="invalid || undefined" :aria-describedby="describedby"
        :inputmode="name === 'code' ? 'text' : undefined" autocapitalize="none" :spellcheck="false"
        @input="emit('update:modelValue', $event.target.value)"
        @keydown.enter.prevent="emit('continue')" />
      <span v-if="$slots.suffix" class="auth-input-suffix"><slot name="suffix" /></span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { Hide, Lock, View } from "@element-plus/icons-vue";
const props = defineProps({
  id: { type: String, required: true },
  name: { type: String, required: true },
  label: { type: String, required: true },
  modelValue: { type: String, default: "" },
  type: { type: String, default: "text" },
  icon: { type: [Object, Function], default: null },
  autocomplete: { type: String, default: "" },
  maxlength: { type: Number, default: undefined },
  floatingLabel: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  describedby: { type: String, default: "" },
});
const emit = defineEmits(["update:modelValue", "continue"]);
const input = ref(null);
const visible = ref(false);
const inputType = computed(() => props.type === "password" && !visible.value ? "password" : "text");
defineExpose({ focus: () => input.value?.focus() });
</script>
