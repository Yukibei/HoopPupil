import {
  AVATAR_JERSEY_STYLE_OPTIONS,
  AVATAR_JERSEY_TEAM_OPTIONS
} from './avatar-jersey-presets.js'

export type {
  AvatarJerseyStyleId,
  AvatarJerseyStyleOption,
  AvatarJerseyTeamOption
} from './avatar-jersey-presets.js'

export interface AvatarJerseySourceQuery {
  avatarId?: string
  previewImage?: string
  styleLabel?: string
  sourceTitle?: string
}

export interface AvatarJerseySource {
  avatarId: string
  previewImage: string
  styleLabel: string
  sourceTitle: string
  sourceTag: string
  hintLine: string
}

export interface AvatarJerseyMetricCard {
  label: string
  value: string
  hint: string
}

export interface AvatarJerseyPaletteCard {
  label: string
  value: string
  color: string
}

export interface AvatarJerseyPreviewModel {
  heroTitle: string
  heroBadge: string
  teamName: string
  styleLabel: string
  playerName: string
  jerseyNumber: string
  sourceLine: string
  finishText: string
  fallbackMonogram: string
  surfaceGradient: string
  shadowColor: string
  primaryColor: string
  accentColor: string
  trimColor: string
  summaryCards: AvatarJerseyMetricCard[]
  paletteCards: AvatarJerseyPaletteCard[]
  storyline: string[]
}

interface BuildAvatarJerseyPreviewOptions {
  source: AvatarJerseySource
  teamId: string
  styleId: import('./avatar-jersey-presets.js').AvatarJerseyStyleId
  playerName: string
  jerseyNumber: string
}

const toText = (value: unknown, fallback = '') => {
  if (value === null || value === undefined || value === '') {
    return fallback
  }

  return String(value)
}

const normalizePlayerName = (value: string) => toText(value, 'PLAYER').trim().slice(0, 12) || 'PLAYER'

const normalizeJerseyNumber = (value: string) => {
  const numericValue = Number.parseInt(toText(value, '23'), 10)
  if (!Number.isFinite(numericValue)) {
    return '23'
  }

  return String(Math.min(99, Math.max(0, numericValue)))
}

const buildFallbackMonogram = (playerName: string, teamName: string) => {
  const normalizedName = normalizePlayerName(playerName)
  if (/^[a-z0-9 ]+$/i.test(normalizedName)) {
    return normalizedName.replace(/\s+/g, '').slice(0, 2).toUpperCase() || 'BS'
  }

  return normalizedName.slice(0, 2) || teamName.slice(0, 2)
}

export const listAvatarJerseyTeamOptions = () => AVATAR_JERSEY_TEAM_OPTIONS

export const listAvatarJerseyStyleOptions = () => AVATAR_JERSEY_STYLE_OPTIONS

export const getAvatarJerseyTeamOption = (teamId?: string) =>
  AVATAR_JERSEY_TEAM_OPTIONS.find((item) => item.teamId === teamId) || AVATAR_JERSEY_TEAM_OPTIONS[0]

export const getAvatarJerseyStyleOption = (
  styleId?: import('./avatar-jersey-presets.js').AvatarJerseyStyleId
) => AVATAR_JERSEY_STYLE_OPTIONS.find((item) => item.styleId === styleId) || AVATAR_JERSEY_STYLE_OPTIONS[0]

export const resolveAvatarJerseySource = (
  query: Partial<AvatarJerseySourceQuery> = {}
): AvatarJerseySource => {
  const hasRealSource = Boolean(query.avatarId || query.previewImage)

  return {
    avatarId: toText(query.avatarId),
    previewImage: toText(query.previewImage),
    styleLabel: toText(query.styleLabel, '热血头像'),
    sourceTitle: toText(query.sourceTitle, hasRealSource ? '已选头像作品' : '当前定制底稿'),
    sourceTag: hasRealSource ? '头像底稿' : '待补底稿',
    hintLine: hasRealSource
      ? '当前从头像页带入底稿，保存本地定制时会沿用这条工作流。'
      : '建议先从头像页带入最近作品，也可以先完成球队、号码和风格配置。'
  }
}

export const buildAvatarJerseyPreview = ({
  source,
  teamId,
  styleId,
  playerName,
  jerseyNumber
}: BuildAvatarJerseyPreviewOptions): AvatarJerseyPreviewModel => {
  const team = getAvatarJerseyTeamOption(teamId)
  const style = getAvatarJerseyStyleOption(styleId)
  const normalizedName = normalizePlayerName(playerName)
  const normalizedNumber = normalizeJerseyNumber(jerseyNumber)
  const heroTeamName = team.teamName.replace(/^.*?(湖人|凯尔特人|勇士|公牛|篮网|热火)$/, '$1')

  return {
    heroTitle: `${heroTeamName} ${normalizedNumber} 号定制稿`,
    heroBadge: style.badgeText,
    teamName: team.teamName,
    styleLabel: style.label,
    playerName: normalizedName,
    jerseyNumber: normalizedNumber,
    sourceLine: `${source.sourceTitle} / ${source.styleLabel}`,
    finishText: style.finishText,
    fallbackMonogram: buildFallbackMonogram(normalizedName, team.teamName),
    surfaceGradient: team.palette.surfaceGradient,
    shadowColor: team.palette.shadowColor,
    primaryColor: team.palette.primary,
    accentColor: team.palette.accent,
    trimColor: team.palette.trim,
    summaryCards: [
      { label: '球衣号码', value: normalizedNumber, hint: team.badgeText },
      { label: '印字名称', value: normalizedName, hint: style.finishText },
      { label: '底稿来源', value: source.sourceTag, hint: source.styleLabel }
    ],
    paletteCards: [
      { label: '主色', value: team.cityLabel, color: team.palette.primary },
      { label: '点缀色', value: team.accentText, color: team.palette.accent },
      { label: '号码描边', value: style.badgeText, color: team.palette.trim }
    ],
    storyline: [
      `${style.storyPrefix}，并保留 ${team.badgeText} 的第一视觉记忆点。`,
      `${team.storyHint} 当前更适合做 ${style.label} 这类移动端海报预览。`,
      `底稿已标记为“${source.sourceTitle}”，保存到本地草稿后可随时继续调整。`
    ]
  }
}
