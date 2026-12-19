import { ref } from 'vue'

export type BridgeCommand =
  | { id: number; type: 'create'; url: string; protocols?: string[]; seq: number }
  | { id: number; type: 'send'; data: string; seq: number }
  | { id: number; type: 'close'; code?: number; reason?: string; seq: number }

type BridgeCommandInput =
  | { id: number; type: 'create'; url: string; protocols?: string[] }
  | { id: number; type: 'send'; data: string }
  | { id: number; type: 'close'; code?: number; reason?: string }

export type BridgeEvent =
  | { id: number; type: 'open' }
  | { id: number; type: 'message'; data: string }
  | { id: number; type: 'close'; code?: number; reason?: string; wasClean?: boolean }
  | { id: number; type: 'error'; message?: string }

const BRIDGE_NOOP_COMMAND_JSON = JSON.stringify({ type: 'noop', seq: 0 })

export const bridgeCommandPayload = ref(BRIDGE_NOOP_COMMAND_JSON)

let instanceCounter = 0
let commandSeq = 0
let bridgeViewReady = false
let deliveryTimer: ReturnType<typeof setTimeout> | null = null
let inflightPayload: string | null = null
const bridgeViewIds = new Set<number>()
const commandPayloadQueue: string[] = []
const instances = new Map<number, BridgedWebSocket>()

const buildDebugTrace = (label: string) => {
  try {
    const stack = new Error(label).stack || ''
    return stack
      .split('\n')
      .slice(1, 5)
      .map((line) => line.trim())
      .join(' <- ')
  } catch {
    return 'stack-unavailable'
  }
}

const buildCommandJson = (cmd: BridgeCommandInput) => {
  commandSeq += 1
  return JSON.stringify({ ...cmd, seq: commandSeq } as BridgeCommand)
}

const scheduleCommandDelivery = () => {
  if (!bridgeViewReady || deliveryTimer || commandPayloadQueue.length === 0) {
    return
  }

  const payload = commandPayloadQueue.shift()
  if (!payload) {
    return
  }

  inflightPayload = payload
  bridgeCommandPayload.value = BRIDGE_NOOP_COMMAND_JSON
  deliveryTimer = setTimeout(() => {
    deliveryTimer = null

    const nextPayload = inflightPayload
    inflightPayload = null
    if (!nextPayload) {
      return
    }

    if (!bridgeViewReady) {
      commandPayloadQueue.unshift(nextPayload)
      return
    }

    bridgeCommandPayload.value = nextPayload
    console.info(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] delivered command remaining=${commandPayloadQueue.length}`
    )

    if (commandPayloadQueue.length > 0) {
      deliveryTimer = setTimeout(() => {
        deliveryTimer = null
        scheduleCommandDelivery()
      }, 0)
    }
  }, 0)
}

const enqueueCommandPayload = (payload: string, cmdType: BridgeCommandInput['type']) => {
  commandPayloadQueue.push(payload)
  if (!bridgeViewReady) {
    console.warn(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] bridge view unavailable, queued command type=${cmdType} pending=${commandPayloadQueue.length}`
    )
    return
  }

  scheduleCommandDelivery()
}

const dispatchCommand = (cmd: BridgeCommandInput) => {
  enqueueCommandPayload(buildCommandJson(cmd), cmd.type)
}

export const markRealtimeBridgeViewReady = (viewId: number) => {
  bridgeViewIds.add(viewId)
  bridgeViewReady = true
  console.info(
    '[ballshow-mobile][realtime]',
    `[BridgedWebSocket] bridge view ready id=${viewId} active=${bridgeViewIds.size} queued=${commandPayloadQueue.length}`
  )
  scheduleCommandDelivery()
}

export const markRealtimeBridgeViewUnmounted = (viewId: number) => {
  bridgeViewIds.delete(viewId)
  bridgeViewReady = bridgeViewIds.size > 0

  console.info(
    '[ballshow-mobile][realtime]',
    `[BridgedWebSocket] bridge view unmounted id=${viewId} active=${bridgeViewIds.size} queued=${commandPayloadQueue.length}`
  )

  if (bridgeViewReady) {
    scheduleCommandDelivery()
    return
  }

  if (deliveryTimer) {
    clearTimeout(deliveryTimer)
    deliveryTimer = null
  }

  inflightPayload = null
  commandPayloadQueue.length = 0

  bridgeCommandPayload.value = BRIDGE_NOOP_COMMAND_JSON

  Array.from(instances.values()).forEach((proxy) => {
    proxy._handleBridgeUnmount()
  })
}

export const handleBridgeEvent = (event: BridgeEvent) => {
  const proxy = instances.get(event.id)
  console.info(
    '[ballshow-mobile][realtime]',
    `[BridgedWebSocket] handleBridgeEvent id=${event.id} type=${event.type} hit=${proxy ? '1' : '0'}`
  )
  if (!proxy) {
    return
  }
  switch (event.type) {
    case 'open':
      proxy._emitOpen()
      break
    case 'message':
      proxy._emitMessage(event.data)
      break
    case 'close':
      proxy._emitClose(event.code, event.reason, event.wasClean)
      break
    case 'error':
      proxy._emitError(event.message)
      break
  }
}

