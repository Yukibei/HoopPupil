// 微信开发者工具在热重载/重编译期间，偶发会继续执行旧版 pages/index/index.js。
// 这里强制把旧首页模块链路一并打进包里，避免旧缓存脚本因模块缺失直接报错。
import './index.full.vue'

export {}
