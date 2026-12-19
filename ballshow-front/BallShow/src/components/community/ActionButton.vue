<template>
  <label class="action-btn" :class="{ active: modelValue }">
    <input
      type="checkbox"
      :checked="modelValue"
      @change="emit('update:modelValue', $event.target.checked); emit('click')"
    >
    <slot name="icon">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" class="icon">
        <path :d="iconPath" />
      </svg>
    </slot>
    <span v-if="label" class="label">{{ label }}</span>
    <span v-if="count !== undefined && count !== null" class="count">{{ count }}</span>
  </label>
</template>

<script setup>
defineProps({
  modelValue: Boolean,
  iconPath: {
    type: String,
    default: ''
  },
  label: String,
  count: {
    type: Number,
    default: undefined
  }
})

const emit = defineEmits(['update:modelValue', 'click'])
</script>

<style scoped lang="scss">
.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
  color: var(--bs-text-secondary, #999);
  background: transparent;
  border: none;

  &:hover {
    background: rgba(59, 130, 246, 0.1);
    color: var(--bs-primary, #409eff);
  }

  &.active {
    color: var(--bs-primary, #409eff);
  }

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .icon {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    transition: all 0.2s ease;
  }

  .label {
    transition: all 0.2s ease;
  }

  .count {
    font-size: 12px;
    opacity: 0.8;
  }
}
</style>
