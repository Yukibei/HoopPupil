import { collectPagedSample, mergeUniqueItemsByKey } from '../../src/utils/basketball/paged.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertArrayEqual = (actual: string[], expected: string[], message: string) => {
  if (actual.length !== expected.length || actual.some((item, index) => item !== expected[index])) {
    throw new Error(`${message}: expected [${expected.join(', ')}], received [${actual.join(', ')}]`)
  }
}

const run = async () => {
  const mergedPlayers = mergeUniqueItemsByKey(
    [
      { id: '23', name: 'Jordan' },
      { id: '30', name: 'Curry' }
    ],
    [
      { id: '30', name: 'Stephen Curry' },
      { id: '34', name: 'Giannis' }
    ],
    (item) => item.id
  )

  assertEqual(mergedPlayers.length, 3, 'mergeUniqueItemsByKey should dedupe by key')
  assertEqual(mergedPlayers[1]?.name, 'Stephen Curry', 'later duplicate should override previous item')

  let pageCalls = 0
  const sampled = await collectPagedSample({
    pageSize: 2,
    pageLimit: 4,
    fetchPage: async ({ pageNum }) => {
      pageCalls += 1

      if (pageNum === 1) {
        return {
          rows: [
            { id: '23', points: 34 },
            { id: '30', points: 36 }
          ],
          total: 4
        }
      }

      if (pageNum === 2) {
        return {
          rows: [
            { id: '30', points: 38 },
            { id: '34', points: 30 }
          ],
          total: 4
        }
      }

      return {
        rows: [{ id: '11', points: 26 }],
        total: 4
      }
    },
    mapRows: (rows) => rows.map((item) => ({ id: item.id, points: item.points })),
    mergeItems: (current, next) => mergeUniqueItemsByKey(current, next, (item) => item.id)
  })

  assertEqual(pageCalls, 3, 'collectPagedSample should stop once merged length reaches total')
  assertEqual(sampled.total, 4, 'collectPagedSample should preserve response total')
  assertEqual(sampled.pageNum, 3, 'collectPagedSample should expose last fetched page')
  assertArrayEqual(
    sampled.items.map((item) => item.id),
    ['23', '30', '34', '11'],
    'collectPagedSample should merge rows across pages'
  )
  assertEqual(sampled.items[1]?.points, 38, 'collectPagedSample should keep latest merged duplicate')

  let emptyPageCalls = 0
  const emptySample = await collectPagedSample({
    pageSize: 3,
    pageLimit: 3,
    fetchPage: async () => {
      emptyPageCalls += 1
      return {
        rows: [],
        total: 0
      }
    }
  })

  assertEqual(emptyPageCalls, 1, 'collectPagedSample should stop immediately on empty first page')
  assertEqual(emptySample.items.length, 0, 'empty sample should keep no items')
  assertEqual(emptySample.pageNum, 1, 'empty sample should report first page attempt')

  console.log('Basketball loader tests passed.')
}

void run()
