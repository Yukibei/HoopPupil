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

const expectNoText = (relativePath, snippet) => {
  const fullPath = expectFile(relativePath)
  const content = readFileSync(fullPath, 'utf8')
  assertTruthy(!content.includes(snippet), `expected ${relativePath} to not contain: ${snippet}`)
}

const run = () => {
  expectFile('src/pages/_components/MobileWorkbenchPageShell.vue')
  expectFile('src/pages/_components/MobileWorkbenchSectionCard.vue')

  expectText(
    'src/pages/community/article/detail/index.vue',
    "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'"
  )
  expectText(
    'src/pages/community/article/detail/index.vue',
    "import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'"
  )
  expectText(
    'src/pages/community/game/detail/index.vue',
    "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'"
  )
  expectText(
    'src/pages/community/game/player-rating/index.vue',
    "import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'"
  )
  expectText(
    'src/pages/community/game/player-rating/index.vue',
    "import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'"
  )

  expectText('src/pages/community/article/detail/index.vue', '<MobileWorkbenchSectionCard')
  expectText('src/pages/community/game/player-rating/index.vue', '<MobileWorkbenchSectionCard')

  const gameSections = [
    'CommunityGameBriefingSection.vue',
    'CommunityGameSquadSection.vue',
    'CommunityGamePlayerEntrySection.vue',
    'CommunityGameTopicSection.vue',
    'CommunityGameHotTakeSection.vue',
    'CommunityGameFollowUpSection.vue'
  ]

  gameSections.forEach((fileName) => {
    const relativePath = `src/pages/community/game/detail/_components/${fileName}`
    expectText(
      relativePath,
      "import MobileWorkbenchSectionCard from '../../../../_components/MobileWorkbenchSectionCard.vue'"
    )
    expectText(relativePath, '<MobileWorkbenchSectionCard')
    expectNoText(relativePath, 'MobileFeatureSectionCard')
  })

  expectNoText('src/pages/community/article/detail/index.vue', 'MobileFeaturePageShell')
  expectNoText('src/pages/community/article/detail/index.vue', 'MobileFeatureSectionCard')
  expectNoText('src/pages/community/game/detail/index.vue', 'MobileFeaturePageShell')
  expectNoText('src/pages/community/game/player-rating/index.vue', 'MobileFeaturePageShell')
  expectNoText('src/pages/community/game/player-rating/index.vue', 'MobileFeatureSectionCard')

  console.log('Community page shell tests passed.')
}

run()
