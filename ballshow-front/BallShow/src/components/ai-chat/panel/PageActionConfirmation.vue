<template>
  <section class="page-action-confirmation" aria-live="polite">
    <strong>{{ confirmation.title }}</strong>
    <span>{{ confirmation.description }}</span>
    <small v-if="confirmation.route">当前页面 {{ confirmation.route }}</small>
    <div class="page-action-confirmation__buttons">
      <button type="button" @click="emit('decide', true)">确认执行</button>
      <button type="button" class="reject" @click="emit('decide', false)">拒绝</button>
    </div>
  </section>
</template>

<script setup>
defineProps({
  confirmation: { type: Object, required: true }
})

const emit = defineEmits(['decide'])
</script>

<style scoped>
.page-action-confirmation {
  display: grid;
  gap: 6px;
  padding: 10px;
  border: 1px solid rgba(180, 83, 9, 0.2);
  border-radius: 12px;
  background: #fffaf0;
  color: #43331c;
  font-size: 12px;
}

.page-action-confirmation > span,
.page-action-confirmation > small { color: #6b5a40; }
.page-action-confirmation__buttons { display: flex; gap: 8px; margin-top: 3px; }
.page-action-confirmation__buttons button {
  min-height: 30px;
  padding: 0 10px;
  border: 1px solid #2563eb;
  border-radius: 8px;
  background: #2563eb;
  color: #fff;
  font: inherit;
  cursor: pointer;
}
.page-action-confirmation__buttons button.reject { border-color: #d6dce5; background: #fff; color: #334155; }
:global(.is-dark) .page-action-confirmation { border-color: rgba(251, 191, 36, 0.2); background: #27241d; color: #f3e8c8; }
:global(.is-dark) .page-action-confirmation > span,
:global(.is-dark) .page-action-confirmation > small { color: #d6c9a7; }
:global(.is-dark) .page-action-confirmation__buttons button.reject { border-color: #45454d; background: #202024; color: #e4e4e7; }
</style>
