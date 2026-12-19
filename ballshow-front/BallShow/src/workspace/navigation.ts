import { computed, type Component } from 'vue'
import { useRouter, type RouteRecordRaw } from 'vue-router'
import auth from '@/plugins/auth'
import { workspaceGroups, type WorkspacePageKind } from './catalog'

export { workspaceGroups } from './catalog'
export type WorkspaceGroupId = typeof workspaceGroups[number]['id']
export interface WorkspaceEntry {
  path: string
  title: string
  group: WorkspaceGroupId
  kind: WorkspacePageKind
  primary: boolean
  icon?: Component
}
type CatalogRoute = RouteRecordRaw & { roles?: string[]; permissions?: string[] }

const catalogEntries: WorkspaceEntry[] = workspaceGroups.flatMap(group => group.pages.map(page => ({
  path: page.path, title: page.title, kind: page.kind, group: group.id,
  primary: 'primary' in page && page.primary,
  icon: 'icon' in page ? page.icon : undefined
})))
const pageOwners = [...catalogEntries].sort((left, right) => right.path.length - left.path.length)

export function getWorkspaceEntry(path: string) {
  return pageOwners.find(page => path === page.path || path.startsWith(page.path + '/'))
}

export function getWorkspaceGroup(path: string) {
  const entry = getWorkspaceEntry(path)
  return workspaceGroups.find(group => group.id === entry?.group)
    || workspaceGroups.find(group => group.match.test(path))
}

export function useWorkspaceNavigation() {
  const router = useRouter()
  const entries = computed(() => {
    const accessiblePaths = new Set<string>()
    function collect(routes: readonly CatalogRoute[], parent = '', allowed = true) {
      for (const record of routes) {
        const path = record.path.startsWith('/') ? record.path : `${parent}/${record.path}`.replace(/\/$/, '')
        const accessible = allowed
          && (!record.roles || auth.hasRoleOr(record.roles))
          && (!record.permissions || auth.hasPermiOr(record.permissions))
        if (!accessible || record.meta?.workspaceHidden) continue
        if (record.children?.length) collect(record.children as CatalogRoute[], path, accessible)
        else if (!record.redirect && !path.includes(':') && !path.startsWith('/debug/')) accessiblePaths.add(path)
      }
    }
    collect(router.options.routes)
    return catalogEntries.filter(page => accessiblePaths.has(page.path) && (page.group !== 'manage' || auth.hasRole('admin')))
  })
  const groups = computed(() => workspaceGroups
    .map(group => {
      const pages = entries.value.filter(item => item.group === group.id)
      return { ...group, entries: pages, path: pages.find(page => page.primary)?.path || pages[0]?.path || '' }
    })
    .filter(group => group.entries.length > 0))
  return { entries, groups }
}

