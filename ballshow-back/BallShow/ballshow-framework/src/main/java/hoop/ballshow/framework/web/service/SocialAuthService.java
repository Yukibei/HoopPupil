package hoop.ballshow.framework.web.service;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.framework.config.properties.SocialAuthProperties;
import hoop.ballshow.framework.web.service.dto.LoginTokenPair;
import hoop.ballshow.framework.web.service.social.SocialProviderAdapter;
import hoop.ballshow.framework.web.service.social.SocialProviderProfile;
import hoop.ballshow.system.domain.SysUserRole;
import hoop.ballshow.system.domain.SysUserSocial;
import hoop.ballshow.system.mapper.SysUserRoleMapper;
import hoop.ballshow.system.mapper.SysUserSocialMapper;
import hoop.ballshow.system.service.ISysUserService;

/**
 * 第三方登录服务（支持 mock/real 自动切换）
 */
@Service
public class SocialAuthService implements ISocialAuthService
{
    private static final String SOCIAL_AUTH_STATE_KEY = "social_auth_state:";

    private static final Integer SOCIAL_STATE_TIMEOUT_MINUTES = 5;

    private static final Long DEFAULT_ROLE_ID = 2L;

    @Autowired
    private RedisCache redisCache;

    @Autowired
    private ISysUserService userService;

    @Autowired
    private SysUserSocialMapper userSocialMapper;

    @Autowired
    private SysUserRoleMapper userRoleMapper;

    @Autowired
    private SysLoginService loginService;

    @Autowired
    private SocialAuthProperties socialAuthProperties;

    @Autowired(required = false)
    private List<SocialProviderAdapter> providerAdapters;

    @Override
    public SocialAuthorizeInfo buildAuthorizeInfo(String provider, String origin)
    {
        String normalizedProvider = normalizeProvider(provider);
        validateOrigin(origin);
        SocialProviderAdapter adapter = getAdapter(normalizedProvider);
        boolean useReal = adapter != null && adapter.isConfigured();
        String state = UUID.randomUUID().toString().replace("-", "");
        String providerUserId = normalizedProvider + "_" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);

        SocialAuthorizeInfo info = new SocialAuthorizeInfo();
        info.setProvider(normalizedProvider);
        info.setMode(useReal ? "real" : "mock");
        info.setState(state);
        info.setOrigin(origin);
        info.setAvatar("");
        if (useReal)
        {
            info.setAuthorizeUrl("/social/" + normalizedProvider + "/oauth/redirect?state=" + state);
        }
        else
        {
            String code = "SC_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
            info.setCode(code);
            info.setProviderUserId(providerUserId);
            info.setNickName(capitalize(normalizedProvider) + "User");
            info.setEmail(providerUserId + "@social.local");
            info.setAuthorizeUrl("/social/" + normalizedProvider + "/mock/consent?state=" + state);
        }

