import { computed, ref } from 'vue'
import {
  buildAvatarJerseyPreview,
  listAvatarJerseyStyleOptions,
  listAvatarJerseyTeamOptions,
  resolveAvatarJerseySource,
  type AvatarJerseyPreviewModel,
  type AvatarJerseySource,
  type AvatarJerseySourceQuery,
  type AvatarJerseyStyleId
} from './avatar-jersey-directory.js'
import {
  listAvatarJerseyDraftRecords,
  saveAvatarJerseyDraftRecord,
  type AvatarJerseyDraftRecord
} from './avatar-jersey-storage.js'

export interface AvatarJerseyDraftCard {
  draftId: string
  title: string
  metaLine: string
  badgeText: string
  paletteLine: string
  createdText: string
}

const clampNumber = (value: number) => String(Math.min(99, Math.max(0, Math.round(value))))

const toDraftCard = (record: AvatarJerseyDraftRecord): AvatarJerseyDraftCard => ({
  draftId: record.draftId,
  title: `${record.teamName} / ${record.playerName}`,
  metaLine: `${record.styleLabel} · ${record.jerseyNumber} 号`,
  badgeText: record.badgeText,
  paletteLine: record.paletteLine,
  createdText: record.createdText
})

const toDraftCards = (): AvatarJerseyDraftCard[] =>
  listAvatarJerseyDraftRecords().map(toDraftCard)

const findDraftRecord = (draftId: string) =>
  listAvatarJerseyDraftRecords().find((item) => item.draftId === draftId) || null

const buildStoredDraftRecord = (
  preview: AvatarJerseyPreviewModel,
  source: AvatarJerseySource,
  teamId: string,
  styleId: AvatarJerseyStyleId
) =>
  saveAvatarJerseyDraftRecord({
    avatarId: source.avatarId,
    previewImage: source.previewImage,
    sourceTitle: source.sourceTitle,
    styleLabel: source.styleLabel,
    teamId,
    teamName: preview.teamName,
    styleId,
    playerName: preview.playerName,
    jerseyNumber: preview.jerseyNumber,
    badgeText: preview.heroBadge,
    paletteLine: `${preview.paletteCards[0]?.label} ${preview.paletteCards[0]?.color} / ${preview.paletteCards[1]?.color}`
  })

const toFallbackDraftCard = (preview: AvatarJerseyPreviewModel): AvatarJerseyDraftCard => ({
  draftId: `${preview.teamName}-${preview.jerseyNumber}-${preview.heroBadge}`,
  title: `${preview.teamName} / ${preview.playerName}`,
  metaLine: `${preview.styleLabel} · ${preview.jerseyNumber} 号`,
  badgeText: preview.heroBadge,
  paletteLine: `${preview.paletteCards[0]?.label} ${preview.paletteCards[0]?.color} / ${preview.paletteCards[1]?.color}`,
  createdText: '当前定制'
})

export const useAvatarJerseyPage = () => {
  const teamOptions = listAvatarJerseyTeamOptions()
  const styleOptions = listAvatarJerseyStyleOptions()
  const sourceAvatar = ref<AvatarJerseySource>(resolveAvatarJerseySource())
  const selectedTeamId = ref(teamOptions[0]?.teamId || 'lakers')
  const selectedStyleId = ref<AvatarJerseyStyleId>(styleOptions[0]?.styleId || 'game-home')
  const playerName = ref('PLAYER')
  const jerseyNumber = ref(teamOptions[0]?.numberPresets[0] || '23')
  const drafts = ref<AvatarJerseyDraftCard[]>(toDraftCards())

  const currentTeam = computed(
    () => teamOptions.find((item) => item.teamId === selectedTeamId.value) || teamOptions[0]
  )

  const preview = computed(() =>
    buildAvatarJerseyPreview({
      source: sourceAvatar.value,
      teamId: selectedTeamId.value,
      styleId: selectedStyleId.value,
      playerName: playerName.value,
      jerseyNumber: jerseyNumber.value
    })
  )

  const heroMetrics = computed(() => [
    { value: String(teamOptions.length), label: '球队模板', hint: '先做本地模板库' },
    { value: String(styleOptions.length), label: '成片风格', hint: '主场 / 夜场 / 复古' },
    { value: String(drafts.value.length), label: '本地草稿', hint: '保存后可直接回填' }
  ])

  const numberPresets = computed(() => currentTeam.value?.numberPresets || ['23'])

  const hydrate = (query: Partial<AvatarJerseySourceQuery> = {}) => {
    sourceAvatar.value = resolveAvatarJerseySource(query)
    drafts.value = toDraftCards()
  }

  const selectTeam = (teamId: string) => {
    selectedTeamId.value = teamId

    if (!numberPresets.value.includes(jerseyNumber.value)) {
      jerseyNumber.value = numberPresets.value[0] || '23'
    }
  }

  const selectStyle = (styleId: AvatarJerseyStyleId) => {
    selectedStyleId.value = styleId
  }

  const selectNumber = (value: string) => {
    jerseyNumber.value = clampNumber(Number(value))
  }

  const changeJerseyNumber = (delta: number) => {
    jerseyNumber.value = clampNumber(Number(jerseyNumber.value || '0') + delta)
  }

  const updatePlayerName = (value: string) => {
    playerName.value = value.slice(0, 12)
  }

  const saveCurrentDraft = () => {
    const record = buildStoredDraftRecord(
      preview.value,
      sourceAvatar.value,
      selectedTeamId.value,
      selectedStyleId.value
    )
    drafts.value = [toDraftCard(record), ...drafts.value].slice(0, 6)
    uni.showToast({ title: '本地定制已保存', icon: 'success' })
  }

  const applyDraft = (draftId: string) => {
    const draft = findDraftRecord(draftId)
    if (!draft) {
      const fallbackDraft = drafts.value.find((item) => item.draftId === draftId)
      if (fallbackDraft) {
        uni.showToast({ title: fallbackDraft.title, icon: 'none' })
      }
      return
    }

    sourceAvatar.value = resolveAvatarJerseySource({
      avatarId: draft.avatarId,
      previewImage: draft.previewImage,
      styleLabel: draft.styleLabel,
      sourceTitle: draft.sourceTitle
    })
    selectedTeamId.value = draft.teamId
    selectedStyleId.value = draft.styleId
    playerName.value = draft.playerName
    jerseyNumber.value = draft.jerseyNumber
    drafts.value = toDraftCards()
    uni.showToast({ title: '已回填本地草稿', icon: 'success' })
  }

  return {
    sourceAvatar,
    teamOptions,
    styleOptions,
    selectedTeamId,
    selectedStyleId,
    playerName,
    jerseyNumber,
    drafts,
    preview,
    heroMetrics,
    numberPresets,
    hydrate,
    selectTeam,
    selectStyle,
    selectNumber,
    changeJerseyNumber,
    updatePlayerName,
    saveCurrentDraft,
    applyDraft,
    previewFallbackDraft: computed(() => toFallbackDraftCard(preview.value))
  }
}
