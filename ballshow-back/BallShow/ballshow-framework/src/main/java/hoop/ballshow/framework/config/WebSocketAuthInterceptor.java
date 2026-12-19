package hoop.ballshow.framework.config;

import java.security.Principal;
import java.util.List;
import hoop.ballshow.common.constant.CacheConstants;
import hoop.ballshow.common.constant.Constants;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.common.utils.StringUtils;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.stereotype.Component;

@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor
{
    private static final Logger log = LoggerFactory.getLogger(WebSocketAuthInterceptor.class);

    @Value("${token.secret}")
    private String secret;

    @Autowired
    private RedisCache redisCache;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel)
    {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor != null && StompCommand.CONNECT.equals(accessor.getCommand()))
        {
            List<String> authHeaders = accessor.getNativeHeader("Authorization");
            if (authHeaders != null && !authHeaders.isEmpty())
            {
                String token = authHeaders.get(0);
                if (StringUtils.isNotEmpty(token) && token.startsWith(Constants.TOKEN_PREFIX))
                {
                    token = token.replace(Constants.TOKEN_PREFIX, "");
                }
                WsLoginSession loginSession = getLoginSessionFromToken(token);
                if (loginSession != null)
                {
                    LoginUser loginUser = loginSession.getLoginUser();
                    String nickName = loginUser.getUser() != null ? loginUser.getUser().getNickName() : loginUser.getUsername();
                    String avatar = loginUser.getUser() != null ? loginUser.getUser().getAvatar() : null;
                    accessor.setUser(new WsPrincipal(
                        loginUser.getUserId(),
                        loginUser.getUsername(),
                        nickName,
                        avatar,
                        loginSession.getTokenId()
                    ));
                    log.info("WebSocket 用户认证成功: userId={}, username={}", loginUser.getUserId(), loginUser.getUsername());
                }
                else
                {
                    log.warn("WebSocket 认证失败: token 无效");
                }
            }
        }
        else if (accessor != null && accessor.getUser() instanceof WsPrincipal
            && !StompCommand.DISCONNECT.equals(accessor.getCommand()))
        {
            WsPrincipal principal = (WsPrincipal) accessor.getUser();
            if (!isTokenActive(principal.getTokenId()))
            {
                log.warn("WebSocket 消息已拒绝: token 已失效, userId={}", principal.getUserId());
                return null;
            }
        }
        return message;
    }

    private WsLoginSession getLoginSessionFromToken(String token)
    {
        try
        {
            Claims claims = Jwts.parser().setSigningKey(secret).parseClaimsJws(token).getBody();
            String uuid = (String) claims.get(Constants.LOGIN_USER_KEY);
            String userKey = CacheConstants.LOGIN_TOKEN_KEY + uuid;
            LoginUser loginUser = redisCache.getCacheObject(userKey);
            return loginUser == null ? null : new WsLoginSession(uuid, loginUser);
        }
        catch (Exception e)
        {
            log.error("WebSocket 解析 token 异常: {}", e.getMessage());
            return null;
        }
    }

    private boolean isTokenActive(String tokenId)
    {
        if (StringUtils.isEmpty(tokenId))
        {
            return false;
        }
        return redisCache.getCacheObject(CacheConstants.LOGIN_TOKEN_KEY + tokenId) != null;
    }

    private static class WsLoginSession
    {
        private final String tokenId;

        private final LoginUser loginUser;

        WsLoginSession(String tokenId, LoginUser loginUser)
        {
            this.tokenId = tokenId;
            this.loginUser = loginUser;
        }

        public String getTokenId()
        {
            return tokenId;
        }

        public LoginUser getLoginUser()
        {
            return loginUser;
        }
    }

    public static class WsPrincipal implements Principal
    {
        private final Long userId;
        private final String username;
        private final String nickName;
        private final String avatar;
        private final String tokenId;

        public WsPrincipal(Long userId, String username, String nickName, String avatar)
        {
            this(userId, username, nickName, avatar, "");
        }

        public WsPrincipal(Long userId, String username, String nickName, String avatar, String tokenId)
        {
            this.userId = userId;
            this.username = username;
            this.nickName = nickName;
            this.avatar = avatar;
            this.tokenId = tokenId;
        }

        @Override
        public String getName()
        {
            return String.valueOf(userId);
        }

        public Long getUserId()
        {
            return userId;
        }

        public String getUsername()
        {
            return username;
        }

        public String getNickName()
        {
            return nickName;
        }

        public String getAvatar()
        {
            return avatar;
        }

        public String getTokenId()
        {
            return tokenId;
        }
    }
}
