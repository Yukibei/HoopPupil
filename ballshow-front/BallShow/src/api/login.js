import request from '@/utils/request'

// 登录方法
export function login(username, password, code, uuid) {
  const data = {
    username,
    password,
    code,
    uuid
  }
  return request({
    url: '/login',
    headers: {
      isToken: false,
      repeatSubmit: false
    },
    method: 'post',
    data: data
  })
}

export function refreshToken(refreshToken) {
  return request({
    url: '/refreshToken',
    headers: {
      isToken: false,
      repeatSubmit: false
    },
    method: 'post',
    data: { refreshToken }
  })
}

// 注册方法
export function register(data) {
  return request({
    url: '/register',
    headers: {
      isToken: false
    },
    method: 'post',
    data: data
  })
}

// 获取用户详细信息
export function getInfo() {
  return request({
    url: '/getInfo',
    method: 'get'
  })
}

// 退出方法
export function logout() {
  return request({
    url: '/logout',
    method: 'post'
  })
}

// 获取验证码
export function getCodeImg() {
  return request({
    url: '/captchaImage',
    headers: {
      isToken: false
    },
    method: 'get',
    timeout: 20000
  })
}

// 获取第三方授权信息（OAuth风格）
export function getSocialAuthorize(provider, origin) {
  return request({
    url: `/social/${provider}/authorize`,
    headers: {
      isToken: false
    },
    method: 'get',
    params: { origin }
  })
}

// 第三方回调登录（OAuth风格）
export function socialCallback(provider, payload) {
  return request({
    url: `/social/${provider}/callback`,
    headers: {
      isToken: false
    },
    method: 'post',
    data: payload
  })
}

// 第三方直调登录
export function socialLogin(payload) {
  return request({
    url: '/social/login',
    headers: {
      isToken: false
    },
    method: 'post',
    data: payload
  })
}
