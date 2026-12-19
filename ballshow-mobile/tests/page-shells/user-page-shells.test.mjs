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
  expectFile('src/pages/_components/MobileWorkbenchPageShell.vue')
  expectFile('src/pages/_components/MobileWorkbenchSectionCard.vue')

  expectText(
    'src/pages/market/trend/index.vue',
    "import MobileWorkbenchPageShell from '../../_components/MobileWorkbenchPageShell.vue'"
  )
  expectText(
    'src/pages/market/trend/index.vue',
    "import MobileWorkbenchSectionCard from '../../_components/MobileWorkbenchSectionCard.vue'"
  )
  expectText('src/pages/market/trend/index.vue', '<MobileWorkbenchSectionCard')

  expectText(
    'src/pages/dashboard/mobile/index.vue',
    "import MobileWorkbenchPageShell from '../../_components/MobileWorkbenchPageShell.vue'"
  )
  expectText(
    'src/pages/dashboard/mobile/index.vue',
    "import MobileWorkbenchSectionCard from '../../_components/MobileWorkbenchSectionCard.vue'"
  )
  expectText('src/pages/dashboard/mobile/index.vue', '<MobileWorkbenchSectionCard')

  console.log('User page shell tests passed.')
}

run()
