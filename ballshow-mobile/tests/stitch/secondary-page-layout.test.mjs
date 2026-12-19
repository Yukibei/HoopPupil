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
  expectText('src/pages/ai/pose/index.vue', 'class="pose-lab-page"')
  expectText('src/pages/ai/pose/index.vue', 'class="pose-lab-hero"')

  expectText('src/pages/ai/pose/report/index.vue', 'class="pose-report-page"')
  expectText('src/pages/ai/pose/report/index.vue', 'class="score-ring"')

  expectText('src/pages/ai/reid/index.vue', 'class="reid-search-page"')
  expectText('src/pages/ai/reid/index.vue', 'class="reid-result-card"')

  expectText('src/pages/ai/scout/report/index.vue', 'class="scout-dossier-page"')
  expectText('src/pages/ai/scout/report/index.vue', 'class="dossier-radar-card"')

  expectText('src/pages/ai/video/index.vue', 'class="video-workbench-page"')
  expectText('src/pages/ai/video/index.vue', 'class="generate-task-card"')

  expectText('src/pages/basketball/analytics/stats/index.vue', 'class="leaderboard-page"')
  expectText('src/pages/basketball/analytics/stats/index.vue', 'class="leaderboard-hero"')

  expectText('src/pages/basketball/analytics/shot-chart/index.vue', 'class="shot-chart-page"')
  expectText('src/pages/basketball/analytics/shot-chart/index.vue', 'class="court-chart-panel"')

  expectText('src/pages/basketball/court/list/index.vue', 'class="court-discovery-page"')
  expectText('src/pages/basketball/court/list/index.vue', 'class="court-sheet"')

  expectText('src/pages/community/post/detail/index.vue', 'class="post-detail-page"')
  expectText('src/pages/community/post/detail/index.vue', 'class="comment-preview-card"')

  expectText('src/pages/community/post/create/index.vue', 'class="create-post-page"')
  expectText('src/pages/community/post/create/index.vue', 'class="topic-chip-row"')

  expectText('src/pages/mine/edit-profile.vue', 'class="edit-profile-page"')
  expectText('src/pages/mine/edit-profile.vue', 'class="identity-card"')

  expectText('src/pages/mine/settings.vue', 'class="settings-page"')
  expectText('src/pages/mine/settings.vue', 'class="settings-group"')

  console.log('Secondary stitch page layout tests passed.')
}

run()
