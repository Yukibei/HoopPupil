export interface AppStompBridgeHost {
  setSessionPayload: (payload: string) => void
  setCommandPayload: (payload: string) => void
}

export interface AppStompBridgeSession {
  active: boolean
  url: string
  token: string
  protocols: string[]
}

export interface AppStompBridgeCommand {
  type: 'subscribe' | 'unsubscribe' | 'send'
  destination?: string
  subscriptionId?: string
  body?: string
}

export interface AppStompBridgeEvent {
  type: 'connected' | 'message' | 'close' | 'error' | 'log'
  destination?: string
  body?: string
  code?: number
  reason?: string
  wasClean?: boolean
  phase?: 'transport' | 'stomp'
  message?: string
}

type AppStompBridgeListener = (event: AppStompBridgeEvent) => void

const hosts: AppStompBridgeHost[] = []
let sequence = 0
let currentSessionPayload = ''
const pendingCommands: string[] = []
const activeSubscriptions = new Map<string, string>()
const listeners = new Set<AppStompBridgeListener>()

const getActiveHost = () => hosts[hosts.length - 1] || null

const nextSequence = () => {
  sequence += 1
  return sequence
}

const wrapPayload = <T extends Record<string, unknown>>(payload: T) =>
  JSON.stringify({
    ...payload,
    seq: nextSequence()
  })

const dispatchSessionPayload = (payload: string) => {
  currentSessionPayload = payload
  const activeHost = getActiveHost()
  console.info('[ballshow-mobile][realtime][bridge-host]', `[session] dispatch len=${payload.length} host=${activeHost ? 'yes' : 'no'}`)
  activeHost?.setSessionPayload(payload)
}

const dispatchCommandPayload = (payload: string) => {
  const activeHost = getActiveHost()
  console.info('[ballshow-mobile][realtime][bridge-host]', `[command] dispatch len=${payload.length} host=${activeHost ? 'yes' : 'no'}`)
  if (activeHost) {
    activeHost.setCommandPayload(payload)
    return
  }

  pendingCommands.push(payload)
  console.info('[ballshow-mobile][realtime][bridge-host]', `[command] queued pending=${pendingCommands.length}`)
}

const suspendBridgeHost = (targetHost: AppStompBridgeHost | null) => {
  if (!targetHost) {
    return
  }

  targetHost.setSessionPayload(wrapPayload({
    active: false,
    url: '',
    token: '',
    protocols: []
  }))
}

const replayBridgeState = (targetHost: AppStompBridgeHost) => {
  if (currentSessionPayload) {
    const payload = currentSessionPayload
    setTimeout(() => {
      if (getActiveHost() !== targetHost) {
        return
      }
      console.info('[ballshow-mobile][realtime][bridge-host]', `[session] replay len=${payload.length}`)
      targetHost.setSessionPayload(payload)
    }, 0)
  }

  if (activeSubscriptions.size > 0) {
    const commands = [...activeSubscriptions.entries()].map(([destination, subscriptionId]) =>
      wrapPayload({ type: 'subscribe', destination, subscriptionId })
    )
    setTimeout(() => {
      if (getActiveHost() !== targetHost) {
        return
      }
      commands.forEach((payload) => {
        console.info('[ballshow-mobile][realtime][bridge-host]', `[command] replay-subscribe len=${payload.length}`)
        targetHost.setCommandPayload(payload)
      })
    }, 0)
  }

  if (pendingCommands.length > 0) {
    const queued = [...pendingCommands]
    pendingCommands.length = 0
    setTimeout(() => {
      if (getActiveHost() !== targetHost) {
        pendingCommands.unshift(...queued)
        return
      }
      queued.forEach((payload) => {
        console.info('[ballshow-mobile][realtime][bridge-host]', `[command] replay len=${payload.length}`)
        targetHost.setCommandPayload(payload)
      })
    }, 0)
  }
}

export const registerAppStompBridgeHost = (nextHost: AppStompBridgeHost) => {
  const previousHost = getActiveHost()
  const existingIndex = hosts.indexOf(nextHost)
  if (existingIndex >= 0) {
    hosts.splice(existingIndex, 1)
  }
  if (previousHost && previousHost !== nextHost) {
    console.info('[ballshow-mobile][realtime][bridge-host]', '[host] suspending previous active host')
    suspendBridgeHost(previousHost)
  }
  hosts.push(nextHost)
  console.info('[ballshow-mobile][realtime][bridge-host]', `[host] registered session=${currentSessionPayload ? 'yes' : 'no'} pending=${pendingCommands.length}`)
  replayBridgeState(nextHost)
}

export const unregisterAppStompBridgeHost = (currentHost: AppStompBridgeHost) => {
  const index = hosts.indexOf(currentHost)
  if (index < 0) {
    return
  }

  const wasActive = index === hosts.length - 1
  hosts.splice(index, 1)

  if (!wasActive) {
    return
  }

  const fallbackHost = getActiveHost()
  if (!fallbackHost) {
    console.info('[ballshow-mobile][realtime][bridge-host]', '[host] unregistered')
    return
  }

  console.info('[ballshow-mobile][realtime][bridge-host]', '[host] fallback restored')
  replayBridgeState(fallbackHost)
}

export const setAppStompBridgeSession = (session: AppStompBridgeSession) => {
  dispatchSessionPayload(wrapPayload(session as unknown as Record<string, unknown>))
}

export const clearAppStompBridgeSession = () => {
  dispatchSessionPayload(wrapPayload({
    active: false,
    url: '',
    token: '',
    protocols: []
  }))
}

export const sendAppStompBridgeCommand = (command: AppStompBridgeCommand) => {
  const destination = String(command.destination || '').trim()
  const subscriptionId = String(command.subscriptionId || '').trim()

  if (command.type === 'subscribe' && destination && subscriptionId) {
    activeSubscriptions.set(destination, subscriptionId)
  }

  if (command.type === 'unsubscribe' && destination) {
    activeSubscriptions.delete(destination)
  }

  if (command.type === 'send') {
    dispatchCommandPayload(wrapPayload(command as unknown as Record<string, unknown>))
    return
  }

  const activeHost = getActiveHost()
  if (activeHost) {
    activeHost.setCommandPayload(wrapPayload(command as unknown as Record<string, unknown>))
  }
}

export const addAppStompBridgeListener = (listener: AppStompBridgeListener) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const emitAppStompBridgeEvent = (event: AppStompBridgeEvent) => {
  listeners.forEach((listener) => {
    try {
      listener(event)
    } catch (error) {
      console.error('[ballshow-mobile][realtime]', '[bridge] listener failed', error)
    }
  })
}
