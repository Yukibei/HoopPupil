const fs = require('fs')

const [manifestPath, pagesPath, packagePath, productionEnvPath] = process.argv.slice(2)

if (!manifestPath || !pagesPath || !packagePath || !productionEnvPath) {
  console.error('[ERROR] Missing required JSON/env file paths.')
  process.exit(1)
}

const readJson = (path) => JSON.parse(fs.readFileSync(path, 'utf8'))
const readEnv = (path) => {
  if (!fs.existsSync(path)) {
    return {}
  }

  return fs
    .readFileSync(path, 'utf8')
    .split(/\r?\n/)
    .reduce((result, line) => {
      const trimmedLine = line.trim()
      if (trimmedLine.length === 0 || trimmedLine.startsWith('#')) {
        return result
      }

      const delimiterIndex = trimmedLine.indexOf('=')
      if (delimiterIndex <= 0) {
        return result
      }

      const key = trimmedLine.slice(0, delimiterIndex).trim()
      const rawValue = trimmedLine.slice(delimiterIndex + 1).trim()
      const unwrappedValue =
        (rawValue.startsWith('"') && rawValue.endsWith('"')) ||
        (rawValue.startsWith("'") && rawValue.endsWith("'"))
          ? rawValue.slice(1, -1)
          : rawValue

      result[key] = unwrappedValue
      return result
    }, {})
}
const isBlank = (value) => value === undefined || value === null || String(value).trim().length === 0
const isPlaceholder = (value) => {
  if (isBlank(value)) {
    return true
  }

  const normalized = String(value).trim().toLowerCase()
  return normalized.startsWith('__fill_') || normalized.includes('example.com')
}
const isLocalAddress = (value) => {
  if (isBlank(value)) {
    return false
  }

  const normalized = String(value).trim().toLowerCase()
  return normalized.includes('localhost') || normalized.includes('127.0.0.1') || normalized.includes('0.0.0.0')
}
const isRelativeAddress = (value) => !isBlank(value) && String(value).trim().startsWith('/')
const isHttpsAddress = (value) => !isBlank(value) && /^https:\/\//i.test(String(value).trim())

const manifest = readJson(manifestPath)
const pages = readJson(pagesPath)
const pkg = readJson(packagePath)
const productionEnv = readEnv(productionEnvPath)
const productionApiBaseUrl = productionEnv.VITE_API_BASE_URL

const blockers = []
const warnings = []
const infos = []

infos.push(`manifest.versionName = ${manifest.versionName || '(empty)'}`)
infos.push(`manifest.versionCode = ${manifest.versionCode || '(empty)'}`)
infos.push(`package.json version = ${pkg.version || '(empty)'}`)
infos.push(`pages count = ${Array.isArray(pages.pages) ? pages.pages.length : 0}`)
infos.push(`production api base url = ${productionApiBaseUrl || '(empty)'}`)

if (isBlank(manifest.versionName)) {
  blockers.push('manifest.json 缺少 versionName。')
}

if (isBlank(manifest.versionCode)) {
  blockers.push('manifest.json 缺少 versionCode。')
}

if (!isBlank(manifest.versionName) && !isBlank(pkg.version) && String(manifest.versionName) !== String(pkg.version)) {
  warnings.push(`manifest.versionName(${manifest.versionName}) 与 package.json version(${pkg.version}) 不一致。`)
}

if (!Array.isArray(pages.pages) || pages.pages.length === 0) {
  blockers.push('pages.json 未配置有效页面列表。')
}

const mpWeixin = manifest['mp-weixin'] || {}
if (isPlaceholder(mpWeixin.appid)) {
  blockers.push('manifest.json 中 mp-weixin.appid 为空或仍为占位值，无法提交微信小程序体验版或正式版。')
}

const appPlus = manifest['app-plus']
if (!appPlus || typeof appPlus !== 'object') {
  blockers.push('manifest.json 缺少 app-plus 配置，无法继续 App 打包准备。')
} else {
  const distribute = appPlus.distribute
  if (!distribute || typeof distribute !== 'object' || Object.keys(distribute).length === 0) {
    blockers.push('manifest.json 中 app-plus.distribute 未配置，缺少 App 打包签名/分发配置。')
  }

  const androidDistribute = distribute?.android || {}
  if (
    isPlaceholder(androidDistribute.keystore) ||
    isPlaceholder(androidDistribute.aliasname) ||
    isPlaceholder(androidDistribute.password)
  ) {
    blockers.push('manifest.json 中 Android 签名配置仍为占位值，当前不能用于正式 App 打包。')
  }

  if (!appPlus.splashscreen) {
    warnings.push('manifest.json 未配置 app-plus.splashscreen，建议补齐启动页设置。')
  }
}

if (!manifest.h5 || isBlank(manifest.h5.title)) {
  warnings.push('manifest.json 未配置 h5.title。')
}

if (!fs.existsSync(productionEnvPath)) {
  blockers.push('.env.production 缺失，当前无法确认小程序 / App 的生产接口地址。')
} else if (isPlaceholder(productionApiBaseUrl) || isRelativeAddress(productionApiBaseUrl) || isLocalAddress(productionApiBaseUrl)) {
  blockers.push('.env.production 中 VITE_API_BASE_URL 仍为占位值、相对路径或本地地址，当前不适合用于小程序 / App 发布。')
} else if (!isHttpsAddress(productionApiBaseUrl)) {
  blockers.push('.env.production 中 VITE_API_BASE_URL 不是 HTTPS 地址，当前不适合用于微信小程序 / App 正式发布。')
}

console.log('')
console.log('=== BallShow Mobile 发布就绪检查 ===')
console.log('')

if (infos.length > 0) {
  console.log('[INFO]')
  for (const item of infos) {
    console.log(`- ${item}`)
  }
  console.log('')
}

if (warnings.length > 0) {
  console.log('[WARN]')
  for (const item of warnings) {
    console.log(`- ${item}`)
  }
  console.log('')
}

if (blockers.length > 0) {
  console.log('[BLOCKER]')
  for (const item of blockers) {
    console.log(`- ${item}`)
  }
  console.log('')
  console.log(`结论：存在 ${blockers.length} 个阻塞项，当前不适合进入正式发布。`)
  process.exit(1)
}

console.log('结论：未发现阻塞项，可以继续执行发布链路。')
