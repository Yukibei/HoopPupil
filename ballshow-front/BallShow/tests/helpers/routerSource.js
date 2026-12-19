import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

const routerFiles = [
  '../../src/router/index.js',
  '../../src/router/modules/createMeta.js',
  '../../src/router/modules/basketball.js',
  '../../src/router/modules/reid.js',
  '../../src/router/modules/ai-center.js',
  '../../src/router/modules/ai-pose.js'
]

export function readRouterSource() {
  return routerFiles
    .map((relativePath) => readFileSync(resolve(currentDir, relativePath), 'utf8'))
    .join('\n')
    .replace(/\s+/g, ' ')
}
