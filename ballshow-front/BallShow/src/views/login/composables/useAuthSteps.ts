import { computed, nextTick, ref, watch } from "vue";
import type { FormInstance } from "element-plus";
import type { AuthFieldHandle, AuthPanelProps, AuthStep } from "../auth.types";

export function useAuthSteps(props: AuthPanelProps, submit: (event: "login" | "register") => void) {
  const step = ref<AuthStep>("account");
  const form = ref<FormInstance>();
  const account = ref<AuthFieldHandle>();
  const password = ref<AuthFieldHandle>();
  const confirm = ref<AuthFieldHandle>();
  const captcha = ref<AuthFieldHandle>();
  const validating = ref(false);
  const stepError = ref("");
  const model = computed(() => props.isRegister ? props.registerForm : props.loginForm);
  const rules = computed(() => props.isRegister ? props.registerRules : props.loginRules);
  const busy = computed(() => props.loading || props.socialLoading || validating.value);
  const field = computed(() => ({
    account: "username", password: "password", confirm: "confirmPassword", captcha: "code",
  } as const)[step.value]);
  const canContinue = computed(() => !!model.value[field.value]?.trim() && !busy.value);
  const title = computed(() => {
    if (step.value === "password") return props.isRegister ? "设置你的密码" : "输入你的密码";
    if (step.value === "confirm") return "再次确认密码";
    if (step.value === "captcha") return "验证后，即刻出发";
    return props.isRegister ? "加入智瞳篮途" : "欢迎回到篮途";
  });
  const subtitle = computed(() => {
    if (step.value === "password") return props.isRegister ? "使用 5–20 位密码，保护你的账号" : "输入密码，继续你的训练与分析";
    if (step.value === "confirm") return props.captchaEnabled
      ? "再次输入密码，确认后继续完成验证" : "再次输入密码，确认后即可创建账号";
    if (step.value === "captcha") return "输入图中的验证码，完成安全验证";
    return props.isRegister ? "创建账号，开启你的篮球之旅" : "登录，继续你的训练与分析";
  });

  function focusCurrent() {
    ({ account, password, confirm, captcha })[step.value].value?.focus();
  }

  function goBack() {
    if (busy.value) return;
    stepError.value = "";
    if (step.value === "confirm") model.value.confirmPassword = "";
    step.value = step.value === "captcha" ? (props.isRegister ? "confirm" : "password")
      : step.value === "confirm" ? "password" : "account";
  }

  async function advance() {
    if (busy.value || !form.value) return;
    validating.value = true;
    stepError.value = "";
    try {
      if (!(await form.value.validateField(field.value).catch(() => false))) return;
      if (step.value === "account") { step.value = "password"; return; }
      if (step.value === "password" && props.isRegister) { step.value = "confirm"; return; }
      if (step.value !== "captcha" && props.captchaEnabled) { step.value = "captcha"; return; }
      const valid = await new Promise<boolean>((resolve) => {
        form.value!.validate((valid, fields) => {
          if (!valid) {
            step.value = fields?.username ? "account" : fields?.password ? "password"
              : fields?.confirmPassword ? "confirm" : "captcha";
          }
          resolve(valid);
        });
      });
      if (!valid) return;
      if (props.captchaEnabled && (!props.codeUrl || props.captchaLoading)) {
        stepError.value = "请先获取验证码，再继续。";
        return;
      }
      submit(props.isRegister ? "register" : "login");
    } finally {
      validating.value = false;
    }
  }

  watch(() => props.isRegister, async () => {
    step.value = "account";
    stepError.value = "";
    await nextTick();
    form.value?.clearValidate();
  });
  watch(() => props.captchaEnabled, (enabled) => {
    if (!enabled && step.value === "captcha") step.value = props.isRegister ? "confirm" : "password";
  });
  watch(step, () => { stepError.value = ""; });
  return { step, form, account, password, confirm, captcha, model, rules, busy, canContinue,
    title, subtitle, stepError, advance, goBack, focusCurrent };
}
