package hoop.ballshow.framework.websocket;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.annotation.PreDestroy;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * WebSocket 在线用户管理器
 * 维护 userId -> sessionIds 的映射关系
 *
 * @author yuki
 */
@Component
public class OnlineUserManager
{
    private static final String ONLINE_SESSION_KEY_PREFIX = "ws:online:zset:";

    private static final long ONLINE_SESSION_TTL_SECONDS = 90L;

    /** userId -> STOMP sessionIds */
    private final ConcurrentHashMap<Long, Set<String>> onlineUsers = new ConcurrentHashMap<>();

    @Autowired
    private RedisTemplate<Object, Object> redisTemplate;

    public void addUser(Long userId, String sessionId)
    {
        if (userId == null || sessionId == null)
        {
            return;
        }
        onlineUsers.compute(userId, (key, sessions) ->
        {
            if (sessions != null)
            {
                sessions.forEach(existingSessionId -> removeRedisSession(userId, existingSessionId));
            }
            Set<String> resolvedSessions = ConcurrentHashMap.newKeySet();
            resolvedSessions.add(sessionId);
            return resolvedSessions;
        });
        addRedisSession(userId, sessionId);
    }

    public boolean removeUser(Long userId, String sessionId)
    {
        if (userId == null || sessionId == null)
        {
            return false;
        }
        AtomicBoolean removed = new AtomicBoolean(false);
        onlineUsers.computeIfPresent(userId, (key, sessions) ->
        {
            removed.set(sessions.remove(sessionId));
            return sessions.isEmpty() ? null : sessions;
        });
        removeRedisSession(userId, sessionId);
        return removed.get();
    }

    public boolean isOnline(Long userId)
    {
        Set<String> sessions = onlineUsers.get(userId);
        if (sessions != null && !sessions.isEmpty())
        {
            return true;
        }
        String key = buildOnlineSessionKey(userId);
        redisTemplate.opsForZSet().removeRangeByScore(key, 0, System.currentTimeMillis());
        Long cachedSessionCount = redisTemplate.opsForZSet().zCard(key);
        return cachedSessionCount != null && cachedSessionCount > 0;
    }

    public String getSessionId(Long userId)
    {
        Set<String> sessions = onlineUsers.get(userId);
        if (sessions == null || sessions.isEmpty())
        {
            return null;
        }
        return sessions.iterator().next();
    }

    public int getOnlineCount()
    {
        return onlineUsers.size();
    }

    @Scheduled(fixedDelay = 30000)
    public void refreshLocalSessions()
    {
        onlineUsers.forEach((userId, sessions) ->
        {
            if (sessions == null || sessions.isEmpty())
            {
                return;
            }
            sessions.forEach(sessionId -> addRedisSession(userId, sessionId));
        });
    }

    @PreDestroy
    public void clearLocalSessions()
    {
        onlineUsers.forEach((userId, sessions) ->
        {
            if (sessions == null)
            {
                return;
            }
            sessions.forEach(sessionId -> removeRedisSession(userId, sessionId));
        });
    }

    private void addRedisSession(Long userId, String sessionId)
    {
        redisTemplate.opsForZSet().add(
                buildOnlineSessionKey(userId),
                sessionId,
                System.currentTimeMillis() + ONLINE_SESSION_TTL_SECONDS * 1000
        );
    }

    private void removeRedisSession(Long userId, String sessionId)
    {
        redisTemplate.opsForZSet().remove(buildOnlineSessionKey(userId), sessionId);
    }

    private String buildOnlineSessionKey(Long userId)
    {
        return ONLINE_SESSION_KEY_PREFIX + userId;
    }
}
