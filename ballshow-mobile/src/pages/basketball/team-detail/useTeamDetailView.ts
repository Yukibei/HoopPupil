import { computed, type Ref } from 'vue'
import type {
  NormalizedBasketballPlayer,
  NormalizedBasketballTeam
} from '../../../utils/basketball'
import { teamDetailPageCopy } from './page-copy'

interface UseTeamDetailViewOptions {
  currentTeam: Ref<NormalizedBasketballTeam | null>
  roster: Ref<NormalizedBasketballPlayer[]>
  loading: Ref<boolean>
}

const fallbackValue = '--'
const summaryFieldLabels = {
  venue: '\u4e3b\u573a',
  status: '\u72b6\u6001',
  roster: '\u9635\u5bb9',
  focus: '\u7126\u70b9'
} as const

export const useTeamDetailView = ({
  currentTeam,
  roster,
  loading
}: UseTeamDetailViewOptions) => {
  const leadPlayer = computed(() => roster.value[0] || null)

  const heroTitle = computed(
    () => currentTeam.value?.teamName || teamDetailPageCopy.heroFallbackTitle
  )

  const heroDescription = computed(() => {
    if (!currentTeam.value) {
      return teamDetailPageCopy.heroFallbackDescription
    }

    const rosterLabel = roster.value.length
      ? `${roster.value.length}${teamDetailPageCopy.rosterUnit}\u9635\u5bb9`
      : teamDetailPageCopy.toolbarWaitingRoster

    return [
      currentTeam.value.homeVenue || teamDetailPageCopy.toolbarWaitingVenue,
      currentTeam.value.statusLabel || teamDetailPageCopy.statusWaiting,
      rosterLabel
    ].join(' / ')
  })

  const heroMetrics = computed(() => [
    {
      value: roster.value.length ? String(roster.value.length) : fallbackValue,
      label: teamDetailPageCopy.metricRosterLabel,
      hint: leadPlayer.value?.playerName || teamDetailPageCopy.waitingSample
    },
    {
      value: currentTeam.value?.statusLabel || fallbackValue,
      label: teamDetailPageCopy.metricStatusLabel,
      hint: currentTeam.value?.homeVenue || teamDetailPageCopy.toolbarWaitingVenue
    },
    {
      value: leadPlayer.value?.playerName || fallbackValue,
      label: teamDetailPageCopy.metricFocusLabel,
      hint: leadPlayer.value
        ? `${leadPlayer.value.positionLabel} / #${leadPlayer.value.jerseyNumber || fallbackValue}`
        : teamDetailPageCopy.waitingSample
    }
  ])

  const heroFootnote = computed(() => {
    if (currentTeam.value?.remark) {
      return currentTeam.value.remark
    }

    if (currentTeam.value?.description) {
      return currentTeam.value.description
    }

    if (roster.value.length) {
      return `${heroTitle.value}\u5df2\u540c\u6b65 ${roster.value.length} \u540d\u7403\u5458\uff0c\u53ef\u4ee5\u76f4\u63a5\u7ee7\u7eed\u8ddf\u8fdb\u4e2a\u4eba\u6863\u6848\u3002`
    }

    return teamDetailPageCopy.heroFallbackFootnote
  })

  const toolbarVenueLabel = computed(
    () => currentTeam.value?.homeVenue || teamDetailPageCopy.toolbarWaitingVenue
  )

  const toolbarRosterLabel = computed(() =>
    roster.value.length
      ? `${roster.value.length}${teamDetailPageCopy.rosterUnit}`
      : teamDetailPageCopy.toolbarWaitingRoster
  )

  const toolbarStatusLabel = computed(() =>
    loading.value
      ? teamDetailPageCopy.statusSyncing
      : currentTeam.value?.statusLabel || teamDetailPageCopy.statusWaiting
  )

  const teamInitial = computed(
    () => currentTeam.value?.teamName?.slice(0, 1) || teamDetailPageCopy.missingInitial
  )

  const summaryCards = computed(() => [
    {
      key: 'venue',
      label: summaryFieldLabels.venue,
      value: currentTeam.value?.homeVenue || fallbackValue
    },
    {
      key: 'status',
      label: summaryFieldLabels.status,
      value: currentTeam.value?.statusLabel || fallbackValue
    },
    {
      key: 'roster',
      label: summaryFieldLabels.roster,
      value: roster.value.length ? `${roster.value.length}${teamDetailPageCopy.rosterUnit}` : fallbackValue
    },
    {
      key: 'focus',
      label: summaryFieldLabels.focus,
      value: leadPlayer.value?.playerName || fallbackValue
    }
  ])

  const teamSummaryLines = computed(() =>
    [
      currentTeam.value?.homeVenue
        ? `\u4e3b\u573a\uff1a${currentTeam.value.homeVenue}`
        : '',
      currentTeam.value?.description || '',
      currentTeam.value?.remark || ''
    ].filter(Boolean)
  )

  const coverageNotes = computed(() => [
    roster.value.length
      ? `\u5df2\u540c\u6b65 ${roster.value.length} \u540d\u7403\u5458\uff0c\u5efa\u8bae\u4ece ${leadPlayer.value?.playerName || '\u9635\u5bb9'} \u5f00\u59cb\u67e5\u770b\u3002`
      : teamDetailPageCopy.noteNoRoster,
    currentTeam.value?.homeVenue
      ? `\u5f53\u524d\u7403\u961f\u4e3b\u573a\uff1a${currentTeam.value.homeVenue}`
      : teamDetailPageCopy.noteNoVenue,
    currentTeam.value?.description ||
      currentTeam.value?.remark ||
      teamDetailPageCopy.heroFallbackFootnote
  ])

  return {
    leadPlayer,
    heroTitle,
    heroDescription,
    heroMetrics,
    heroFootnote,
    toolbarVenueLabel,
    toolbarRosterLabel,
    toolbarStatusLabel,
    teamInitial,
    summaryCards,
    teamSummaryLines,
    coverageNotes
  }
}
