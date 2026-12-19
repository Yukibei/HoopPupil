import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  aggregateHeatmapData,
  buildShotReplayList,
  findWeakZones,
  buildDailyShotTrend,
} from '../src/views/ai-pose/training/progress/shotAnalysisData.js'

describe('shotAnalysisData', () => {
  const mockRecords = [
    {
      record: { recordId: 1, mode: 'spot_shooting', createTime: '2026-04-08 10:00:00' },
      shotDetails: [
        { seq: 1, result: 'make', courtX: 2.0, courtY: 7.5, zone: 'restricted', arcHeight: 0.15, shotTimestamp: 1000 },
        { seq: 2, result: 'miss', courtX: 5.0, courtY: 5.0, zone: 'mid_range', arcHeight: 0.12, shotTimestamp: 2000 },
        { seq: 3, result: 'make', courtX: 8.0, courtY: 3.0, zone: 'three_point', arcHeight: 0.18, shotTimestamp: 3000 },
      ],
    },
    {
      record: { recordId: 2, mode: 'spot_shooting', createTime: '2026-04-07 14:00:00' },
      shotDetails: [
        { seq: 1, result: 'miss', courtX: 2.0, courtY: 7.5, zone: 'restricted', arcHeight: 0.1, shotTimestamp: 4000 },
        { seq: 2, result: 'make', courtX: 5.0, courtY: 5.0, zone: 'mid_range', arcHeight: 0.16, shotTimestamp: 5000 },
      ],
    },
  ]

  describe('aggregateHeatmapData', () => {
    it('should aggregate points from multiple records', () => {
      const { points, zoneStats } = aggregateHeatmapData(mockRecords)
      assert.equal(points.length, 5)
      assert.ok(zoneStats.restricted)
      assert.equal(zoneStats.restricted.total, 2)
      assert.equal(zoneStats.restricted.made, 1)
      assert.equal(zoneStats.restricted.pct, 50)
    })

    it('should handle empty records', () => {
      const { points, zoneStats } = aggregateHeatmapData([])
      assert.equal(points.length, 0)
      assert.deepEqual(zoneStats, {})
    })

    it('should skip shots without coordinates', () => {
      const records = [{
        record: { recordId: 1 },
        shotDetails: [
          { seq: 1, result: 'make', zone: 'paint' }, // no courtX/Y
          { seq: 2, result: 'miss', courtX: 3, courtY: 7, zone: 'paint' },
        ],
      }]
      const { points } = aggregateHeatmapData(records)
      assert.equal(points.length, 1)
    })
  })

  describe('buildShotReplayList', () => {
    it('should build list sorted by timestamp descending', () => {
      const list = buildShotReplayList(mockRecords)
      assert.equal(list.length, 5)
      assert.ok(list[0].timestamp >= list[1].timestamp)
    })

    it('should include correct fields', () => {
      const list = buildShotReplayList(mockRecords)
      const first = list[0]
      assert.ok('recordId' in first)
      assert.ok('seq' in first)
      assert.ok('result' in first)
      assert.ok('zoneLabel' in first)
      assert.ok('zoneColor' in first)
    })
  })

  describe('findWeakZones', () => {
    it('should find zones with low hit rate', () => {
      const { zoneStats } = aggregateHeatmapData([
        {
          record: { recordId: 1 },
          shotDetails: [
            { seq: 1, result: 'miss', courtX: 2, courtY: 7, zone: 'restricted' },
            { seq: 2, result: 'miss', courtX: 2, courtY: 7, zone: 'restricted' },
            { seq: 3, result: 'miss', courtX: 2, courtY: 7, zone: 'restricted' },
            { seq: 4, result: 'make', courtX: 5, courtY: 5, zone: 'mid_range' },
            { seq: 5, result: 'make', courtX: 5, courtY: 5, zone: 'mid_range' },
            { seq: 6, result: 'make', courtX: 5, courtY: 5, zone: 'mid_range' },
          ],
        },
      ])
      const weak = findWeakZones(zoneStats)
      assert.ok(weak.length > 0)
      assert.equal(weak[0].zone, 'restricted') // 0% hit rate
    })

    it('should skip zones with < 3 shots', () => {
      const { zoneStats } = aggregateHeatmapData(mockRecords)
      const weak = findWeakZones(zoneStats)
      // mid_range has 2 shots, restricted has 2 shots - both < 3, so none qualify
      assert.equal(weak.length, 0)
    })
  })

  describe('buildDailyShotTrend', () => {
    it('should aggregate by date', () => {
      const trend = buildDailyShotTrend(mockRecords)
      assert.equal(trend.length, 2)
      const apr7 = trend.find(t => t.date === '2026-04-07')
      const apr8 = trend.find(t => t.date === '2026-04-08')
      assert.ok(apr7)
      assert.ok(apr8)
      assert.equal(apr8.total, 3)
      assert.equal(apr8.made, 2)
      assert.equal(apr7.total, 2)
    })

    it('should be sorted by date ascending', () => {
      const trend = buildDailyShotTrend(mockRecords)
      assert.ok(trend[0].date <= trend[trend.length - 1].date)
    })
  })
})
