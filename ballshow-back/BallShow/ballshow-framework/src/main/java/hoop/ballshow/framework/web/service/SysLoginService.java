package hoop.ballshow.framework.web.service;

import java.util.Set;
import java.util.concurrent.TimeUnit;
import javax.annotation.Resource;
import hoop.ballshow.common.constant.CacheConstants;
import hoop.ballshow.common.constant.Constants;
import hoop.ballshow.common.constant.HttpStatus;
import hoop.ballshow.common.constant.UserConstants;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.exception.user.BlackListException;
import hoop.ballshow.common.exception.user.CaptchaException;
import hoop.ballshow.common.exception.user.CaptchaExpireException;
import hoop.ballshow.common.exception.user.UserNotExistsException;
import hoop.ballshow.common.exception.user.UserPasswordNotMatchException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.MessageUtils;
import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.common.utils.http.ClientPlatformUtils;
import hoop.ballshow.common.utils.ip.IpUtils;
import hoop.ballshow.framework.manager.AsyncManager;
import hoop.ballshow.framework.manager.factory.AsyncFactory;
import hoop.ballshow.framework.security.context.AuthenticationContextHolder;
import hoop.ballshow.framework.web.service.dto.LoginTokenPair;
import hoop.ballshow.system.service.ISysConfigService;
import hoop.ballshow.system.service.ISysUserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

@Component
public class SysLoginService
{
    private static final String LOGIN_ATTEMPT_KEY_PREFIX = "login_attempt:";

    private static final int LOGIN_ATTEMPT_LIMIT = 5;

    private static final int LOGIN_ATTEMPT_EXPIRE_MINUTES = 5;

    @Autowired
    private TokenService tokenService;

    @Resource
    private AuthenticationManager authenticationManager;

    @Autowired
    private RedisCache redisCache;

    @Autowired
    private ISysUserService userService;

    @Autowired
    private ISysConfigService configService;

    @Autowired
    private SysPermissionService permissionService;

    public LoginTokenPair login(String username, String password, String code, String uuid)
    {
        validateCaptcha(username, code, uuid, ClientPlatformUtils.isAppPlusClient());
        loginPreCheck(username, password);

        String loginAttemptKey = buildLoginAttemptKey(username);
        Integer attempts = redisCache.getCacheObject(loginAttemptKey);
        if (attempts != null && attempts >= LOGIN_ATTEMPT_LIMIT)
        {
            AsyncManager.me().execute(AsyncFactory.recordLogininfor(username, Constants.LOGIN_FAIL, "登录尝试过于频繁，请5分钟后再试"));
            throw new ServiceException("登录尝试过于频繁，请5分钟后再试");
        }

        Authentication authentication;
        try
        {
            UsernamePasswordAuthenticationToken authenticationToken =
                new UsernamePasswordAuthenticationToken(username, password);
            AuthenticationContextHolder.setContext(authenticationToken);
            authentication = authenticationManager.authenticate(authenticationToken);
        }
        catch (Exception e)
        {
            increaseLoginAttempts(loginAttemptKey);
            if (e instanceof BadCredentialsException)
            {
                AsyncManager.me().execute(AsyncFactory.recordLogininfor(
                    username,
                    Constants.LOGIN_FAIL,
                    MessageUtils.message("user.password.not.match")
                ));
                throw new UserPasswordNotMatchException();
            }
            AsyncManager.me().execute(AsyncFactory.recordLogininfor(username, Constants.LOGIN_FAIL, e.getMessage()));
            throw new ServiceException(e.getMessage());
        }
        finally
        {
            AuthenticationContextHolder.clearContext();
        }

        AsyncManager.me().execute(AsyncFactory.recordLogininfor(username, Constants.LOGIN_SUCCESS, MessageUtils.message("user.login.success")));
        redisCache.deleteObject(loginAttemptKey);

        LoginUser loginUser = (LoginUser) authentication.getPrincipal();
        recordLoginInfo(loginUser.getUserId());
        return tokenService.createTokenPair(loginUser);
    }

    public LoginTokenPair createTokenByUser(SysUser user)
    {
        if (user == null || user.getUserId() == null)
        {
            throw new ServiceException("用户信息无效");
        }
        LoginUser loginUser = buildLoginUser(user);
        AsyncManager.me().execute(AsyncFactory.recordLogininfor(user.getUserName(), Constants.LOGIN_SUCCESS, "social login success"));
        recordLoginInfo(user.getUserId());
        return tokenService.createTokenPair(loginUser);
    }

