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

const expectAnyText = (relativePath, snippets) => {
  const fullPath = expectFile(relativePath)
  const content = readFileSync(fullPath, 'utf8')
  assertTruthy(
    snippets.some((snippet) => content.includes(snippet)),
    `expected ${relativePath} to contain one of: ${snippets.join(' | ')}`
  )
}

const run = () => {
  expectFile('src/pages/_components/MobileHubPageShell.vue')
  expectFile('src/pages/_components/MobileWorkbenchPageShell.vue')
  expectFile('src/pages/_components/MobileWorkbenchSectionCard.vue')
  expectFile('src/pages/_components/MobileActionButton.vue')
  expectFile('src/pages/ai/_components/shared/AiTipChipRow.vue')
  expectFile('src/pages/ai/_components/shared/AiMediaCard.vue')
  expectFile('src/pages/ai/_components/shared/AiHistoryRecordCard.vue')
  expectFile('src/pages/ai/_components/video/VideoTypeSelector.vue')
  expectFile('src/pages/ai/_components/video/VideoPlayerSelector.vue')

  expectText('src/pages/ai/index/index.vue', "import MobileHubPageShell from '../../_components/MobileHubPageShell.vue'")
  expectText('src/pages/ai/avatar/index.vue', "import MobileWorkbenchPageShell from '../../_components/MobileWorkbenchPageShell.vue'")
  expectText('src/pages/ai/avatar/jersey/index.vue', "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'")
  expectText('src/pages/ai/pose/index.vue', "import AppPageHeader from '../../_components/AppPageHeader.vue'")
  expectText('src/pages/ai/pose/index.vue', '<view class="pose-lab-page">')
  expectText('src/pages/ai/pose/match/index.vue', "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'")
  expectText('src/pages/ai/pose/training/index.vue', "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'")
  expectText('src/pages/ai/pose/report/index.vue', "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'")
  expectText('src/pages/ai/reid/index.vue', "import AppPageHeader from '../../_components/AppPageHeader.vue'")
  expectText('src/pages/ai/reid/video/index.vue', "import AppPageHeader from '../../../_components/AppPageHeader.vue'")
  expectText('src/pages/ai/reid/history/index.vue', "import AppPageHeader from '../../../_components/AppPageHeader.vue'")
  expectText('src/pages/ai/reid/feedback/index.vue', "import AppPageHeader from '../../../_components/AppPageHeader.vue'")
  expectText('src/pages/ai/video/index.vue', "import MobileWorkbenchPageShell from '../../_components/MobileWorkbenchPageShell.vue'")
  expectText('src/pages/ai/video/clip.vue', "import MobileWorkbenchPageShell from '../../_components/MobileWorkbenchPageShell.vue'")
  expectText('src/pages/ai/scout/index.vue', "import MobileWorkbenchPageShell from '../../_components/MobileWorkbenchPageShell.vue'")
  expectText('src/pages/ai/scout/report/index.vue', "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'")

  expectText('src/pages/ai/avatar/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/ai/avatar/jersey/index.vue', '<MobileWorkbenchSectionCard')
  expectAnyText('src/pages/ai/pose/index.vue', ['<MobileWorkbenchSectionCard', '<view class="pose-score-grid">'])
  expectText('src/pages/ai/pose/match/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/ai/pose/training/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/ai/pose/report/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/ai/reid/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/ai/reid/video/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/ai/reid/history/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/ai/reid/feedback/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/ai/video/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/ai/video/clip.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/ai/scout/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/ai/scout/report/index.vue', '<MobileWorkbenchSectionCard')

  console.log('AI page shell tests passed.')
}

run()
