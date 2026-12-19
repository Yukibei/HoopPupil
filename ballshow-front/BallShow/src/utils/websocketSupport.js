export function isStompClientReady(client) {
  return Boolean(client && client.active && client.connected)
}
