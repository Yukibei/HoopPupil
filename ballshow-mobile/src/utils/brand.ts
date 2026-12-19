import { withLocalAssetVersion } from './media/localAsset'

export const appBrandLogo = withLocalAssetVersion('https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/brand/brand-logo.png')
export const appBrandMark = withLocalAssetVersion('https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/brand/brand-mark.png')
export const appMediaFallback = withLocalAssetVersion('https://ballshow.oss-cn-beijing.aliyuncs.com/mobile/v1.0.6/static/placeholders/media-fallback-app.png')
export const appBrandName = '智瞳篮途'
export const appBrandNameEn = 'HOOP PUPIL'

// 游客 / 未登录态默认头像。用真实 PNG 文件而非 dataURL：
//   - uni-app App-Plus 端 <image> 对 SVG dataURL（含 base64 / utf-8 形式）渲染
//     不稳定，老 Android Webview 经常显示空白；PNG 是各端最稳格式
//   - 之所以不用 /static/auth/user.png：utils/media/avatar.ts 的 isLegacyDefaultAvatar
//     会把这个路径当 legacy 主动剥离，传给 resolveUserAvatarUrl 等于无效
//   - PNG 由 scripts/gen-guest-avatar.js（待补 / 现已嵌入构建说明）生成的 64x64
//     灰背景 + 灰色游客剪影，体积约 275 字节
export const appGuestAvatar = '/static/avatar/guest.png'
