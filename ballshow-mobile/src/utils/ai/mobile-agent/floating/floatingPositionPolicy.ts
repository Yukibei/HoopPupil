import { COMMUNITY_PAGE_ROUTES } from '../../../pageRoutes.js'
import type { MobileAgentStatus } from '../actionTypes.js'
import { normalizeRoutePath } from '../routePolicy.js'

export type LobsterFloatingSide = 'left' | 'right'

export interface LobsterFloatingPlacement {
  side: LobsterFloatingSide
  bottomRpx: number
  edgeRpx: number
}

const DEFAULT_PLACEMENT: LobsterFloatingPlacement = {
  side: 'right',
  bottomRpx: 176,
  edgeRpx: 28
}

const COMMUNITY_CENTER_PLACEMENT: LobsterFloatingPlacement = {
  side: 'right',
  bottomRpx: 336,
  edgeRpx: 24
}

export const resolveLobsterFloatingPlacement = (
  route?: string,
  _status?: MobileAgentStatus
): LobsterFloatingPlacement => {
  const normalizedRoute = normalizeRoutePath(route)
  if (normalizedRoute === COMMUNITY_PAGE_ROUTES.center) {
    return COMMUNITY_CENTER_PLACEMENT
  }

  return DEFAULT_PLACEMENT
}
