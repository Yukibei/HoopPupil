function normalizeString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

function cloneLock(lock) {
  return lock ? { ...lock, metadata: { ...(lock.metadata || {}) } } : null
}

function buildLockToken(pageId, ownerId) {
  return `${ownerId}:${pageId}:${Date.now()}`
}

export function createPageLockManager() {
  const locks = new Map()

  function acquire({ pageId, ownerId, metadata = {} } = {}) {
    const normalizedPageId = normalizeString(pageId)
    const normalizedOwnerId = normalizeString(ownerId)
    if (!normalizedPageId || !normalizedOwnerId) {
      return {
        ok: false,
        message: '缺少 pageId 或 ownerId，无法申请页面锁'
      }
    }

    const existing = locks.get(normalizedPageId)
    if (existing && existing.ownerId !== normalizedOwnerId) {
      return {
        ok: false,
        message: `页面 ${normalizedPageId} 已被 ${existing.ownerId} 占用`,
        conflict: cloneLock(existing)
      }
    }

    if (existing) {
      return {
        ok: true,
        lock: cloneLock(existing),
        reused: true
      }
    }

    const lock = {
      pageId: normalizedPageId,
      ownerId: normalizedOwnerId,
      token: buildLockToken(normalizedPageId, normalizedOwnerId),
      acquiredAt: Date.now(),
      metadata: { ...metadata }
    }
    locks.set(normalizedPageId, lock)
    return {
      ok: true,
      lock: cloneLock(lock),
      reused: false
    }
  }

  function release(pageId, ownerId = '') {
    const normalizedPageId = normalizeString(pageId)
    if (!normalizedPageId) return false
    const existing = locks.get(normalizedPageId)
    if (!existing) return false
    if (ownerId && existing.ownerId !== ownerId) {
      return false
    }
    locks.delete(normalizedPageId)
    return true
  }

  function releaseByOwner(ownerId) {
    const normalizedOwnerId = normalizeString(ownerId)
    const released = []
    for (const [pageId, lock] of locks.entries()) {
      if (lock.ownerId !== normalizedOwnerId) continue
      locks.delete(pageId)
      released.push(cloneLock(lock))
    }
    return released
  }

  function isLocked(pageId, ownerId = '') {
    const normalizedPageId = normalizeString(pageId)
    const existing = locks.get(normalizedPageId)
    if (!existing) return false
    if (!ownerId) return true
    return existing.ownerId !== ownerId
  }

  function getLock(pageId) {
    return cloneLock(locks.get(normalizeString(pageId)) || null)
  }

  function snapshot() {
    return [...locks.values()].map(cloneLock)
  }

  return {
    acquire,
    release,
    releaseByOwner,
    isLocked,
    getLock,
    snapshot
  }
}
