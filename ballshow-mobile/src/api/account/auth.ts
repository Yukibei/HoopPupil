import { request } from '../http.js'

export interface LoginPayload {
  username: string
  password: string
  code?: string
  uuid?: string
}

export interface RegisterPayload {
  username: string
  password: string
  confirmPassword: string
  code?: string
  uuid?: string
}

export interface LoginResponse {
  code: number
  msg: string
  token: string
  refreshToken: string
}

export interface CaptchaResponse {
  code: number
  msg: string
  img: string
  uuid: string
  captchaEnabled?: boolean
}

export interface UserProfile {
  userId: number | string
  userName: string
  nickName: string
  avatar?: string
}

export interface UserInfoResponse {
  code: number
  msg: string
  user: UserProfile
  roles: string[]
  permissions: string[]
}

export const loginByPassword = (payload: LoginPayload) =>
  request<LoginResponse, LoginPayload>({
    url: '/login',
    method: 'POST',
    data: payload,
    auth: false
  })

export const registerAccount = (payload: RegisterPayload) =>
  request<{ code: number; msg: string }, RegisterPayload>({
    url: '/register',
    method: 'POST',
    data: payload,
    auth: false
  })

export const fetchUserInfo = () =>
  request<UserInfoResponse>({
    url: '/getInfo',
    method: 'GET'
  })

export const logout = () =>
  request<{ code: number; msg: string }>({
    url: '/logout',
    method: 'POST'
  })

export const fetchCaptchaImage = () =>
  request<CaptchaResponse>({
    url: '/captchaImage',
    method: 'GET',
    auth: false
  })
