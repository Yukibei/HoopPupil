export interface BasketballPagedResponse<T> {
  rows?: T[]
  total?: number | string
}

export interface BasketballPagedSampleResult<T> {
  items: T[]
  total: number
  pageNum: number
}

interface CollectPagedSampleOptions<TSource, TItem = TSource> {
  pageSize: number
  pageLimit: number
  fetchPage: (params: { pageNum: number; pageSize: number }) => Promise<BasketballPagedResponse<TSource>>
  mapRows?: (rows: TSource[]) => TItem[]
  mergeItems?: (current: TItem[], next: TItem[]) => TItem[]
}

const toTotal = (value: number | string | undefined, fallback: number) => {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue : fallback
}

export const mergeUniqueItemsByKey = <T>(
  currentItems: T[],
  nextItems: T[],
  getKey: (item: T) => string
) => {
  const itemMap = new Map<string, T>()

  currentItems.forEach((item) => {
    const key = getKey(item)

    if (key) {
      itemMap.set(key, item)
    }
  })

  nextItems.forEach((item) => {
    const key = getKey(item)

    if (key) {
      itemMap.set(key, item)
    }
  })

  return Array.from(itemMap.values())
}

export const collectPagedSample = async <TSource, TItem = TSource>({
  pageSize,
  pageLimit,
  fetchPage,
  mapRows,
  mergeItems
}: CollectPagedSampleOptions<TSource, TItem>): Promise<BasketballPagedSampleResult<TItem>> => {
  const normalizeRows = mapRows || ((rows: TSource[]) => rows as unknown as TItem[])
  const merge = mergeItems || ((current: TItem[], next: TItem[]) => current.concat(next))

  let pageNum = 1
  let total = 0
  let items: TItem[] = []

  while (pageNum <= pageLimit) {
    const response = await fetchPage({
      pageNum,
      pageSize
    })

    const rows = response.rows || []
    const mappedRows = normalizeRows(rows)
    total = toTotal(response.total, rows.length)
    items = merge(items, mappedRows)

    if (!rows.length || items.length >= total) {
      break
    }

    pageNum += 1
  }

  return {
    items,
    total,
    pageNum
  }
}
