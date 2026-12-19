import type { NbaTeamBrand } from './nbaTeamBrands'

export interface HomeInsightMetric { label: string; value: string }

export interface HomeInsightItem {
  id: string
  team: NbaTeamBrand | null
  metrics: HomeInsightMetric[]
  rank: number
  imageUrl: string
  imageType: 'team' | 'player'
  name: string
  detail: string
  stat: string
  subStat: string
}

export interface HomeInsightSection {
  key: string
  title: string
  icon: 'standings' | 'player'
  metricLabel: string
  status: 'loading' | 'ready' | 'error' | 'forbidden'
  emptyText: string
  updatedText: string
  items: HomeInsightItem[]
}
