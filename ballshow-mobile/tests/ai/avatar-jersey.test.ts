import { AI_PAGE_ROUTES } from '../../src/utils/pageRoutes.js'
import {
  buildAvatarJerseyPreview,
  listAvatarJerseyStyleOptions,
  listAvatarJerseyTeamOptions,
  resolveAvatarJerseySource
} from '../../src/pages/ai/avatar/jersey/avatar-jersey-directory.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertTruthy = (value: unknown, message: string) => {
  if (!value) {
    throw new Error(message)
  }
}

const run = () => {
  assertEqual(
    (AI_PAGE_ROUTES as Record<string, string>).jersey,
    '/pages/ai/avatar/jersey/index',
    'ai avatar jersey route should be registered'
  )

  const teamOptions = listAvatarJerseyTeamOptions()
  const styleOptions = listAvatarJerseyStyleOptions()

  assertEqual(teamOptions.length, 6, 'avatar jersey should expose curated team templates')
  assertEqual(teamOptions[0]?.teamId, 'lakers', 'avatar jersey should keep stable team ordering')
  assertEqual(teamOptions[2]?.numberPresets[1], '11', 'avatar jersey should expose number presets')
  assertEqual(styleOptions.length, 3, 'avatar jersey should expose style presets')
  assertEqual(styleOptions[1]?.styleId, 'city-night', 'avatar jersey should expose city-night style')

  const source = resolveAvatarJerseySource({
    avatarId: 'avatar-301',
    previewImage: 'https://img.example.com/avatar-301.png',
    styleLabel: '灌篮高手',
    sourceTitle: '最近头像作品'
  })

  assertEqual(source.avatarId, 'avatar-301', 'avatar jersey should retain passed avatar id')
  assertEqual(source.sourceTitle, '最近头像作品', 'avatar jersey should expose source title')
  assertEqual(source.styleLabel, '灌篮高手', 'avatar jersey should expose source style label')

  const preview = buildAvatarJerseyPreview({
    source,
    teamId: 'warriors',
    styleId: 'retro-classic',
    playerName: 'LIN',
    jerseyNumber: '30'
  })

  assertEqual(preview.heroTitle, '勇士 30 号定制稿', 'avatar jersey preview should expose composed title')
  assertEqual(preview.teamName, '金州勇士', 'avatar jersey preview should expose team name')
  assertEqual(preview.styleLabel, '复古经典版', 'avatar jersey preview should expose style label')
  assertEqual(preview.summaryCards[0]?.value, '30', 'avatar jersey preview should expose jersey number')
  assertEqual(preview.paletteCards[1]?.label, '点缀色', 'avatar jersey preview should expose palette labels')
  assertTruthy(preview.storyline[0], 'avatar jersey preview should expose storyline copy')

  console.log('AI avatar jersey tests passed.')
}

run()
