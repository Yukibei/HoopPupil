<template>
  <div :class="{ 'has-logo': showLogo, 'is-collapse': isCollapse }" class="sidebar-container sidebar-inner-style">
    <logo v-if="showLogo" :collapse="isCollapse" />
    <el-scrollbar wrap-class="scrollbar-wrapper">
      <el-menu
        :default-active="activeMenu"
        :collapse="isCollapse"
        :background-color="menuBackground"
        :text-color="menuTextColor"
        :unique-opened="true"
        :active-text-color="activeTextColor"
        :collapse-transition="false"
        mode="vertical"
        :class="sideTheme"
        class="inner-style-menu"
      >
        <sidebar-item
          v-for="(route, index) in sidebarRouters"
          :key="route.path + index"
          :item="route"
          :base-path="route.path"
        />
      </el-menu>
    </el-scrollbar>
  </div>
</template>

<script setup>
import Logo from './Logo'
import SidebarItem from './SidebarItem'
import useAppStore from '@/store/modules/app'
import useSettingsStore from '@/store/modules/settings'
import usePermissionStore from '@/store/modules/permission'
import { resolveActiveMenu } from '@/layout/utils/resolveActiveMenu'

const route = useRoute()
const appStore = useAppStore()
const settingsStore = useSettingsStore()
const permissionStore = usePermissionStore()
const menuBackground = 'var(--sidebar-bg)'
const menuTextColor = 'var(--sidebar-text)'
const activeTextColor = 'var(--sidebar-active-text)'

const sidebarRouters = computed(() => permissionStore.sidebarRouters)
const showLogo = computed(() => settingsStore.sidebarLogo)
const sideTheme = computed(() => settingsStore.sideTheme)
const isCollapse = computed(() => !appStore.sidebar.opened)

const activeMenu = computed(() => {
  return resolveActiveMenu(route)
})
</script>

<style lang="scss" scoped>
.sidebar-container {
  background-color: var(--sidebar-bg);
  color: var(--sidebar-text);

  .scrollbar-wrapper {
    background-color: var(--sidebar-bg);
  }

  .el-menu {
    border: none;
    height: 100%;
    width: 100% !important;

    .el-menu-item,
    .el-sub-menu__title {
      &:hover {
        background-color: var(--sidebar-hover-bg) !important;
        color: var(--sidebar-hover-text) !important;
      }
    }

    .el-menu-item {
      color: var(--sidebar-text);

      &.is-active {
        color: var(--sidebar-active-text) !important;
        background-color: var(--sidebar-active-bg) !important;
      }
    }

    .el-sub-menu__title {
      color: var(--sidebar-text);
    }

    .el-sub-menu.is-active > .el-sub-menu__title {
      color: var(--sidebar-active-text) !important;
      background-color: var(--sidebar-active-bg) !important;
    }
  }
}
</style>
