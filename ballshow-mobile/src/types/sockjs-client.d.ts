// sockjs-client 的 npm 入口依赖 Node 全局变量，跨端构建统一引用其浏览器 dist 产物。
declare module 'sockjs-client/dist/sockjs.min.js' {
  interface SockJSInstance {
    close: () => void
    send: (payload: string) => void
    onopen: ((event?: Event) => void) | null
    onclose: ((event?: CloseEvent) => void) | null
    onerror: ((event?: Event) => void) | null
    onmessage: ((event: MessageEvent<string>) => void) | null
  }

  interface SockJSConstructor {
    new (url: string, _reserved?: string | string[] | null, options?: Record<string, unknown>): SockJSInstance
  }

  const SockJS: SockJSConstructor
  export default SockJS
}
