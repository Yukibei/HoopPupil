<template>
  <div class="report-header">
    <div class="header-left">
      <span class="header-logo">BallShow</span>
      <h2 class="header-title">{{ title }}</h2>
    </div>
    <div class="header-right">
      <span class="header-user" v-if="userName">{{ userName }}</span>
      <span class="header-date">{{ date || defaultDate }}</span>
    </div>
    <div class="header-line"></div>
  </div>
</template>

<script setup>
const props = defineProps({
  title: { type: String, default: '' },
  userName: { type: String, default: '' },
  date: { type: String, default: '' }
})

const defaultDate = new Date().toLocaleDateString('zh-CN')
</script>

<style scoped>
.report-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  padding-bottom: 14px;
  margin-bottom: 24px;
  position: relative;
}
.header-left { display: flex; align-items: baseline; gap: 12px; }
.header-logo { font-size: 13px; font-weight: 800; color: #f59e0b; letter-spacing: 2px; }
.header-title { margin: 0; font-size: 22px; font-weight: 700; color: #1e293b; }
.header-right { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.header-user { font-size: 13px; color: #64748b; }
.header-date { font-size: 12px; color: #94a3b8; }
.header-line { position: absolute; bottom: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #3b82f6, #f59e0b, transparent); }
</style>
