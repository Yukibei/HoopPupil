export function createPageActionConfirmationController({ router, updateMessageById }) {
  const pendingConfirmations = new Map()

  function request(action, actionMessage, signal) {
    const actionMessageId = actionMessage?.id
    if (!actionMessageId || signal?.aborted) return Promise.resolve(false)

    return new Promise((resolve) => {
      const routeAtRequest = router?.currentRoute?.value?.fullPath || ''
      const finish = (approved) => {
        const pending = pendingConfirmations.get(actionMessageId)
        if (!pending) return
        clearTimeout(pending.timeoutId)
        signal?.removeEventListener('abort', pending.abortHandler)
        pendingConfirmations.delete(actionMessageId)
        const routeStillMatches = !routeAtRequest
          || router?.currentRoute?.value?.fullPath === routeAtRequest
        const confirmed = Boolean(approved && routeStillMatches && !signal?.aborted)
        updateMessageById(actionMessageId, {
          actionConfirmation: {
            status: confirmed ? 'confirmed' : approved ? 'cancelled' : 'rejected',
            message: routeStillMatches ? '' : '页面已切换，本次操作已取消'
          }
        })
        resolve(confirmed)
      }
      const abortHandler = () => finish(false)
      const timeoutId = setTimeout(() => finish(false), 120000)
      pendingConfirmations.set(actionMessageId, { finish, timeoutId, abortHandler })
      signal?.addEventListener('abort', abortHandler, { once: true })
      updateMessageById(actionMessageId, {
        actionConfirmation: {
          status: 'pending',
          title: '这项操作会产生实际影响',
          description: action.summary || '请核对页面后确认继续',
          route: routeAtRequest
        }
      })
    })
  }

  function decide({ actionMessageId, approved }) {
    pendingConfirmations.get(actionMessageId)?.finish(Boolean(approved))
  }

  return { request, decide }
}
