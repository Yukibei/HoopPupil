package hoop.ballshow.framework.web.service;

import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import javax.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import hoop.ballshow.common.constant.CacheConstants;
import hoop.ballshow.common.constant.Constants;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.common.utils.ServletUtils;
import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.common.utils.http.UserAgentUtils;
import hoop.ballshow.common.utils.ip.AddressUtils;
import hoop.ballshow.common.utils.ip.IpUtils;
import hoop.ballshow.common.utils.uuid.IdUtils;
import hoop.ballshow.framework.web.service.dto.LoginSessionRecord;
import hoop.ballshow.framework.web.service.dto.LoginTokenPair;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;

/**
 * token验证处理
 * 
 * @author ruoyi
 */
@Component
public class TokenService
{
    private static final Logger log = LoggerFactory.getLogger(TokenService.class);

    // 令牌自定义标识
    @Value("${token.header}")
    private String header;

    // 令牌秘钥
    @Value("${token.secret}")
    private String secret;

    // 令牌有效期（默认30分钟）
    @Value("${token.expireTime}")
    private int expireTime;

    @Value("${token.refreshExpireDays:7}")
    private int refreshExpireDays;

    protected static final long MILLIS_SECOND = 1000;

    protected static final long MILLIS_MINUTE = 60 * MILLIS_SECOND;

    private static final Long MILLIS_MINUTE_TWENTY = 20 * 60 * 1000L;

    @Autowired
    private RedisCache redisCache;

    /**
     * 获取用户身份信息
     * 
     * @return 用户信息
     */
    public LoginUser getLoginUser(HttpServletRequest request)
    {
        // 获取请求携带的令牌
        String token = getToken(request);
        if (StringUtils.isNotEmpty(token))
        {
            try
            {
                Claims claims = parseToken(token);
                // 解析对应的权限以及用户信息
                String uuid = (String) claims.get(Constants.LOGIN_USER_KEY);
                String userKey = getTokenKey(uuid);
                LoginUser user = redisCache.getCacheObject(userKey);
                return user;
            }
            catch (Exception e)
            {
                log.error("获取用户信息异常'{}'", e.getMessage());
            }
        }
        return null;
    }

    /**
     * 设置用户身份信息
     */
    public void setLoginUser(LoginUser loginUser)
    {
        if (StringUtils.isNotNull(loginUser) && StringUtils.isNotEmpty(loginUser.getToken()))
        {
            refreshToken(loginUser);
        }
    }

    /**
     * 删除用户身份信息
     */
    public void delLoginUser(String token)
    {
        if (StringUtils.isNotEmpty(token))
        {
            String userKey = getTokenKey(token);
            LoginUser loginUser = redisCache.getCacheObject(userKey);
            redisCache.deleteObject(userKey);
            if (loginUser != null)
            {
                revokeActiveSessionIfMatched(loginUser.getUserId(), token);
            }
        }
    }

    /**
     * 创建令牌
     * 
     * @param loginUser 用户信息
     * @return 令牌
     */
    public String createToken(LoginUser loginUser)
    {
        String token = IdUtils.fastUUID();
        loginUser.setToken(token);
        setUserAgent(loginUser);
        refreshToken(loginUser);

        Map<String, Object> claims = new HashMap<>();
        claims.put(Constants.LOGIN_USER_KEY, token);
        claims.put(Constants.JWT_USERNAME, loginUser.getUsername());
        return createToken(claims);
    }

    public LoginTokenPair createTokenPair(LoginUser loginUser)
    {
        String accessToken = createToken(loginUser);
        String refreshToken = IdUtils.fastSimpleUUID();
        replaceActiveSession(loginUser.getUserId(), loginUser.getToken(), refreshToken);
        redisCache.setCacheObject(getRefreshTokenKey(refreshToken), loginUser.getUserId(), refreshExpireDays, TimeUnit.DAYS);
        return new LoginTokenPair(accessToken, refreshToken);
    }

    /**
     * 验证令牌有效期，相差不足20分钟，自动刷新缓存
     * 
     * @param loginUser 登录信息
     * @return 令牌
     */
    public void verifyToken(LoginUser loginUser)
    {
        long expireTime = loginUser.getExpireTime();
        long currentTime = System.currentTimeMillis();
        if (expireTime - currentTime <= MILLIS_MINUTE_TWENTY)
        {
            refreshToken(loginUser);
        }
    }

    /**
     * 刷新令牌有效期
     * 
     * @param loginUser 登录信息
     */
    public void refreshToken(LoginUser loginUser)
    {
        loginUser.setLoginTime(System.currentTimeMillis());
        loginUser.setExpireTime(loginUser.getLoginTime() + expireTime * MILLIS_MINUTE);
        // 根据uuid将loginUser缓存
        String userKey = getTokenKey(loginUser.getToken());
        redisCache.setCacheObject(userKey, loginUser, expireTime, TimeUnit.MINUTES);
    }

