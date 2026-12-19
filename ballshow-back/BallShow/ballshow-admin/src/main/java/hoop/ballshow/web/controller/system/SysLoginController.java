package hoop.ballshow.web.controller.system;

import java.util.Date;
import java.util.List;
import java.util.Set;
import hoop.ballshow.common.annotation.RateLimiter;
import hoop.ballshow.common.constant.Constants;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.domain.entity.SysMenu;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginBody;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.core.text.Convert;
import hoop.ballshow.common.enums.LimitType;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.framework.web.service.SysLoginService;
import hoop.ballshow.framework.web.service.SysPermissionService;
import hoop.ballshow.framework.web.service.TokenService;
import hoop.ballshow.framework.web.service.dto.LoginTokenPair;
import hoop.ballshow.framework.web.service.dto.RefreshTokenRequest;
import hoop.ballshow.system.service.ISysConfigService;
import hoop.ballshow.system.service.ISysMenuService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SysLoginController
{
    @Autowired
    private SysLoginService loginService;

    @Autowired
    private ISysMenuService menuService;

    @Autowired
    private SysPermissionService permissionService;

    @Autowired
    private TokenService tokenService;

    @Autowired
    private ISysConfigService configService;

    @PostMapping("/login")
    @RateLimiter(count = 10, time = 60, limitType = LimitType.IP)
    public AjaxResult login(@RequestBody LoginBody loginBody)
    {
        LoginTokenPair tokenPair = loginService.login(
            loginBody.getUsername(),
            loginBody.getPassword(),
            loginBody.getCode(),
            loginBody.getUuid()
        );
        AjaxResult ajax = AjaxResult.success();
        ajax.put(Constants.TOKEN, tokenPair.getToken());
        ajax.put("refreshToken", tokenPair.getRefreshToken());
        return ajax;
    }

    @RateLimiter(count = 30, time = 60, limitType = LimitType.IP)
    @PostMapping("/refreshToken")
    public AjaxResult refreshToken(@RequestBody RefreshTokenRequest request)
    {
        LoginTokenPair tokenPair = loginService.refreshToken(request == null ? null : request.getRefreshToken());
        AjaxResult ajax = AjaxResult.success();
        ajax.put(Constants.TOKEN, tokenPair.getToken());
        ajax.put("refreshToken", tokenPair.getRefreshToken());
        return ajax;
    }

    @GetMapping("getInfo")
    public AjaxResult getInfo()
    {
        LoginUser loginUser = SecurityUtils.getLoginUser();
        SysUser user = loginUser.getUser();
        Set<String> roles = permissionService.getRolePermission(user);
        Set<String> permissions = permissionService.getMenuPermission(user);
        if (!loginUser.getPermissions().equals(permissions))
        {
            loginUser.setPermissions(permissions);
            tokenService.refreshToken(loginUser);
        }

        AjaxResult ajax = AjaxResult.success();
        ajax.put("user", user);
        ajax.put("roles", roles);
        ajax.put("permissions", permissions);
        // 第三方自动注册时生成的随机密码不会交给用户。
        boolean socialOnly = "social-login".equals(user.getCreateBy()) && user.getPwdUpdateDate() == null;
        ajax.put("isDefaultModifyPwd", !socialOnly && initPasswordIsModify(user.getPwdUpdateDate()));
        ajax.put("isPasswordExpired", !socialOnly && passwordIsExpiration(user.getPwdUpdateDate()));
        return ajax;
    }

    @GetMapping("getRouters")
    public AjaxResult getRouters()
    {
        Long userId = SecurityUtils.getUserId();
        List<SysMenu> menus = menuService.selectMenuTreeByUserId(userId);
        return AjaxResult.success(menuService.buildMenus(menus));
    }

    public boolean initPasswordIsModify(Date pwdUpdateDate)
    {
        Integer initPasswordModify = Convert.toInt(configService.selectConfigByKey("sys.account.initPasswordModify"));
        return initPasswordModify != null && initPasswordModify == 1 && pwdUpdateDate == null;
    }

    public boolean passwordIsExpiration(Date pwdUpdateDate)
    {
        Integer passwordValidateDays = Convert.toInt(configService.selectConfigByKey("sys.account.passwordValidateDays"));
        if (passwordValidateDays != null && passwordValidateDays > 0)
        {
            if (StringUtils.isNull(pwdUpdateDate))
            {
                return true;
            }
            Date nowDate = DateUtils.getNowDate();
            return DateUtils.differentDaysByMillisecond(nowDate, pwdUpdateDate) > passwordValidateDays;
        }
        return false;
    }
}
