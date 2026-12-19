function normalizeKey(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

export function createAgentActionRegistry() {
  const adaptersByPageKey = new Map()
  const adaptersByRoute = new Map()

  function registerAdapter(adapter) {
    const pageKey = normalizeKey(adapter?.pageKey)
    const route = normalizeKey(adapter?.route)
    if (!pageKey) {
      throw new Error('页面适配器必须提供 pageKey')
    }
    adaptersByPageKey.set(pageKey, adapter)
    if (route) {
      adaptersByRoute.set(route, adapter)
    }
    return () => unregisterAdapter(pageKey)
  }

  function unregisterAdapter(pageKey) {
    const key = normalizeKey(pageKey)
    const adapter = adaptersByPageKey.get(key)
    if (!adapter) {
      return
    }
    adaptersByPageKey.delete(key)
    if (normalizeKey(adapter.route)) {
      adaptersByRoute.delete(adapter.route)
    }
  }

  function getAdapterByPageKey(pageKey) {
    return adaptersByPageKey.get(normalizeKey(pageKey)) || null
  }

  function getAdapterByRoute(route) {
    return adaptersByRoute.get(normalizeKey(route)) || null
  }

  function findAdapter(action, currentRoute = '') {
    return (
      getAdapterByPageKey(action?.payload?.pageKey) ||
      getAdapterByRoute(action?.payload?.route) ||
      getAdapterByRoute(currentRoute)
    )
  }

  return {
    registerAdapter,
    unregisterAdapter,
    getAdapterByPageKey,
    getAdapterByRoute,
    findAdapter
  }
}
