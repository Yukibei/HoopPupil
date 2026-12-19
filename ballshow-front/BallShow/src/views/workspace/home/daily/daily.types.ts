export type LoadState = 'loading' | 'ready' | 'error' | 'forbidden'
export interface Resource<T> { state: LoadState; data: T | null }
export interface TrainingSummary { totalSessions: number; totalDurationMin: number; currentStreak: number; longestStreak: number }
export interface TrainingDay { date: string; sessions: number; totalDurationSec: number; avgAccuracy: number; bestScore: number }
export interface ReidDay { date: string; count: number; successCount: number }
export interface ServiceHealth { reidMockMode: boolean; reidAvailable: boolean; actionAvailable: boolean }
export type Period = 'D' | 'W' | 'M'
