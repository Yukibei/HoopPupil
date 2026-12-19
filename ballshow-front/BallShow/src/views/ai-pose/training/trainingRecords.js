/**
 * 训练记录持久化 + 排行榜
 *
 * 双写模式: API 优先 → localStorage 做缓存与离线兜底
 *
 * 存储结构 (localStorage):
 * {
 *   [mode]: {
 *     best: { score, maxCombo, accuracy, targetsHit, durationSec, timestamp, titleKey },
 *     history: [ { ...同best字段 }, ... ]  // 最近 20 条
 *   }
 * }
 *
 * 离线暂存队列 (localStorage):
 * [ { mode, entry, timestamp }, ... ]
 */

import {
  saveTrainingRecord as apiSave,
  getBestRecords as apiGetBest,
  checkAchievements as apiCheckAchievements
} from '@/api/training'
import { TRAINING_MODE_ORDER } from './trainingModeConfig.js'

const STORAGE_KEY = 'ballshow.training-records'
const PENDING_KEY = 'ballshow.training-pending-uploads'
const MAX_HISTORY = 20

// ─── localStorage 存取 ────────────────────────────────────

function loadCache() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveCache(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch { /* 存储已满等异常，静默处理 */ }
}

// ─── 离线暂存队列 ──────────────────────────────────────────

function loadPending() {
  try {
    const raw = localStorage.getItem(PENDING_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function savePending(queue) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(queue))
  } catch { /* noop */ }
}

/**
 * 将一条记录加入离线暂存队列
 * @param {string} mode - 训练模式
 * @param {Object} payload - 发给后端的 payload
 */
function enqueuePending(mode, payload) {
  const queue = loadPending()
  queue.push({ mode, payload, timestamp: Date.now() })
  savePending(queue)
}

/**
 * 尝试批量上报离线暂存记录
 * 成功一条删一条，失败则保留，下次再试
 */
export async function flushPendingUploads() {
  const queue = loadPending()
  if (!queue.length) return

  const remaining = []
  for (const item of queue) {
    try {
      await apiSave(item.payload)
    } catch {
      // 仍然失败，保留在队列里
      remaining.push(item)
    }
  }
  savePending(remaining)
}

// ─── 构建 API payload ──────────────────────────────────────

/**
 * 将前端训练结果转为后端 API 所需格式
 * @param {string} mode - 训练模式
 * @param {Object} result - 训练结果
 * @param {string} [titleKey] - 称号 key
 * @returns {Object} API payload
 */
function buildApiPayload(mode, result, titleKey) {
  const payload = {
    mode,
    score: result.score || 0,
    maxCombo: result.max_combo || result.maxCombo || 0,
    targetsHit: result.targets_hit || result.targetsHit || 0,
    targetsTotal: result.targets_total || result.targetsTotal || 0,
    accuracy: Math.round((result.accuracy || 0) * 10) / 10,
    durationSec: result.duration_sec || result.durationSec || 0,
    titleKey: titleKey || null,
    shotsMade: result.made_count || result.shotsMade || 0,
    shotsTotal: result.shot_count || result.shotsTotal || 0,
    shotPct: Number(result.shot_pct || result.shotPct || 0),
  }

  // 附带每球明细（如果有 court_shots）
  const shots = result.court_shots || result.courtShots
  if (Array.isArray(shots) && shots.length > 0) {
    payload.shotDetails = shots.map((s, i) => ({
      seq: i + 1,
      result: s.make ? 'make' : 'miss',
      courtX: s.courtX ?? null,
      courtY: s.courtY ?? null,
      zone: s.zone || null,
      arcHeight: s.arcHeight ?? null,
      releasePointX: s.releasePointX ?? null,
      releasePointY: s.releasePointY ?? null,
      shotTimestamp: s.timestamp || null,
      source: s.source || null,
    }))
  }

  return payload
}

// ─── 核心 API ─────────────────────────────────────────────

/**
 * 保存一次训练记录
 *
 * 在线: 先调 API → 再写 localStorage 缓存
 * 离线: 仅写 localStorage + 暂存到待上报队列
 *
 * @param {string} mode - 训练模式 key
 * @param {Object} result - 训练结果 { score, max_combo, targets_hit, accuracy, duration_sec }
 * @param {string} [titleKey] - 当前称号 key（可选）
 * @returns {Promise<{ isNewRecord: boolean, previousBest: number, currentBest: number, recordId: number|null }>}
 */
