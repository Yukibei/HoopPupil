import auth from '@/plugins/auth'
import router, { constantRoutes, dynamicRoutes } from '@/router'
import { getRouters } from '@/api/menu'
import Layout from '@/layout/index'
import ParentView from '@/components/ParentView'
import InnerLink from '@/layout/components/InnerLink'

// 匹配views里面所有的.vue文件
const modules = import.meta.glob('/src/views/**/*.vue')

const usePermissionStore = defineStore(
  'permission',
  {
    state: () => ({
      routes: [],
      addRoutes: [],
      defaultRoutes: [],
      topbarRouters: [],
      sidebarRouters: []
    }),
    actions: {
      setRoutes(routes) {
        this.addRoutes = routes
        this.routes = constantRoutes.concat(routes)
      },
      setDefaultRoutes(routes) {
        this.defaultRoutes = constantRoutes.concat(routes)
      },
      setTopbarRoutes(routes) {
        this.topbarRouters = routes
      },
      setSidebarRouters(routes) {
        // 最终去重，防止任何来源的重复菜单
        this.sidebarRouters = deduplicateSidebarRoutes(routes || [])
      },
      // 使用前端静态路由
      setStaticRoutes() {
        const validRoutes = filterStaticRoutes(constantRoutes)
        const dedupedRoutes = deduplicateSidebarRoutes(validRoutes)
        this.setSidebarRouters(dedupedRoutes)
        this.setRoutes([])
        this.setDefaultRoutes(dedupedRoutes)
        this.setTopbarRoutes(dedupedRoutes)
      },
      generateRoutes(roles) {
        return new Promise(resolve => {
          // 直接使用前端静态路由，严格去重
          const validRoutes = filterStaticRoutes(constantRoutes)
          const dedupedRoutes = deduplicateSidebarRoutes(validRoutes)
          this.setSidebarRouters(dedupedRoutes)
          this.setRoutes([])
          this.setDefaultRoutes(dedupedRoutes)
          this.setTopbarRoutes(dedupedRoutes)
          resolve([])
        })
      }
    }
  }
)

// 过滤静态路由，移除不需要显示的，并严格去重
function shouldKeepStaticRoute(route) {
  // 跳过登录、注册、错误页面、重定向等
  if (route.path === '/login' || route.path === '/register') return false
  if (route.path === '/401' || route.path.includes('redirect') || route.path.includes('pathMatch')) return false
  if (route.hidden) return false
  if (route.permissions && !auth.hasPermiOr(route.permissions)) return false
  if (route.roles && !auth.hasRoleOr(route.roles)) return false
  return true
}

function filterStaticRoutes(routes, parentPath = '') {
  const seenPaths = new Set()

  return routes.reduce((result, route) => {
    if (!shouldKeepStaticRoute(route)) return result

    // 使用 path 或 name 作为唯一标识，防止重复
    const routeKey = route.path || route.name || JSON.stringify(route.meta || {})
    if (seenPaths.has(routeKey)) return result
    seenPaths.add(routeKey)

    const nextRoute = { ...route }
    if (route.children && route.children.length > 0) {
      const childPaths = new Set()
      const filteredChildren = filterStaticRoutes(route.children, route.path || parentPath).filter(child => {
        const fullPath = `${parentPath || route.path || ''}/${child.path || ''}`
        if (childPaths.has(fullPath)) return false
        childPaths.add(fullPath)
        return true
      })

      if (filteredChildren.length > 0) {
        nextRoute.children = filteredChildren
      } else {
        delete nextRoute.children
      }
    }

    result.push(nextRoute)
    return result
  }, [])
}

// 对侧边栏路由做最终去重，确保同一 path 只出现一次
function deduplicateSidebarRoutes(routes) {
  const seen = new Set()
  return routes.filter(route => {
    const key = route.path || route.name || (route.meta && route.meta.title)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// 遍历后台传来的路由字符串，转换为组件对象
function filterAsyncRouter(asyncRouterMap, lastRouter = false, type = false) {
  return asyncRouterMap.filter(route => {
    if (type && route.children) {
      route.children = filterChildren(route.children)
    }
    if (route.component) {
      if (route.component === 'Layout') {
        route.component = Layout
      } else if (route.component === 'ParentView') {
        route.component = ParentView
      } else if (route.component === 'InnerLink') {
        route.component = InnerLink
      } else {
        route.component = loadView(route.component)
      }
    }
    if (route.children != null && route.children && route.children.length) {
      route.children = filterAsyncRouter(route.children, route, type)
    } else {
      delete route['children']
      delete route['redirect']
    }
    return true
  })
}

function filterChildren(childrenMap, lastRouter = false) {
  var children = []
  childrenMap.forEach(el => {
    el.path = lastRouter ? lastRouter.path + '/' + el.path : el.path
    if (el.children && el.children.length && el.component === 'ParentView') {
      children = children.concat(filterChildren(el.children, el))
    } else {
      children.push(el)
    }
  })
  return children
}

export function filterDynamicRoutes(routes) {
  const res = []
  routes.forEach(route => {
    if (route.permissions) {
      if (auth.hasPermiOr(route.permissions)) {
        res.push(route)
      }
    } else if (route.roles) {
      if (auth.hasRoleOr(route.roles)) {
        res.push(route)
      }
    }
  })
  return res
}

export const loadView = (view) => {
  let res
  for (const path in modules) {
    const dir = path.split('views/')[1].split('.vue')[0]
    if (dir === view) {
      res = () => modules[path]()
    }
  }
  return res
}

export default usePermissionStore
