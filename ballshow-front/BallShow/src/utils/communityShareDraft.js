import cache from '@/plugins/cache'

const STORAGE_PREFIX = 'community-share-draft:'

function buildStorageKey(draftId) {
  return `${STORAGE_PREFIX}${draftId}`
}

function createDraftId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function saveCommunityShareDraft(draft) {
  if (!draft || typeof draft !== 'object') return ''
  const draftId = createDraftId()
  try {
    const payload = {
      ...draft,
      savedAt: Date.now()
    }
    cache.session.setJSON(buildStorageKey(draftId), payload)
    cache.local.setJSON(buildStorageKey(draftId), payload)
    return draftId
  } catch (_) {
    return ''
  }
}

export function readCommunityShareDraft(draftId) {
  if (!draftId) return null
  try {
    return cache.session.getJSON(buildStorageKey(draftId)) || cache.local.getJSON(buildStorageKey(draftId))
  } catch (_) {
    return null
  }
}

export function removeCommunityShareDraft(draftId) {
  if (!draftId) return
  try {
    cache.session.remove(buildStorageKey(draftId))
    cache.local.remove(buildStorageKey(draftId))
  } catch (_) {
    // ignore storage cleanup failures
  }
}
