<template>
  <div v-if="!item.hidden">
    <template v-if="hasOneShowingChild(item.children, item) && (!onlyOneChild.children || onlyOneChild.noShowingChildren) && !item.alwaysShow">
      <app-link v-if="onlyOneChild.meta" :to="resolvePath(onlyOneChild.path, onlyOneChild.query)">
        <el-menu-item :index="resolvePath(onlyOneChild.path)" :class="{ 'submenu-title-noDropdown': !isNest }">
          <template v-if="hasMenuIcon(onlyOneChild, item)">
            <component v-if="getIconComponent(onlyOneChild.meta?.icon || item.meta?.icon)" :is="getIconComponent(onlyOneChild.meta?.icon || item.meta?.icon)" class="menu-icon" />
            <svg-icon v-else :icon-class="svgIconFallback(onlyOneChild.meta?.icon || item.meta?.icon)" />
          </template>
          <template v-else>
            <svg-icon :icon-class="onlyOneChild.meta?.icon || (item.meta && item.meta.icon) || 'dashboard'" />
          </template>
          <template #title><span class="menu-title" :title="hasTitle(onlyOneChild.meta.title)">{{ onlyOneChild.meta.title }}</span></template>
        </el-menu-item>
      </app-link>
    </template>

    <el-sub-menu v-else ref="subMenu" :index="resolvePath(item.path)" teleported>
      <template v-if="item.meta" #title>
        <template v-if="hasMenuIcon(item)">
          <component v-if="getIconComponent(item.meta?.icon)" :is="getIconComponent(item.meta?.icon)" class="menu-icon" />
          <svg-icon v-else :icon-class="svgIconFallback(item.meta?.icon)" />
        </template>
        <template v-else>
          <svg-icon :icon-class="item.meta?.icon || 'dashboard'" />
        </template>
        <span class="menu-title" :title="hasTitle(item.meta.title)">{{ item.meta.title }}</span>
      </template>

      <sidebar-item
        v-for="(child, index) in item.children"
        :key="child.path + index"
        :is-nest="true"
        :item="child"
        :base-path="resolvePath(child.path)"
        class="nest-menu"
      />
    </el-sub-menu>
  </div>
</template>

<script setup>
import { isExternal } from '@/utils/validate'
import AppLink from './Link'
import { getNormalPath } from '@/utils/ruoyi'
import * as elIcons from '@element-plus/icons-vue'

const props = defineProps({
  // route object
  item: {
    type: Object,
    required: true
  },
  isNest: {
    type: Boolean,
    default: false
  },
  basePath: {
    type: String,
    default: ''
  }
})

const onlyOneChild = ref({})

// 判断是否为 Element Plus 图标（大写字母开头）
function isElementPlusIcon(iconName) {
  if (!iconName) return false
  return /^[A-Z]/.test(iconName)
}

// 获取图标组件
function getIconComponent(iconName) {
  if (!iconName) return null
  if (isElementPlusIcon(iconName)) {
    return elIcons[iconName] || null
  }
  return null
}

// 是否有菜单图标（用于决定显示 Element 图标还是 svg-icon）
function hasMenuIcon(childOrItem, parent) {
  if (parent !== undefined) {
    return !!(childOrItem?.meta?.icon || parent?.meta?.icon)
  }
  return !!(childOrItem?.meta?.icon)
}

// Element Plus 图标名在 svg-icon 中不存在时用 dashboard 兜底
function svgIconFallback(iconName) {
  if (!iconName) return 'dashboard'
  return isElementPlusIcon(iconName) ? 'dashboard' : iconName
}

function hasOneShowingChild(children = [], parent) {
  if (!children) {
    children = []
  }
  const showingChildren = children.filter(item => {
    if (item.hidden) {
      return false
    }
    onlyOneChild.value = item
    return true
  })

  // When there is only one child router, the child router is displayed by default
  if (showingChildren.length === 1) {
    return true
  }

  // Show parent if there are no child router to display
  if (showingChildren.length === 0) {
    onlyOneChild.value = { ...parent, path: '', noShowingChildren: true }
    return true
  }

  return false
}

function resolvePath(routePath, routeQuery) {
  if (isExternal(routePath)) {
    return routePath
  }
  if (isExternal(props.basePath)) {
    return props.basePath
  }
  if (routeQuery) {
    let query = JSON.parse(routeQuery)
    return { path: getNormalPath(props.basePath + '/' + routePath), query: query }
  }
  return getNormalPath(props.basePath + '/' + routePath)
}

function hasTitle(title){
  if (title.length > 5) {
    return title
  } else {
    return ""
  }
}
</script>

<style lang="scss" scoped>
.menu-icon {
  width: 1.4em;
  height: 1.4em;
  margin-right: 5px;
  vertical-align: -0.15em;
  fill: currentColor;
}
</style>
