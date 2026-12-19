/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'

  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>
  export default component
}

declare module '*.uts' {
  const utsModule: unknown
  export default utsModule
}

declare module 'node:fs' {
  export const readFileSync: (path: string | URL, encoding: string) => string
}

declare module 'node:path' {
  export const resolve: (...paths: string[]) => string
}

declare const process: {
  cwd: () => string
}
