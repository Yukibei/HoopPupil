<template>
  <el-breadcrumb class="app-breadcrumb" separator="/">
    <transition-group name="breadcrumb">
      <el-breadcrumb-item v-for="(item, index) in levelList" :key="item.path">
        <span v-if="item.redirect === 'noRedirect' || index == levelList.length - 1" class="no-redirect">{{ item.meta.title }}</span>
        <a v-else @click.prevent="handleLink(item)">{{ item.meta.title }}</a>
      </el-breadcrumb-item>
    </transition-group>
  </el-breadcrumb>
</template>

<script setup>
const route = useRoute()
const router = useRouter()
const levelList = ref([])

function getBreadcrumb() {
  // 统一以 route.matched 为准，避免多级路由/动态路由导致重复（如出现 3 个“首页”）
  const matched = (route.matched || [])
    .filter((item) => item.meta && item.meta.title && item.meta.breadcrumb !== false)

  // 去重（按 path）
  const deduped = []
  const seen = new Set()
  matched.forEach(it => {
    const key = it.path || it.name
    if (!key || seen.has(key)) return
    seen.add(key)
    deduped.push(it)
  })

  // 只显示：当前页 +（若存在）父级
  const compact = deduped.slice(-2)

  // 仅在非首页时，补一个首页入口（且保证不重复）
  const first = compact[0]
  const needsIndex = !isDashboard(first)
  const indexCrumb = { path: "/index", meta: { title: "首页" } }
  levelList.value = needsIndex ? [indexCrumb, ...compact] : compact
}
function isDashboard(route) {
  const name = route && route.name
  if (!name) {
    return false
  }
  return name.trim() === 'Index'
}
function handleLink(item) {
  const { redirect, path } = item
  if (redirect) {
    router.push(redirect)
    return
  }
  router.push(path)
}

watchEffect(() => {
  // if you go to the redirect page, do not update the breadcrumbs
  if (route.path.startsWith('/redirect/')) {
    return
  }
  getBreadcrumb()
})
getBreadcrumb()
</script>

<style lang='scss' scoped>
.app-breadcrumb.el-breadcrumb {
  display: inline-block;
  font-size: 14px;
  line-height: 50px;

  .no-redirect {
    color: #97a8be;
    cursor: text;
  }
}
</style>