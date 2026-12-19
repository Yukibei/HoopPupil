<template>
  <span class="auth-glass-button-wrap" :class="{ 'is-icon': size === 'icon' }">
    <button v-bind="$attrs" class="auth-glass-button" :type="type" :disabled="disabled">
      <span class="auth-glass-button-text"><slot /></span>
    </button>
    <span class="auth-glass-button-shadow" aria-hidden="true"></span>
  </span>
</template>

<script setup>
defineOptions({ inheritAttrs: false });
defineProps({
  type: { type: String, default: "button" },
  size: { type: String, default: "small" },
  disabled: { type: Boolean, default: false },
});
</script>
