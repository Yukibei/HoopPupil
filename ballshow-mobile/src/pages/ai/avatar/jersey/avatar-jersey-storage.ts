import { formatDateTime } from '../../../../utils/format'
import type { AvatarJerseyStyleId } from './avatar-jersey-directory.js'

export interface AvatarJerseyDraftRecord {
  draftId: string
  avatarId: string
  previewImage: string
  sourceTitle: string
  styleLabel: string
  teamId: string
  teamName: string
  styleId: AvatarJerseyStyleId
  playerName: string
  jerseyNumber: string
  badgeText: string
  paletteLine: string
  createdAt: string
  createdText: string
}

interface SaveAvatarJerseyDraftPayload {
  avatarId: string
  previewImage: string
  sourceTitle: string
  styleLabel: string
  teamId: string
  teamName: string
  styleId: AvatarJerseyStyleId
  playerName: string
  jerseyNumber: string
  badgeText: string
  paletteLine: string
}

const STORAGE_KEY = 'BallShow-Mobile-Avatar-Jersey-Drafts'

const readAvatarJerseyDrafts = (): AvatarJerseyDraftRecord[] => {
  const stored = uni.getStorageSync(STORAGE_KEY) as AvatarJerseyDraftRecord[] | undefined
  return Array.isArray(stored) ? stored : []
}

const writeAvatarJerseyDrafts = (records: AvatarJerseyDraftRecord[]) => {
  uni.setStorageSync(STORAGE_KEY, records)
}

const createDraftId = () => `JY${Date.now().toString().slice(-10)}`

export const listAvatarJerseyDraftRecords = () => readAvatarJerseyDrafts()

export const saveAvatarJerseyDraftRecord = (
  payload: SaveAvatarJerseyDraftPayload
): AvatarJerseyDraftRecord => {
  const now = new Date().toISOString()
  const record: AvatarJerseyDraftRecord = {
    draftId: createDraftId(),
    avatarId: payload.avatarId,
    previewImage: payload.previewImage,
    sourceTitle: payload.sourceTitle,
    styleLabel: payload.styleLabel,
    teamId: payload.teamId,
    teamName: payload.teamName,
    styleId: payload.styleId,
    playerName: payload.playerName,
    jerseyNumber: payload.jerseyNumber,
    badgeText: payload.badgeText,
    paletteLine: payload.paletteLine,
    createdAt: now,
    createdText: formatDateTime(now)
  }

  writeAvatarJerseyDrafts([record, ...readAvatarJerseyDrafts()].slice(0, 12))
  return record
}
