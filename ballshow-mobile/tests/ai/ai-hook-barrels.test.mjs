import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const assertTruthy = (value, message) => {
  if (!value) {
    throw new Error(message)
  }
}

const projectRoot = resolve(process.cwd())

const expectFile = (relativePath) => {
  const fullPath = resolve(projectRoot, relativePath)
  assertTruthy(existsSync(fullPath), `expected file to exist: ${relativePath}`)
  return fullPath
}

const expectText = (relativePath, snippet) => {
  const fullPath = expectFile(relativePath)
  const content = readFileSync(fullPath, 'utf8')
  assertTruthy(content.includes(snippet), `expected ${relativePath} to contain: ${snippet}`)
}

const run = () => {
  expectFile('src/hooks/ai/avatar/index.ts')
  expectFile('src/hooks/ai/pose/index.ts')
  expectFile('src/hooks/ai/reid/index.ts')
  expectFile('src/hooks/ai/scout/index.ts')
  expectFile('src/hooks/ai/video/index.ts')

  expectText('src/hooks/ai/index.ts', "export * from './avatar/index.js'")
  expectText('src/hooks/ai/index.ts', "export * from './reid/index.js'")
  expectText('src/hooks/ai/reid/index.ts', "export * from './types.js'")

  console.log('AI hook barrel tests passed.')
}

run()
