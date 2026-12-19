export function createLoginRules(registerForm) {
  const validateConfirmPassword = (_, value, callback) => {
    if (value !== registerForm.value.password) {
      callback(new Error("两次输入密码不一致"));
      return;
    }
    callback();
  };

  return {
    loginRules: {
      username: [{ required: true, trigger: "blur", message: "请输入账号" }],
      password: [{ required: true, trigger: "blur", message: "请输入密码" }],
      code: [{ required: true, trigger: "change", message: "请输入验证码" }],
    },
    registerRules: {
      username: [
        { required: true, trigger: "blur", message: "请输入账号" },
        { min: 2, max: 20, trigger: "blur", message: "长度在 2 到 20 个字符" },
      ],
      password: [
        { required: true, trigger: "blur", message: "请输入密码" },
        { min: 5, max: 20, trigger: "blur", message: "长度在 5 到 20 个字符" },
      ],
      confirmPassword: [
        { required: true, trigger: "blur", message: "请再次输入密码" },
        { validator: validateConfirmPassword, trigger: "blur" },
      ],
      code: [{ required: true, trigger: "change", message: "请输入验证码" }],
    },
  };
}
