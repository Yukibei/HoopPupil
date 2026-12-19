<template>
  <div class="sidebar-logo-container" :class="{ 'collapse': collapse }">
    <router-link class="sidebar-logo-link" to="/">
      <img :src="logoIcon" alt="智瞳篮途" class="logo-icon" />
      <span v-if="!collapse" class="logo-title">{{ title }}</span>
    </router-link>
  </div>
</template>

<script setup>
const logoIcon = '/logo.png'

defineProps({
  collapse: {
    type: Boolean,
    required: true
  }
})

const title = '智瞳篮途'
</script>

<style lang="scss" scoped>
.sidebar-logo-container {
  position: relative;
  height: 76px;
  min-height: 76px;
  line-height: 1;
  background: var(--bs-menu-bg);
  border-bottom: 1px solid var(--bs-border);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px 12px;
  box-sizing: border-box;

  .sidebar-logo-link {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    width: 100%;
    height: 100%;
    text-decoration: none;
  }

  .logo-icon {
    display: block;
    height: 38px;
    width: 38px;
    flex-shrink: 0;
    object-fit: contain;
    background: transparent !important;
  }

  .logo-title {
    display: block;
    font-size: 15px;
    font-weight: 700;
    color: var(--bs-menu-text);
    letter-spacing: 0;
    line-height: 1.2;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  // 收缩时只显示 logo，尺寸适中不显大
  &.collapse {
    height: 56px;
    padding: 0 !important;
    box-sizing: border-box;
    display: flex !important;
    justify-content: center !important;
    align-items: center !important;

    .sidebar-logo-link {
      width: 100% !important;
      justify-content: center !important;
      align-items: center !important;
      padding: 0 !important;
    }

    .logo-icon {
      height: 26px;
      width: 26px;
      margin-left: auto !important;
      margin-right: auto !important;
      background: transparent !important;
    }
  }
}
</style>