        redisCache.setCacheObject(getStateKey(normalizedProvider, state), info, SOCIAL_STATE_TIMEOUT_MINUTES, TimeUnit.MINUTES);
        return info;
    }

    @Override
    public SocialAuthorizeInfo getAuthorizeInfo(String provider, String state)
    {
        String normalizedProvider = normalizeProvider(provider);
        if (StringUtils.isEmpty(state))
        {
            throw new ServiceException("state不能为空");
        }
        SocialAuthorizeInfo info = redisCache.getCacheObject(getStateKey(normalizedProvider, state));
        if (info == null)
        {
            throw new ServiceException("授权状态已过期，请重新发起授权");
        }
        return info;
    }

    @Override
    public LoginTokenPair socialLogin(String provider, String code, String state, String authCodePayload)
    {
        SocialAuthorizeInfo info = getAuthorizeInfo(provider, state);
        // 一次性 state，防重放
        redisCache.deleteObject(getStateKey(info.getProvider(), info.getState()));

        if ("mock".equals(info.getMode()))
        {
            if (StringUtils.isEmpty(code) || !code.equals(info.getCode()))
            {
                throw new ServiceException("授权码无效，请重新授权");
            }
            mergePayload(info, authCodePayload);
        }
        else
        {
            if (StringUtils.isEmpty(code))
            {
                throw new ServiceException("授权码不能为空");
            }
            SocialProviderAdapter adapter = getAdapter(info.getProvider());
            if (adapter == null || !adapter.isConfigured())
            {
                throw new ServiceException("当前平台未完成真实OAuth配置");
            }
            SocialProviderProfile profile = adapter.exchangeProfile(code);
            if (profile == null || StringUtils.isEmpty(profile.getProviderUserId()))
            {
                throw new ServiceException("第三方用户信息获取失败");
            }
            info.setProviderUserId(profile.getProviderUserId());
            info.setNickName(defaultIfEmpty(profile.getNickName(), capitalize(info.getProvider()) + "User"));
            info.setEmail(profile.getEmail());
            info.setAvatar(profile.getAvatar());
        }

        SysUserSocial userSocial = userSocialMapper.selectByProviderAndUserId(info.getProvider(), info.getProviderUserId());
        SysUser user;
        if (userSocial == null)
        {
            user = createSocialUser(info);
            userSocial = new SysUserSocial();
            userSocial.setUserId(user.getUserId());
            userSocial.setProvider(info.getProvider());
            userSocial.setProviderUserId(info.getProviderUserId());
            userSocial.setProviderUnionId(null);
            userSocial.setAccessToken(buildAccessToken(info, code));
            userSocial.setRefreshToken(buildRefreshToken(info, code));
            userSocial.setExpiresAt(Date.from(LocalDateTime.now().plusDays(30).atZone(ZoneId.systemDefault()).toInstant()));
            userSocial.setProfileJson(buildProfileJson(info));
            userSocialMapper.insertSysUserSocial(userSocial);
        }
        else
        {
            user = userService.selectUserById(userSocial.getUserId());
            if (user == null)
            {
                throw new ServiceException("绑定用户不存在，请联系管理员");
            }
            userSocial.setAccessToken(buildAccessToken(info, code));
            userSocial.setRefreshToken(buildRefreshToken(info, code));
            userSocial.setExpiresAt(Date.from(LocalDateTime.now().plusDays(30).atZone(ZoneId.systemDefault()).toInstant()));
            userSocial.setProfileJson(buildProfileJson(info));
            userSocialMapper.updateSysUserSocial(userSocial);
        }
        return loginService.createTokenByUser(user);
    }

    @Override
    public String getAuthorizeRedirectUrl(String provider, String state)
    {
        SocialAuthorizeInfo info = getAuthorizeInfo(provider, state);
        if (!"real".equals(info.getMode()))
        {
            throw new ServiceException("当前平台未启用真实OAuth");
        }
        SocialProviderAdapter adapter = getAdapter(info.getProvider());
        if (adapter == null || !adapter.isConfigured())
        {
            throw new ServiceException("当前平台未完成OAuth配置");
        }
        return adapter.buildAuthorizeUrl(state);
    }

    @Override
    public Map<String, Object> providerHealth(String provider)
    {
        String normalizedProvider = normalizeProvider(provider);
        SocialProviderAdapter adapter = getAdapter(normalizedProvider);
        Map<String, Object> health = new HashMap<String, Object>();
        health.put("provider", normalizedProvider);
        health.put("allowedOrigins", getAllowedOrigins());
        if (adapter == null)
        {
            health.put("mode", "mock");
            health.put("configured", false);
            health.put("reason", "adapter_not_found");
            return health;
        }
        health.put("mode", adapter.isConfigured() ? "real" : "mock");
        health.putAll(adapter.health());
        return health;
    }

    @Override
    public List<String> getAllowedOrigins()
    {
        return socialAuthProperties.getAllowedOrigins();
    }

    private SysUser createSocialUser(SocialAuthorizeInfo info)
    {
        SysUser user = new SysUser();
        String userName = buildUniqueUserName(info.getProvider() + "_" + info.getProviderUserId());
        user.setUserName(userName);
        user.setNickName(limitLength(defaultIfEmpty(info.getNickName(), "SocialUser"), 30));
        user.setEmail(limitLength(defaultIfEmpty(info.getEmail(), userName + "@social.local"), 50));
        user.setAvatar(defaultIfEmpty(info.getAvatar(), ""));
        user.setPhonenumber("");
        user.setSex("2");
        user.setStatus("0");
        user.setDelFlag("0");
        user.setPassword(SecurityUtils.encryptPassword(UUID.randomUUID().toString()));
        user.setCreateBy("social-login");

        boolean ok = userService.registerUser(user);
        if (!ok || user.getUserId() == null)
        {
            throw new ServiceException("创建第三方用户失败");
        }

        SysUserRole userRole = new SysUserRole();
        userRole.setUserId(user.getUserId());
        userRole.setRoleId(DEFAULT_ROLE_ID);
        List<SysUserRole> list = new ArrayList<SysUserRole>(1);
        list.add(userRole);
        userRoleMapper.batchUserRole(list);

        return user;
    }

    private String buildUniqueUserName(String seed)
    {
        String normalized = seed.replaceAll("[^A-Za-z0-9_]", "_");
        if (StringUtils.isEmpty(normalized))
        {
            normalized = "social_user";
        }
        normalized = limitLength(normalized, 24);
        String candidate = normalized;
        int i = 1;
        while (userService.selectUserByUserName(candidate) != null)
        {
            String suffix = "_" + i++;
            candidate = limitLength(normalized, 30 - suffix.length()) + suffix;
        }
        return candidate;
    }

    private void mergePayload(SocialAuthorizeInfo info, String authCodePayload)
    {
        if (StringUtils.isEmpty(authCodePayload))
        {
            return;
        }
        try
        {
            JSONObject obj = JSON.parseObject(authCodePayload);
            if (obj == null)
            {
                return;
            }
            String providerUserId = obj.getString("providerUserId");
            String nickName = obj.getString("nickName");
            String email = obj.getString("email");
            String avatar = obj.getString("avatar");
            if (StringUtils.isNotEmpty(providerUserId))
            {
                info.setProviderUserId(providerUserId);
            }
            if (StringUtils.isNotEmpty(nickName))
            {
                info.setNickName(nickName);
            }
            if (StringUtils.isNotEmpty(email))
            {
                info.setEmail(email);
            }
            if (StringUtils.isNotEmpty(avatar))
            {
                info.setAvatar(avatar);
            }
        }
        catch (Exception ignored)
        {
            // 忽略扩展负载解析错误，走默认上下文
        }
    }

    private String buildProfileJson(SocialAuthorizeInfo info)
    {
        Map<String, Object> profile = new HashMap<String, Object>();
        profile.put("provider", info.getProvider());
        profile.put("mode", info.getMode());
        profile.put("providerUserId", info.getProviderUserId());
        profile.put("nickName", info.getNickName());
        profile.put("email", info.getEmail());
        profile.put("avatar", info.getAvatar());
        return JSON.toJSONString(profile);
    }

    private String normalizeProvider(String provider)
    {
        String normalized = provider == null ? "" : provider.trim().toLowerCase();
        if (StringUtils.isEmpty(normalized))
        {
            throw new ServiceException("provider不能为空");
        }
        return normalized;
    }

    private String getStateKey(String provider, String state)
    {
        return SOCIAL_AUTH_STATE_KEY + provider + ":" + state;
    }

    private String capitalize(String value)
    {
        if (StringUtils.isEmpty(value))
        {
            return value;
        }
        return Character.toUpperCase(value.charAt(0)) + value.substring(1);
    }

    private String limitLength(String value, int maxLen)
    {
        if (StringUtils.isEmpty(value) || value.length() <= maxLen)
        {
            return value;
        }
        return value.substring(0, maxLen);
    }

    private String defaultIfEmpty(String value, String defaultValue)
    {
        return StringUtils.isEmpty(value) ? defaultValue : value;
    }

    private SocialProviderAdapter getAdapter(String provider)
    {
        if (providerAdapters == null || providerAdapters.isEmpty())
        {
            return null;
        }
        for (SocialProviderAdapter adapter : providerAdapters)
        {
            if (provider.equalsIgnoreCase(adapter.getProvider()))
            {
                return adapter;
            }
        }
        return null;
    }

    private void validateOrigin(String origin)
    {
        List<String> allowedOrigins = getAllowedOrigins();
        if (allowedOrigins == null || allowedOrigins.isEmpty())
        {
            return;
        }
        if (StringUtils.isEmpty(origin) || !allowedOrigins.contains(origin))
        {
            throw new ServiceException("origin不在允许列表");
        }
    }

    private String buildAccessToken(SocialAuthorizeInfo info, String code)
    {
        String suffix = StringUtils.isEmpty(code) ? UUID.randomUUID().toString().replace("-", "") : code;
        return info.getMode() + "_token_" + suffix;
    }

    private String buildRefreshToken(SocialAuthorizeInfo info, String code)
    {
        String suffix = StringUtils.isEmpty(code) ? UUID.randomUUID().toString().replace("-", "") : code;
        return info.getMode() + "_refresh_" + suffix;
    }
}
