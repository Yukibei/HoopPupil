package hoop.ballshow.framework.websocket;

import java.security.Principal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import hoop.ballshow.framework.config.WebSocketAuthInterceptor.WsPrincipal;

/**
 * WebSocket 连接/断开事件监听器
 *
 * @author yuki
 */
@Component
public class WebSocketEventListener
{
    private static final Logger log = LoggerFactory.getLogger(WebSocketEventListener.class);

    @Autowired
    private OnlineUserManager onlineUserManager;

    @EventListener
    public void handleSessionConnected(SessionConnectedEvent event)
    {
        Principal principal = event.getUser();
        if (principal instanceof WsPrincipal)
        {
            WsPrincipal wp = (WsPrincipal) principal;
            StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
            String sessionId = accessor.getSessionId();
            onlineUserManager.addUser(wp.getUserId(), sessionId);
            log.info("WebSocket 用户上线: userId={}, sessionId={}", wp.getUserId(), sessionId);
        }
    }

    @EventListener
    public void handleSessionDisconnect(SessionDisconnectEvent event)
    {
        Principal principal = event.getUser();
        if (principal instanceof WsPrincipal)
        {
            WsPrincipal wp = (WsPrincipal) principal;
            StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
            String sessionId = accessor.getSessionId();
            boolean removed = onlineUserManager.removeUser(wp.getUserId(), sessionId);
            if (removed)
            {
                if (onlineUserManager.isOnline(wp.getUserId()))
                {
                    log.info("WebSocket 会话断开，用户仍在线: userId={}, sessionId={}", wp.getUserId(), sessionId);
                    return;
                }
                log.info("WebSocket 用户离线: userId={}, sessionId={}", wp.getUserId(), sessionId);
                return;
            }
            log.info("WebSocket 断连已忽略旧会话: userId={}, sessionId={}", wp.getUserId(), sessionId);
        }
    }
}