    /**
     * 设置用户代理信息
     * 
     * @param loginUser 登录信息
     */
    public void setUserAgent(LoginUser loginUser)
    {
        String userAgent = ServletUtils.getRequest().getHeader("User-Agent");
        String ip = IpUtils.getIpAddr();
        loginUser.setIpaddr(ip);
        loginUser.setLoginLocation(AddressUtils.getRealAddressByIP(ip));
        loginUser.setBrowser(UserAgentUtils.getBrowser(userAgent));
        loginUser.setOs(UserAgentUtils.getOperatingSystem(userAgent));
    }

    /**
     * 从数据声明生成令牌
     *
     * @param claims 数据声明
     * @return 令牌
     */
    private String createToken(Map<String, Object> claims)
    {
        String token = Jwts.builder()
                .setClaims(claims)
                .signWith(SignatureAlgorithm.HS512, secret).compact();
        return token;
    }

    /**
     * 从令牌中获取数据声明
     *
     * @param token 令牌
     * @return 数据声明
     */
    private Claims parseToken(String token)
    {
        return Jwts.parser()
                .setSigningKey(secret)
                .parseClaimsJws(token)
                .getBody();
    }

    /**
     * 从令牌中获取用户名
     *
     * @param token 令牌
     * @return 用户名
     */
    public String getUsernameFromToken(String token)
    {
        Claims claims = parseToken(token);
        return claims.getSubject();
    }

    /**
     * 获取请求token
     *
     * @param request
     * @return token
     */
    private String getToken(HttpServletRequest request)
    {
        String token = request.getHeader(header);
        if (StringUtils.isNotEmpty(token) && token.startsWith(Constants.TOKEN_PREFIX))
        {
            token = token.replace(Constants.TOKEN_PREFIX, "");
        }
        return token;
    }

    private String getTokenKey(String uuid)
    {
        return CacheConstants.LOGIN_TOKEN_KEY + uuid;
    }

    public Long getUserIdByRefreshToken(String refreshToken)
    {
        if (StringUtils.isEmpty(refreshToken))
        {
            return null;
        }
        Long userId = redisCache.getCacheObject(getRefreshTokenKey(refreshToken));
        if (userId != null)
        {
            return userId;
        }
        return redisCache.getCacheObject(getLegacyRefreshTokenKey(refreshToken));
    }

    public void deleteRefreshToken(String refreshToken)
    {
        if (StringUtils.isNotEmpty(refreshToken))
        {
            redisCache.deleteObject(getRefreshTokenKey(refreshToken));
            redisCache.deleteObject(getLegacyRefreshTokenKey(refreshToken));
        }
    }

    private String getRefreshTokenKey(String refreshToken)
    {
        return CacheConstants.LOGIN_REFRESH_TOKEN_KEY + refreshToken;
    }

    private String getLegacyRefreshTokenKey(String refreshToken)
    {
        return CacheConstants.LOGIN_TOKEN_KEY + "refresh:" + refreshToken;
    }

    private String getActiveUserKey(Long userId)
    {
        return CacheConstants.LOGIN_ACTIVE_USER_KEY + userId;
    }

    private void replaceActiveSession(Long userId, String accessToken, String refreshToken)
    {
        if (userId == null)
        {
            return;
        }
        LoginSessionRecord previousSession = redisCache.getCacheObject(getActiveUserKey(userId));
        if (previousSession != null)
        {
            deleteAccessToken(previousSession.getAccessToken(), accessToken);
            deleteRefreshToken(previousSession.getRefreshToken());
        }
        else
        {
            revokeUserAccessTokens(userId, accessToken);
        }
        LoginSessionRecord currentSession = new LoginSessionRecord(userId, accessToken, refreshToken);
        redisCache.setCacheObject(getActiveUserKey(userId), currentSession, refreshExpireDays, TimeUnit.DAYS);
    }

    private void revokeActiveSessionIfMatched(Long userId, String accessToken)
    {
        if (userId == null)
        {
            return;
        }
        String activeUserKey = getActiveUserKey(userId);
        LoginSessionRecord currentSession = redisCache.getCacheObject(activeUserKey);
        if (currentSession == null || !accessToken.equals(currentSession.getAccessToken()))
        {
            return;
        }
        deleteRefreshToken(currentSession.getRefreshToken());
        redisCache.deleteObject(activeUserKey);
    }

    private void deleteAccessToken(String token, String skippedToken)
    {
        if (StringUtils.isNotEmpty(token) && !token.equals(skippedToken))
        {
            redisCache.deleteObject(getTokenKey(token));
        }
    }

    private void revokeUserAccessTokens(Long userId, String skippedToken)
    {
        Collection<String> keys = redisCache.keys(CacheConstants.LOGIN_TOKEN_KEY + "*");
        if (keys == null || keys.isEmpty())
        {
            return;
        }
        for (String key : keys)
        {
            Object cachedValue = redisCache.getCacheObject(key);
            if (!(cachedValue instanceof LoginUser))
            {
                continue;
            }
            LoginUser loginUser = (LoginUser) cachedValue;
            if (userId.equals(loginUser.getUserId()))
            {
                deleteAccessToken(loginUser.getToken(), skippedToken);
            }
        }
    }
}
