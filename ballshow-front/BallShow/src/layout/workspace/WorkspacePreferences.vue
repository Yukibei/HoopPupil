<script setup>
import { ref } from 'vue'
import useSettingsStore from '@/store/modules/settings'
import { handleThemeStyle } from '@/utils/theme'

const settings = useSettingsStore()
const opened = ref(false)
const saved = ref(false)
function openSetting() { saved.value = false; opened.value = true }
function themeMode(value) {
  settings.setDarkMode(value)
  settings.sideTheme = value ? 'theme-dark' : 'theme-light'
  saved.value = false
}
function save() {
  localStorage.setItem('layout-setting', JSON.stringify({
    theme: settings.theme, sideTheme: settings.sideTheme,
    dynamicTitle: settings.dynamicTitle, footerVisible: settings.footerVisible
  }))
  saved.value = true
}
defineExpose({ openSetting })
</script>

<template>
  <el-drawer v-model="opened" title="工作台偏好" size="min(360px, 100vw)" :lock-scroll="false">
    <div class="workspace-preferences">
      <p>调整显示方式，让工作台更适合你。</p>
      <label><span>深色模式</span><el-switch :model-value="settings.isDark" aria-label="深色模式" @change="themeMode" /></label>
      <label><span>业务控件强调色</span><el-color-picker v-model="settings.theme" aria-label="业务控件强调色" @change="handleThemeStyle" /></label>
      <label><span>浏览器标题显示页面名称</span><el-switch v-model="settings.dynamicTitle" aria-label="浏览器标题显示页面名称" @change="settings.setTitle(settings.title)" /></label>
      <label><span>显示页尾版权</span><el-switch v-model="settings.footerVisible" aria-label="显示页尾版权" /></label>
      <el-button type="primary" @click="save">{{ saved ? '已保存' : '保存偏好' }}</el-button>
      <a href="https://github.com/Yukibei" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
    </div>
  </el-drawer>
</template>

<style scoped>
.workspace-preferences > p { color: var(--bs-text-secondary); font-size: 13px; margin: 0 0 28px; line-height: 1.9; }
.workspace-preferences > label { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin: 0 0 24px; font-size: 13px; font-weight: 400; color: var(--bs-text-primary); }
.workspace-preferences > a { display: block; margin-top: 36px; color: var(--bs-text-secondary); font-size: 12px; }
</style>
