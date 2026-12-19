import Cookies from 'js-cookie'
import { getAccountPreference } from './account-preference'

const TokenKey = 'Admin-Token'
const RefreshTokenKey = 'Refresh-Token'

export function getToken() {
  return Cookies.get(TokenKey)
}

export function setToken(token) {
  const options = getAccountPreference() === 'remember' ? { expires: 7, sameSite: 'Lax' } : { sameSite: 'Lax' }
  return Cookies.set(TokenKey, token, options)
}

export function removeToken() {
  return Cookies.remove(TokenKey)
}

export function getRefreshToken() {
  return Cookies.get(RefreshTokenKey)
}

export function setRefreshToken(token) {
  const options = getAccountPreference() === 'remember' ? { expires: 7, sameSite: 'Lax' } : { sameSite: 'Lax' }
  return Cookies.set(RefreshTokenKey, token, options)
}

export function removeRefreshToken() {
  return Cookies.remove(RefreshTokenKey)
}

export function syncAuthCookiePersistence() {
  const token = getToken()
  const refreshToken = getRefreshToken()
  if (token) setToken(token)
  if (refreshToken) setRefreshToken(refreshToken)
}
