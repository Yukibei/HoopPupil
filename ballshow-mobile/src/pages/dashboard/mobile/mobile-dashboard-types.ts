export type MobileDashboardRange = '7d' | '30d'

export interface MobileDashboardRangeOption {
  key: MobileDashboardRange
  label: string
}

export interface MobileDashboardMetricItem {
  label: string
  value: string
  hint: string
}

export interface MobileDashboardSignal {
  label: string
  value: string
  tone: 'blue' | 'amber' | 'emerald'
}

export interface MobileDashboardKpiCard {
  key: string
  label: string
  value: string
  delta: string
  note: string
  tone: 'blue' | 'amber' | 'rose' | 'emerald'
}

export interface MobileDashboardQuickAction {
  key: string
  title: string
  desc: string
  url: string
}

export interface MobileDashboardTrendPoint {
  label: string
  value: number
}

export interface MobileDashboardTrendBoard {
  title: string
  headline: string
  value: string
  delta: string
  hint: string
  tone: 'cyan' | 'amber'
  points: MobileDashboardTrendPoint[]
}

export interface MobileDashboardMatchCard {
  matchId: string
  matchup: string
  league: string
  venue: string
  kickoff: string
  focus: string
  statusLabel: string
  statusTone: 'live' | 'upcoming' | 'done'
}

export interface MobileDashboardHotPlayer {
  playerId: string
  name: string
  position: string
  team: string
  heat: string
  insight: string
  tags: string[]
}

export interface MobileDashboardActivity {
  id: string
  title: string
  summary: string
  time: string
  tone: 'primary' | 'neutral' | 'warn'
}

export interface MobileDashboardDistributionBar {
  label: string
  value: string
  share: number
  hint: string
}

export interface MobileDashboardPageModel {
  rangeOptions: MobileDashboardRangeOption[]
  heroMetrics: MobileDashboardMetricItem[]
  heroSignals: MobileDashboardSignal[]
  kpiCards: MobileDashboardKpiCard[]
  quickActions: MobileDashboardQuickAction[]
  reidTrendBoard: MobileDashboardTrendBoard
  tradeTrendBoard: MobileDashboardTrendBoard
  scheduleSummary: MobileDashboardMetricItem[]
  matches: MobileDashboardMatchCard[]
  hotPlayers: MobileDashboardHotPlayer[]
  recentActivities: MobileDashboardActivity[]
  regionDistribution: MobileDashboardDistributionBar[]
  teamDistribution: MobileDashboardDistributionBar[]
}
