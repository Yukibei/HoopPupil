import Cookies from 'js-cookie';

const PREFERENCE_KEY = 'hooppupil-account-preference';
const USERNAME_KEY = 'username';

export function getAccountPreference() {
  const value = localStorage.getItem(PREFERENCE_KEY);
  return value === 'remember' || value === 'necessary' ? value : null;
}

export function saveAccountPreference(rememberAccount) {
  localStorage.setItem(PREFERENCE_KEY, rememberAccount ? 'remember' : 'necessary');
  if (!rememberAccount) Cookies.remove(USERNAME_KEY);
}

export function getRememberedUsername() {
  Cookies.remove('password');
  return getAccountPreference() === 'remember' ? Cookies.get(USERNAME_KEY) || '' : '';
}

export function rememberUsernameAfterLogin(username) {
  if (getAccountPreference() === 'remember') {
    Cookies.set(USERNAME_KEY, username.trim(), { expires: 180, sameSite: 'Lax' });
  }
}
