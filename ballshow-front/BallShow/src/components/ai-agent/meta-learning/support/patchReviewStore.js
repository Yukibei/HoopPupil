const PATCH_STATUSES = new Set(['pending', 'approved', 'rejected', 'applied'])

function normalizeString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

function safeClone(value) {
  return JSON.parse(JSON.stringify(value))
}

function createStorageBridge(storageKey, storage) {
  if (!storageKey || !storage || typeof storage.getItem !== 'function') {
    return null
  }
  return {
    read() {
      try {
        const raw = storage.getItem(storageKey)
        if (!raw) {
          return []
        }
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) ? parsed : []
      } catch {
        return []
      }
    },
    write(patches) {
      try {
        storage.setItem(storageKey, JSON.stringify(patches))
      } catch {
        // noop
      }
    }
  }
}

export function createPatchReviewStore(initialPatches = [], options = {}) {
  const bridge = createStorageBridge(
    normalizeString(options?.storageKey),
    options?.storage || globalThis?.localStorage
  )
  let patches = bridge?.read()?.length ? bridge.read() : safeClone(initialPatches)

  function persist() {
    bridge?.write(patches)
  }

  function replaceAll(nextPatches) {
    patches = safeClone(Array.isArray(nextPatches) ? nextPatches : [])
    persist()
    return getAll()
  }

  function getAll() {
    return safeClone(patches)
  }

  function getById(patchId) {
    return getAll().find((patch) => patch.patchId === patchId) || null
  }

  function upsertMany(nextPatches) {
    const patchMap = new Map(patches.map((patch) => [patch.patchId, patch]))
    for (const patch of Array.isArray(nextPatches) ? nextPatches : []) {
      if (!patch?.patchId) {
        continue
      }
      patchMap.set(patch.patchId, safeClone(patch))
    }
    patches = [...patchMap.values()]
    persist()
    return getAll()
  }

  function updateStatus(patchId, status, reviewMeta = {}) {
    if (!PATCH_STATUSES.has(status)) {
      throw new Error(`[meta-learning] patch 状态非法: ${status}`)
    }

    patches = patches.map((patch) => {
      if (patch.patchId !== patchId) {
        return patch
      }
      return {
        ...patch,
        status,
        reviewMeta: {
          reviewer: normalizeString(reviewMeta.reviewer),
          notes: normalizeString(reviewMeta.notes),
          reviewedAt: new Date().toISOString()
        }
      }
    })
    persist()
    return getById(patchId)
  }

  function getStatusSummary() {
    const summary = {
      total: patches.length,
      pending: 0,
      approved: 0,
      rejected: 0,
      applied: 0
    }
    for (const patch of patches) {
      if (PATCH_STATUSES.has(patch.status)) {
        summary[patch.status] += 1
      }
    }
    return summary
  }

  return {
    getAll,
    getById,
    replaceAll,
    upsertMany,
    updateStatus,
    getStatusSummary
  }
}
