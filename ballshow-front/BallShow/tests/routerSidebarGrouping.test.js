import test from 'node:test'
import assert from 'node:assert/strict'
import { readRouterSource } from './helpers/routerSource.js'

const normalizedSource = readRouterSource()

function escapePattern(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function assertRouteTitle(path, title) {
  const pattern = new RegExp(
    `path:\\s*'${escapePattern(path)}'[\\s\\S]*?(title:\\s*'${escapePattern(title)}'|createMeta\\('${escapePattern(title)}')`
  )
  assert.match(normalizedSource, pattern)
}

test('sidebar should expose the new product-first top-level groups', () => {
  assertRouteTitle('/reid', '球员检索')
  assertRouteTitle('/player-data', '球员数据')
  assertRouteTitle('/ai-center', 'AI 能力中心')
  assertRouteTitle('/community', '球迷社区')
  assertRouteTitle('/lifestyle', '生活广场')
  assertRouteTitle('/debug', '调试入口')
})

test('ai center should collapse into overview report and action entries', () => {
  assertRouteTitle('overview', 'AI展示台')
  assertRouteTitle('report', '球探报告')
  assertRouteTitle('action', '动作分析')
  assert.doesNotMatch(normalizedSource, /path:\s*'pose'[\s\S]*?createMeta\('姿态分析'/)
  assert.doesNotMatch(normalizedSource, /path:\s*'video'[\s\S]*?createMeta\('AI视频'/)
})

test('debug entry should group legacy hidden pages for admin users', () => {
  assert.match(normalizedSource, /path:\s*'\/debug'[\s\S]*?roles:\s*\[\s*'admin'\s*\]/)
  assertRouteTitle('legacy-basketball', '旧版篮球页')
  assertRouteTitle('legacy-ai', '旧版AI页')
  assertRouteTitle('legacy-system', '旧版系统页')
  assertRouteTitle('legacy-monitor', '旧版监控页')
  assertRouteTitle('legacy-tool', '旧版工具页')
  assertRouteTitle('player', '球员管理')
  assertRouteTitle('team', '球队管理')
  assertRouteTitle('gallery', '图库管理')
  assertRouteTitle('match', '比赛管理')
  assertRouteTitle('court-manage', '球场管理')
  assertRouteTitle('pose-match', '姿态匹配')
  assertRouteTitle('pose-scout', '球探对标')
  assertRouteTitle('pose-training', '互动训练')
  assertRouteTitle('avatar', 'AI头像')
  assertRouteTitle('user', '用户管理')
  assertRouteTitle('online', '在线用户')
  assertRouteTitle('gen', '代码生成')
})

test('legacy standalone menus should become hidden compatibility routes', () => {
  assert.match(normalizedSource, /path:\s*'\/basketball'[\s\S]*?hidden:\s*true/)
  assert.match(normalizedSource, /path:\s*'\/ai-video'[\s\S]*?hidden:\s*true/)
  assert.match(normalizedSource, /path:\s*'\/ai-pose'[\s\S]*?hidden:\s*true/)
  assert.match(normalizedSource, /path:\s*'\/market'[\s\S]*?hidden:\s*true/)
  assert.match(normalizedSource, /path:\s*'\/system'[\s\S]*?hidden:\s*true/)
  assert.match(normalizedSource, /path:\s*'\/monitor'[\s\S]*?hidden:\s*true/)
  assert.match(normalizedSource, /path:\s*'\/tool'[\s\S]*?hidden:\s*true/)
  assert.match(normalizedSource, /path:\s*'court-manage'[\s\S]*?hidden:\s*true/)
})

test('legacy ai pages should highlight the new grouped sidebar entries', () => {
  assert.match(normalizedSource, /activeMenu:\s*'\/ai-center\/report'/)
  assert.match(normalizedSource, /activeMenu:\s*'\/ai-center\/action'/)
  assert.match(normalizedSource, /activeMenu:\s*'\/ai-center\/overview'/)
  assert.match(normalizedSource, /activeMenu:\s*'\/debug\/legacy-system\/user'/)
  assert.match(normalizedSource, /activeMenu:\s*'\/debug\/legacy-monitor\/job'/)
  assert.match(normalizedSource, /activeMenu:\s*'\/debug\/legacy-tool\/gen'/)
})
