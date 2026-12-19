import type { FormRules } from "element-plus";

export type AuthStatus = "idle" | "loading" | "error" | "success";
export type AuthStep = "account" | "password" | "confirm" | "captcha";

export interface LoginCredentials {
  username: string;
  password: string;
  code: string;
  uuid: string;
  confirmPassword?: string;
}
export interface RegisterCredentials extends LoginCredentials {
  confirmPassword: string;
}
export interface AuthFieldHandle { focus: () => void; }
export interface AuthPanelProps {
  isRegister: boolean;
  loginForm: LoginCredentials;
  registerForm: RegisterCredentials;
  loginRules: FormRules<LoginCredentials>;
  registerRules: FormRules<RegisterCredentials>;
  captchaEnabled: boolean;
  captchaLoading: boolean;
  codeUrl: string;
  loading: boolean;
  socialLoading: boolean;
  authStatus: AuthStatus;
  authError: string;
}