type SocketEventHandler<T> = ((event: T) => void) | null

export class BridgedWebSocket {
  public readyState = 0
  public binaryType = 'arraybuffer'
  public readonly url: string
  public protocol = ''
  public extensions = ''
  public bufferedAmount = 0

  private onopenHandler: SocketEventHandler<Event> = null
  private oncloseHandler: SocketEventHandler<CloseEvent> = null
  private onerrorHandler: SocketEventHandler<Event> = null
  private onmessageHandler: SocketEventHandler<MessageEvent<string>> = null

  private readonly id: number
  private createDispatched = false

  constructor(url: string, protocols?: string[]) {
    instanceCounter += 1
    this.id = instanceCounter
    this.url = url
    instances.set(this.id, this)

    console.info(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] create id=${this.id} url=${url} protocols=${(protocols || []).join(',') || '(none)'}`
    )

    this.createDispatched = true
    dispatchCommand({ id: this.id, type: 'create', url, protocols })
  }

  get onopen() {
    return this.onopenHandler
  }

  set onopen(handler: SocketEventHandler<Event>) {
    this.onopenHandler = handler
    console.info(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] onopen assigned id=${this.id} hasHandler=${handler ? '1' : '0'}`
    )
  }

  get onclose() {
    return this.oncloseHandler
  }

  set onclose(handler: SocketEventHandler<CloseEvent>) {
    this.oncloseHandler = handler
    console.info(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] onclose assigned id=${this.id} hasHandler=${handler ? '1' : '0'}`
    )
  }

  get onerror() {
    return this.onerrorHandler
  }

  set onerror(handler: SocketEventHandler<Event>) {
    this.onerrorHandler = handler
    console.info(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] onerror assigned id=${this.id} hasHandler=${handler ? '1' : '0'}`
    )
  }

  get onmessage() {
    return this.onmessageHandler
  }

  set onmessage(handler: SocketEventHandler<MessageEvent<string>>) {
    this.onmessageHandler = handler
    console.info(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] onmessage assigned id=${this.id} hasHandler=${handler ? '1' : '0'}`
    )
  }

  send(data: string) {
    if (this.readyState !== 1 || !this.createDispatched) {
      console.warn(
        '[ballshow-mobile][realtime]',
        `[BridgedWebSocket] send skipped id=${this.id} readyState=${this.readyState} createDispatched=${this.createDispatched ? '1' : '0'}`
      )
      return
    }
    console.info(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] send id=${this.id} len=${String(data || '').length}`
    )
    dispatchCommand({ id: this.id, type: 'send', data })
  }

  close(code?: number, reason?: string) {
    if (this.readyState === 3) {
      return
    }

    console.warn(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] close requested id=${this.id} readyState=${this.readyState} code=${typeof code === 'number' ? code : 'na'} reason=${String(reason || '')} trace=${buildDebugTrace('BridgedWebSocket.close')}`
    )

    if (!this.createDispatched) {
      this.readyState = 3
      instances.delete(this.id)
      return
    }

    this.readyState = 2
    dispatchCommand({ id: this.id, type: 'close', code, reason })
  }

  _handleBridgeUnmount() {
    if (this.readyState === 3) {
      return
    }

    console.warn(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] bridge host lost id=${this.id} readyState=${this.readyState}`
    )
    this._emitClose(1006, 'bridge-host-unmounted', false)
  }

  _emitOpen() {
    if (this.readyState === 3) {
      return
    }
    this.readyState = 1
    console.info(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] emitOpen id=${this.id} hasHandler=${this.onopenHandler ? '1' : '0'}`
    )
    this.onopenHandler?.({ type: 'open' } as Event)
  }

  _emitMessage(data: string) {
    console.info(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] emitMessage id=${this.id} hasHandler=${this.onmessageHandler ? '1' : '0'} len=${String(data || '').length}`
    )
    this.onmessageHandler?.({ data } as MessageEvent<string>)
  }

  _emitClose(code?: number, reason?: string, wasClean?: boolean) {
    if (this.readyState === 3) {
      return
    }
    this.readyState = 3
    instances.delete(this.id)
    console.info(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] emitClose id=${this.id} hasHandler=${this.oncloseHandler ? '1' : '0'} code=${typeof code === 'number' ? code : 1006}`
    )
    this.oncloseHandler?.({
      code: typeof code === 'number' ? code : 1006,
      reason: String(reason || ''),
      wasClean: Boolean(wasClean)
    } as CloseEvent)
  }

  _emitError(message?: string) {
    console.info(
      '[ballshow-mobile][realtime]',
      `[BridgedWebSocket] emitError id=${this.id} hasHandler=${this.onerrorHandler ? '1' : '0'}`
    )
    this.onerrorHandler?.({
      type: 'error',
      message: String(message || 'unknown')
    } as unknown as Event)
  }
}
