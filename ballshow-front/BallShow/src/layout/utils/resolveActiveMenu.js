function pickQueryValue(value) {
  if (Array.isArray(value)) {
    return value[0] || ''
  }
  return typeof value === 'string' ? value : ''
}

export function resolveActiveMenu(route) {
  const queryActiveMenu = pickQueryValue(route?.query?.menuHighlight)
  if (queryActiveMenu) {
    return queryActiveMenu
  }

  const metaActiveMenu = route?.meta?.activeMenu
  if (typeof metaActiveMenu === 'string' && metaActiveMenu) {
    return metaActiveMenu
  }

  return route?.path || ''
}
