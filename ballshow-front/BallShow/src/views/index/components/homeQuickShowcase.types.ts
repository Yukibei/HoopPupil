import type { Component } from 'vue'

export interface HomeQuickLink {
  path?: string
  routePath?: string
  title: string
  group: string
  icon: Component
  iconClass?: string
  colorClass?: string
  query?: Record<string, unknown> | string
  externalUrl?: string
}
