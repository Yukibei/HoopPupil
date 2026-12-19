/**
 * WebSocket 连接管理工具
 * 基于 STOMP over SockJS，提供连接/断开/订阅/发送能力
 */
import SockJS from 'sockjs-client/dist/sockjs.min.js'
import { Client } from '@stomp/stompjs'
import { ref } from 'vue'
import { isStompClientReady } from './websocketSupport.js'

/** 连接状态 */
export const connected = ref(false)

let stompClient = null
let reconnectAttempts = 0
const MAX_RECONNECT_DELAY = 30000
let notifySubscription = null

/**
 * 建立 WebSocket 连接
 * @param {string} token JWT token
 * @returns {Client} STOMP 客户端实例
 */
export function connect(token) {
  if (stompClient && stompClient.active) {
    return stompClient
  }

  const wsUrl = `${import.meta.env.VITE_BASE_API}/ws`

  stompClient = new Client({
    // 使用 SockJS 作为 WebSocket 工厂
    webSocketFactory: () => new SockJS(wsUrl),

    // STOMP CONNECT 帧携带 JWT
    connectHeaders: {
      Authorization: `Bearer ${token}`
    },

    // 自动重连：指数退避
    reconnectDelay: 0, // 禁用内置重连，手动控制

    onConnect: () => {
      connected.value = true
      reconnectAttempts = 0
      subscribeNotifyChannel()
      console.log('[WebSocket] STOMP 连接成功')
    },

    onDisconnect: () => {
      connected.value = false
      console.log('[WebSocket] STOMP 断开')
    },

    onStompError: (frame) => {
      connected.value = false
      console.error('[WebSocket] STOMP 错误:', frame.headers?.message)
      scheduleReconnect(token)
    },

    onWebSocketClose: () => {
      connected.value = false
      scheduleReconnect(token)
    }
  })

  stompClient.activate()
  return stompClient
}

/**
 * 断开 WebSocket 连接
 */
export function disconnect() {
  reconnectAttempts = -1 // 阻止自动重连
  if (stompClient) {
    stompClient.deactivate()
    stompClient = null
  }
  connected.value = false
}

/**
 * 订阅指定目的地
 * @param {string} destination 目的地路径
 * @param {function} callback 消息回调
 * @returns {object} subscription 对象 (可调用 .unsubscribe())
 */
export function subscribe(destination, callback) {
  if (!isStompClientReady(stompClient)) {
    console.warn('[WebSocket] 未连接，无法订阅:', destination)
    return null
  }
  try {
    return stompClient.subscribe(destination, (message) => {
      try {
        const body = JSON.parse(message.body)
        callback(body)
      } catch {
        callback(message.body)
      }
    })
  } catch (error) {
    console.warn('[WebSocket] 璁㈤槄澶辫触:', destination, error)
    return null
  }
}

/**
 * 发送消息到指定目的地
 * @param {string} destination 目的地路径
 * @param {object} body 消息体
 */
export function send(destination, body) {
  if (!isStompClientReady(stompClient)) {
    console.warn('[WebSocket] 未连接，无法发送:', destination)
    return false
  }
  stompClient.publish({
    destination,
    body: JSON.stringify(body)
  })
  return true
}

/**
 * 获取 STOMP 客户端实例
 */
export function getClient() {
  return stompClient
}

function subscribeNotifyChannel() {
  if (!stompClient || !stompClient.connected) {
    return
  }
  notifySubscription?.unsubscribe()
  notifySubscription = stompClient.subscribe('/user/queue/notify', (message) => {
    try {
      const notification = JSON.parse(message.body || '{}')
      const notify = window.__elNotification
      if (typeof notify === 'function') {
        notify({
          title: notification.title || '系统通知',
          message: notification.content || '您有一条新消息',
          type: 'info',
          duration: 5000
        })
      }
      console.log('[WebSocket] Business notification:', notification)
    } catch (error) {
      console.error('[WebSocket] 解析业务通知失败:', error)
    }
  })
}

/** 指数退避重连 */
function scheduleReconnect(token) {
  if (reconnectAttempts < 0) return // 手动断开不重连
  reconnectAttempts++
  const delay = Math.min(2000 * Math.pow(2, reconnectAttempts - 1), MAX_RECONNECT_DELAY)
  console.log(`[WebSocket] ${delay}ms 后尝试第 ${reconnectAttempts} 次重连...`)
  setTimeout(() => {
    if (reconnectAttempts > 0 && (!stompClient || !stompClient.active)) {
      connect(token)
    }
  }, delay)
}
