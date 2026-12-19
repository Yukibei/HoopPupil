type SessionInvalidHandler = () => void
type SessionRefreshHandler = (token: string) => void

let sessionInvalidHandler: SessionInvalidHandler | null = null
let sessionRefreshHandler: SessionRefreshHandler | null = null

export const registerSessionInvalidHandler = (handler: SessionInvalidHandler) => {
  sessionInvalidHandler = handler
}

export const registerSessionRefreshHandler = (handler: SessionRefreshHandler) => {
  sessionRefreshHandler = handler
}

export const notifySessionInvalidated = () => {
  sessionInvalidHandler?.()
}

export const notifySessionRefreshed = (token: string) => {
  sessionRefreshHandler?.(token)
}
