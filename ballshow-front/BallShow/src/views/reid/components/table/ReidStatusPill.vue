<template>
  <span :class="['reid-status-pill', `reid-status-pill--${tone}`]">
    <i class="reid-status-pill__dot"></i>
    <span class="reid-status-pill__label">{{ label }}</span>
  </span>
</template>

<script setup>
defineProps({
  label: { type: String, required: true },
  tone: { type: String, default: 'warning' }
})
</script>

<style scoped>
.reid-status-pill {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 8px;
  min-height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.01em;
  border: 1px solid transparent;
  white-space: nowrap;
}

.reid-status-pill__dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex: 0 0 auto;
}

.reid-status-pill__label {
  line-height: 1;
}

.reid-status-pill--success {
  color: color-mix(in srgb, var(--bs-success) 78%, var(--bs-text-primary));
  background: color-mix(in srgb, var(--bs-success) 12%, transparent);
  border-color: color-mix(in srgb, var(--bs-success) 18%, transparent);
}

.reid-status-pill--success .reid-status-pill__dot {
  background: var(--bs-success);
}

.reid-status-pill--danger {
  color: color-mix(in srgb, var(--bs-error) 82%, var(--bs-text-primary));
  background: color-mix(in srgb, var(--bs-error) 10%, transparent);
  border-color: color-mix(in srgb, var(--bs-error) 18%, transparent);
}

.reid-status-pill--danger .reid-status-pill__dot {
  background: var(--bs-error);
}

.reid-status-pill--warning {
  color: color-mix(in srgb, var(--bs-warning) 82%, var(--bs-text-primary));
  background: color-mix(in srgb, var(--bs-warning) 12%, transparent);
  border-color: color-mix(in srgb, var(--bs-warning) 18%, transparent);
}

.reid-status-pill--warning .reid-status-pill__dot {
  background: var(--bs-warning);
}

.reid-status-pill--queue {
  color: color-mix(in srgb, var(--bs-primary) 76%, var(--bs-text-primary));
  background: color-mix(in srgb, var(--bs-primary) 10%, transparent);
  border-color: color-mix(in srgb, var(--bs-primary) 18%, transparent);
}

.reid-status-pill--queue .reid-status-pill__dot {
  background: var(--bs-primary);
}
</style>
