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
  expectFile('src/pages/community/center/index.vue')
  expectFile('src/pages/community/center/_hero.scss')
  expectFile('src/pages/community/center/_sections.scss')

  expectText(
    'src/pages/community/center/index.vue',
    "import { creators, fallbackTopics, quickChips } from './pageContent'"
  )
  expectText('src/pages/community/center/index.vue', 'class="community-hero"')
  expectText('src/pages/community/center/index.vue', 'class="quick-chip-bar"')
  expectText('src/pages/community/center/index.vue', 'class="featured-topic"')
  expectText('src/pages/community/center/index.vue', 'class="action-grid"')
  expectText('src/pages/community/center/index.vue', 'class="creator-row"')
  expectText('src/pages/community/center/index.scss', "@use './_sections.scss';")
  expectText('src/pages/community/center/_sections.scss', '.featured-topic')
  expectText('src/pages/community/center/_sections.scss', '.creator-card')

  console.log('Community center layout tests passed.')
}

run()
