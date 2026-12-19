import { readFileSync } from 'node:fs'

const readText = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

const assertIncludes = (content, expected, message) => {
  if (!content.includes(expected)) {
    throw new Error(`${message}: expected to include ${expected}`)
  }
}

const assertExcludes = (content, unexpected, message) => {
  if (content.includes(unexpected)) {
    throw new Error(`${message}: should not include ${unexpected}`)
  }
}

const run = () => {
  const appContent = readText('../../src/App.vue')
  const nativeSplashContent = readText('../../src/utils/app/nativeSplash.ts')
  const authContent = readText('../../src/utils/auth.ts')
  const loginContent = readText('../../src/pages/login/useLoginPage.ts')
  const bootContent = readText('../../src/pages/index/boot.vue')
  const homeContent = readText('../../src/pages/index/index.vue')
  const homeFullContent = readText('../../src/pages/index/index.full.vue')

  assertExcludes(appContent, 'requestNativeSplashClose', 'App lifecycle should not close native splash before home first paint')
  assertExcludes(appContent, 'requestAppSplashClose', 'App lifecycle should avoid early native splash close helper')
  assertIncludes(nativeSplashContent, "const NATIVE_SPLASH_LOG_PREFIX = '[ballshow-mobile][native-splash]'", 'native splash helper should emit diagnostic logs')
  assertIncludes(nativeSplashContent, "logNativeSplash('close requested'", 'native splash close requests should be observable')
  assertIncludes(authContent, "writeDiagnosticLog(AUTH_NAV_LOG_PREFIX, 'redirectAfterLogin:start'", 'login redirect should log start')
  assertIncludes(authContent, "redirectAfterLogin:success", 'login redirect should log success')
  assertIncludes(authContent, "redirectAfterLogin:fail", 'login redirect should log failure')
  assertIncludes(loginContent, "writeDiagnosticLog(LOGIN_NAV_LOG_PREFIX, 'onShow'", 'login page onShow should report auth state')
  assertIncludes(loginContent, "setTimeout(() => {\n        redirectAfterLogin(redirectUrl.value)\n      }, 0)", 'already logged-in redirect should be deferred one tick')
  assertIncludes(bootContent, 'Index Boot reLaunch 首页成功', 'boot page should log home reLaunch success')
  assertIncludes(bootContent, 'Index Boot reLaunch 首页失败', 'boot page should log home reLaunch failure')
  assertIncludes(homeContent, "markServiceBootStage('Home onReady')", 'home page should log onReady')
  assertIncludes(homeContent, "markServiceBootStage('Home onShow')", 'home page should log onShow')
  assertIncludes(homeContent, 'const closeNativeSplashAfterHomePaint = async () => {', 'home page should close native splash after first paint')
  assertIncludes(homeContent, "requestNativeSplashClose('home:first-paint-ready')", 'home page should close native splash after first paint is ready')
  assertIncludes(homeContent, "<style scoped lang=\"scss\">\n@import './index.scss';\n</style>", 'home page should inline-import its styles')
  assertExcludes(homeContent, '<style scoped src="./index.scss"', 'home page should avoid external style src')
  assertIncludes(homeFullContent, "requestNativeSplashClose('home-full:first-paint-ready')", 'home full page should close native splash after first paint is ready')
  assertIncludes(homeFullContent, "<style scoped lang=\"scss\">\n@import './index.scss';\n</style>", 'home full page should inline-import its styles')

  console.log('Startup navigation tests passed.')
}

run()