export async function saveTrainingRecord(mode, result, titleKey) {
  const data = loadCache()
  if (!data[mode]) {
    data[mode] = { best: null, history: [] }
  }

  const entry = {
    score: result.score || 0,
    maxCombo: result.max_combo || result.maxCombo || 0,
    accuracy: Math.round((result.accuracy || 0) * 10) / 10,
    targetsHit: result.targets_hit || result.targetsHit || 0,
    durationSec: result.duration_sec || result.durationSec || 0,
    timestamp: Date.now()
  }

  // 追加历史
  data[mode].history.unshift(entry)
  if (data[mode].history.length > MAX_HISTORY) {
    data[mode].history.length = MAX_HISTORY
  }

  // 判断是否破纪录
  const previousBest = data[mode].best?.score || 0
  const isNewRecord = entry.score > previousBest

  if (isNewRecord) {
    data[mode].best = { ...entry }
  }

  // 写 localStorage 缓存（无论在线离线都写）
  saveCache(data)

  // 尝试调 API 保存到服务端
  let recordId = null
  let newlyUnlockedAchievements = []
  const payload = buildApiPayload(mode, result, titleKey)

  try {
    const res = await apiSave(payload)
    // 若依框架返回 { code: 200, data: recordId }
    if (res.code === 200) {
      recordId = res.data ?? null
    }
    // 保存成功后检查并解锁成就
    if (recordId != null) {
      try {
        const achRes = await apiCheckAchievements(recordId)
        if (achRes.code === 200 && Array.isArray(achRes.data)) {
          newlyUnlockedAchievements = achRes.data
        }
      } catch {
        // 成就检查失败不阻塞主流程
        console.warn('[trainingRecords] 成就检查失败，不影响记录保存')
      }
    }
    // API 成功，顺便尝试清空离线队列
    flushPendingUploads().catch(() => { /* 静默 */ })
  } catch {
    // 网络失败，暂存到离线队列，下次联网时上报
    console.warn('[trainingRecords] API 保存失败，已暂存到离线队列')
    enqueuePending(mode, payload)
  }

  return { isNewRecord, previousBest, currentBest: Math.max(previousBest, entry.score), recordId, newlyUnlockedAchievements }
}

/**
 * 获取某模式的最佳记录（localStorage 缓存优先，快速响应）
 * @param {string} mode - 训练模式 key
 * @returns {Object|null}
 */
export function getBestRecord(mode) {
  const data = loadCache()
  return data[mode]?.best || null
}

/**
 * 获取某模式的历史记录
 * @param {string} mode - 训练模式 key
 * @returns {Array}
 */
export function getHistory(mode) {
  const data = loadCache()
  return data[mode]?.history || []
}

/**
 * 获取所有模式的最佳记录摘要
 * @returns {Array<{ mode: string, best: Object|null, totalSessions: number }>}
 */
export function getAllBestRecords() {
  const data = loadCache()
  return TRAINING_MODE_ORDER.map(mode => ({
    mode,
    best: data[mode]?.best || null,
    totalSessions: data[mode]?.history?.length || 0
  }))
}

/**
 * 获取某模式的排行榜（历史最高分 Top N）
 * @param {string} mode - 训练模式 key
 * @param {number} [topN=10] - 排名数量
 * @returns {Array}
 */
export function getLeaderboard(mode, topN = 10) {
  const data = loadCache()
  const history = data[mode]?.history || []
  return [...history]
    .sort((a, b) => b.score - a.score)
    .slice(0, topN)
}

// ─── 服务端同步 ───────────────────────────────────────────

/**
 * 从服务端拉取各模式最佳记录，更新 localStorage 缓存
 * 用于页面初始化时静默同步，确保缓存与服务端一致
 */
export async function syncFromServer() {
  try {
    const res = await apiGetBest()
    if (res.code !== 200 || !Array.isArray(res.data)) return

    const data = loadCache()
    for (const item of res.data) {
      if (!item.mode) continue
      if (!data[item.mode]) {
        data[item.mode] = { best: null, history: [] }
      }
      // 服务端的最佳记录覆盖本地缓存（服务端为权威数据源）
      if (item.bestScore != null) {
        const serverBest = {
          score: item.bestScore,
          accuracy: item.bestAccuracy ?? 0,
          timestamp: Date.now()
        }
        const localBest = data[item.mode].best
        // 仅在服务端分数更高时覆盖（避免刚保存还没同步的本地记录被覆盖）
        if (!localBest || serverBest.score >= localBest.score) {
          data[item.mode].best = { ...localBest, ...serverBest }
        }
      }
    }
    saveCache(data)
  } catch {
    // 同步失败不影响使用，静默处理
    console.warn('[trainingRecords] 服务端同步失败，使用本地缓存')
  }
}

// ─── 清除 ──────────────────────────────────────────────────

/**
 * 清除某模式的记录（仅清 localStorage 缓存）
 * @param {string} mode - 训练模式 key
 */
export function clearRecords(mode) {
  const data = loadCache()
  delete data[mode]
  saveCache(data)
}

/**
 * 清除全部记录（仅清 localStorage 缓存）
 */
export function clearAllRecords() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch { /* noop */ }
}
