/**
 * 投篮分析数据加载与聚合
 *
 * 从后端拉取历史训练记录的每球明细，聚合成：
 *  - 历史热力图数据（跨会话）
 *  - 区域命中率统计
 *  - 每球回放列表
 *  - 进步趋势（按日/周看命中率变化）
 */

// API 使用延迟导入，避免纯聚合函数在 Node.js 测试中无法加载
let _apiModule = null
async function getApi() {
  if (!_apiModule) {
    _apiModule = await import('@/api/training')
  }
  return _apiModule
}

// ── 区域配置 ────────────────────────────────────────────────

const ZONE_LABELS = {
  restricted: '禁区',
  paint: '油漆区',
  mid_range: '中距离',
  three_point: '三分线外',
  corner_three: '底角三分',
}

const ZONE_COLORS = {
  restricted: '#ef4444',
  paint: '#f97316',
  mid_range: '#eab308',
  three_point: '#22c55e',
  corner_three: '#3b82f6',
}

// ── 加载投篮记录 + 明细 ────────────────────────────────────

/**
 * 拉取指定模式最近 N 条训练记录，并对投篮模式逐条加载 shotDetails
 *
 * @param {string} mode - 训练模式
 * @param {number} [limit=20] - 最多拉取条数
 * @returns {Promise<Array<{ record, shotDetails }>>}
 */
export async function loadShotRecordsWithDetails(mode, limit = 20) {
  const { getTrainingRecords, getShotDetails } = await getApi()
  const res = await getTrainingRecords({ mode, pageSize: limit, pageNum: 1 })
  const records = res?.rows || res?.data?.rows || []

  const results = []
  for (const record of records) {
    let details = []
    if (record.recordId) {
      try {
        const detailRes = await getShotDetails(record.recordId)
        details = detailRes?.data || detailRes?.rows || []
      } catch {
        // 明细加载失败不阻塞
      }
    }
    results.push({ record, shotDetails: details })
  }

  return results
}

// ── 聚合：历史热力图 ────────────────────────────────────────

/**
 * 把多次训练的 shotDetails 聚合成热力图数据点
 *
 * @param {Array<{ record, shotDetails }>} records
 * @returns {{ points: Array<{ courtX, courtY, make, zone, weight }>, zoneStats: Object }}
 */
export function aggregateHeatmapData(records) {
  const points = []
  const zoneStats = {}

  for (const { shotDetails } of records) {
    for (const shot of shotDetails) {
      if (shot.courtX == null || shot.courtY == null) continue

      points.push({
        courtX: Number(shot.courtX),
        courtY: Number(shot.courtY),
        make: shot.result === 'make',
        zone: shot.zone || 'mid_range',
        weight: 1,
      })

      const zone = shot.zone || 'mid_range'
      if (!zoneStats[zone]) {
        zoneStats[zone] = { total: 0, made: 0, label: ZONE_LABELS[zone] || zone, color: ZONE_COLORS[zone] || '#94a3b8' }
      }
      zoneStats[zone].total++
      if (shot.result === 'make') {
        zoneStats[zone].made++
      }
    }
  }

  // 计算命中率
  for (const z of Object.values(zoneStats)) {
    z.pct = z.total > 0 ? Math.round((z.made / z.total) * 100) : 0
  }

  return { points, zoneStats }
}

// ── 聚合：每球回放列表 ──────────────────────────────────────

/**
 * 构建每球回放列表（按时间倒序，最新在前）
 *
 * @param {Array<{ record, shotDetails }>} records
 * @returns {Array<{ recordId, seq, result, zone, zoneLabel, courtX, courtY, arcHeight, timestamp, mode, sessionDate }>}
 */
export function buildShotReplayList(records) {
  const list = []

  for (const { record, shotDetails } of records) {
    const sessionDate = record.createTime || ''
    const mode = record.mode || ''

    for (const shot of shotDetails) {
      list.push({
        recordId: record.recordId,
        seq: shot.seq || 0,
        result: shot.result || 'miss',
        zone: shot.zone || '',
        zoneLabel: ZONE_LABELS[shot.zone] || shot.zone || '--',
        zoneColor: ZONE_COLORS[shot.zone] || '#94a3b8',
        courtX: Number(shot.courtX || 0),
        courtY: Number(shot.courtY || 0),
        arcHeight: Number(shot.arcHeight || 0),
        timestamp: Number(shot.shotTimestamp || 0),
        mode,
        sessionDate,
      })
    }
  }

  // 按时间倒序
  list.sort((a, b) => b.timestamp - a.timestamp)
  return list
}

// ── 聚合：薄弱区域推荐 ──────────────────────────────────────

/**
 * 找出命中率最低的区域（至少投过 3 球）
 *
 * @param {Object} zoneStats - aggregateHeatmapData 返回的 zoneStats
 * @returns {Array<{ zone, label, pct, total, suggestion }>}
 */
export function findWeakZones(zoneStats) {
  return Object.entries(zoneStats)
    .filter(([, s]) => s.total >= 3)
    .map(([zone, s]) => ({
      zone,
      label: s.label,
      pct: s.pct,
      total: s.total,
      color: s.color,
      suggestion: s.pct < 30
        ? `${s.label}命中率仅 ${s.pct}%，建议加强练习`
        : s.pct < 50
          ? `${s.label}命中率 ${s.pct}%，有提升空间`
          : `${s.label}命中率 ${s.pct}%，保持稳定`,
    }))
    .sort((a, b) => a.pct - b.pct)
}

// ── 聚合：进步趋势 ──────────────────────────────────────────

/**
 * 按日聚合投篮命中率趋势
 *
 * @param {Array<{ record, shotDetails }>} records
 * @returns {Array<{ date, total, made, pct }>}
 */
export function buildDailyShotTrend(records) {
  const dayMap = {}

  for (const { record, shotDetails } of records) {
    const date = (record.createTime || '').slice(0, 10)
    if (!date) continue
    if (!dayMap[date]) {
      dayMap[date] = { date, total: 0, made: 0 }
    }
    for (const shot of shotDetails) {
      dayMap[date].total++
      if (shot.result === 'make') {
        dayMap[date].made++
      }
    }
  }

  return Object.values(dayMap)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({
      ...d,
      pct: d.total > 0 ? Math.round((d.made / d.total) * 100) : 0,
    }))
}

export { ZONE_LABELS, ZONE_COLORS }