    public LoginTokenPair refreshToken(String refreshToken)
    {
        if (StringUtils.isEmpty(refreshToken))
        {
            throw new ServiceException("refreshToken 不能为空", HttpStatus.BAD_REQUEST);
        }
        Long userId = tokenService.getUserIdByRefreshToken(refreshToken);
        if (userId == null)
        {
            throw new ServiceException("refreshToken 已过期，请重新登录", HttpStatus.UNAUTHORIZED);
        }

        SysUser user = userService.selectUserById(userId);
        if (user == null)
        {
            tokenService.deleteRefreshToken(refreshToken);
            throw new ServiceException("用户不存在或已失效，请重新登录", HttpStatus.UNAUTHORIZED);
        }

        tokenService.deleteRefreshToken(refreshToken);
        return tokenService.createTokenPair(buildLoginUser(user));
    }

    public void validateCaptcha(String username, String code, String uuid)
    {
        validateCaptcha(username, code, uuid, ClientPlatformUtils.isAppPlusClient());
    }

    public void validateCaptcha(String username, String code, String uuid, boolean skipCaptcha)
    {
        if (skipCaptcha)
        {
            return;
        }
        boolean captchaEnabled = configService.selectCaptchaEnabled();
        if (captchaEnabled)
        {
            String verifyKey = CacheConstants.CAPTCHA_CODE_KEY + StringUtils.nvl(uuid, "");
            String captcha = redisCache.getCacheObject(verifyKey);
            if (captcha == null)
            {
                AsyncManager.me().execute(AsyncFactory.recordLogininfor(username, Constants.LOGIN_FAIL, MessageUtils.message("user.jcaptcha.expire")));
                throw new CaptchaExpireException();
            }
            redisCache.deleteObject(verifyKey);
            if (!code.equalsIgnoreCase(captcha))
            {
                AsyncManager.me().execute(AsyncFactory.recordLogininfor(username, Constants.LOGIN_FAIL, MessageUtils.message("user.jcaptcha.error")));
                throw new CaptchaException();
            }
        }
    }

    public void loginPreCheck(String username, String password)
    {
        if (StringUtils.isEmpty(username) || StringUtils.isEmpty(password))
        {
            AsyncManager.me().execute(AsyncFactory.recordLogininfor(username, Constants.LOGIN_FAIL, MessageUtils.message("not.null")));
            throw new UserNotExistsException();
        }
        if (password.length() < UserConstants.PASSWORD_MIN_LENGTH
            || password.length() > UserConstants.PASSWORD_MAX_LENGTH)
        {
            AsyncManager.me().execute(AsyncFactory.recordLogininfor(username, Constants.LOGIN_FAIL, MessageUtils.message("user.password.not.match")));
            throw new UserPasswordNotMatchException();
        }
        if (username.length() < UserConstants.USERNAME_MIN_LENGTH
            || username.length() > UserConstants.USERNAME_MAX_LENGTH)
        {
            AsyncManager.me().execute(AsyncFactory.recordLogininfor(username, Constants.LOGIN_FAIL, MessageUtils.message("user.password.not.match")));
            throw new UserPasswordNotMatchException();
        }
        String blackStr = configService.selectConfigByKey("sys.login.blackIPList");
        if (IpUtils.isMatchedIp(blackStr, IpUtils.getIpAddr()))
        {
            AsyncManager.me().execute(AsyncFactory.recordLogininfor(username, Constants.LOGIN_FAIL, MessageUtils.message("login.blocked")));
            throw new BlackListException();
        }
    }

    public void recordLoginInfo(Long userId)
    {
        userService.updateLoginInfo(userId, IpUtils.getIpAddr(), DateUtils.getNowDate());
    }

    private void increaseLoginAttempts(String loginAttemptKey)
    {
        Integer currentAttempts = redisCache.getCacheObject(loginAttemptKey);
        int nextAttempts = currentAttempts == null ? 1 : currentAttempts + 1;
        redisCache.setCacheObject(loginAttemptKey, nextAttempts, LOGIN_ATTEMPT_EXPIRE_MINUTES, TimeUnit.MINUTES);
    }

    private String buildLoginAttemptKey(String username)
    {
        return LOGIN_ATTEMPT_KEY_PREFIX + username;
    }

    private LoginUser buildLoginUser(SysUser user)
    {
        Set<String> permissions = permissionService.getMenuPermission(user);
        return new LoginUser(user.getUserId(), user.getDeptId(), user, permissions);
    }
}
