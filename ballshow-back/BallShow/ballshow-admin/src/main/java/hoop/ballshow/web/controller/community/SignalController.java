package hoop.ballshow.web.controller.community;

import java.security.Principal;
import java.util.HashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import hoop.ballshow.framework.config.WebSocketAuthInterceptor.WsPrincipal;
import hoop.ballshow.framework.websocket.OnlineUserManager;

/**
 * WebRTC 通话信令 Controller
 * 通过 STOMP 消息在通话双方间转发 offer/answer/ICE candidate/挂断
 *
 * @author yuki
 */
@Controller
public class SignalController
{
    private static final Logger log = LoggerFactory.getLogger(SignalController.class);

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private OnlineUserManager onlineUserManager;

    /**
     * 发起呼叫
     * 客户端发送到 /app/signal.call
     * payload: { toUserId, callType("voice"/"video"), offer(SDP) }
     */
    @MessageMapping("/signal.call")
    public void handleCall(@Payload Map<String, Object> payload, Principal principal)
    {
        WsPrincipal wp = requireAuth(principal);
        if (wp == null) return;

        Long toUserId = toLong(payload.get("toUserId"));
        if (toUserId == null) return;

        payload.put("fromUserId", wp.getUserId());
        payload.put("fromUserName", wp.getNickName());
        payload.put("fromUserAvatar", wp.getAvatar());
        payload.put("type", "call");

        if (!onlineUserManager.isOnline(toUserId))
        {
            // 对方不在线，通知呼叫方
            notifyCaller(wp.getUserId(), "offline", "对方不在线");
            return;
        }

        messagingTemplate.convertAndSendToUser(
                String.valueOf(toUserId),
                "/queue/signal",
                payload
        );
        log.info("通话信令: {} 呼叫 {}", wp.getUserId(), toUserId);
    }

    /**
     * 应答呼叫（接听/拒绝）
     * 客户端发送到 /app/signal.answer
     * payload: { toUserId, accepted(boolean), answer(SDP, 仅接听时) }
     */
    @MessageMapping("/signal.answer")
    public void handleAnswer(@Payload Map<String, Object> payload, Principal principal)
    {
        WsPrincipal wp = requireAuth(principal);
        if (wp == null) return;

        Long toUserId = toLong(payload.get("toUserId"));
        if (toUserId == null) return;

        payload.put("fromUserId", wp.getUserId());
        payload.put("type", "answer");

        messagingTemplate.convertAndSendToUser(
                String.valueOf(toUserId),
                "/queue/signal",
                payload
        );

        boolean accepted = Boolean.TRUE.equals(payload.get("accepted"));
        log.info("通话信令: {} {} {}", wp.getUserId(), accepted ? "接听" : "拒绝", toUserId);
    }

    /**
     * ICE candidate 转发
     * 客户端发送到 /app/signal.ice
     * payload: { toUserId, candidate(ICE candidate JSON) }
     */
    @MessageMapping("/signal.ice")
    public void handleIceCandidate(@Payload Map<String, Object> payload, Principal principal)
    {
        WsPrincipal wp = requireAuth(principal);
        if (wp == null) return;

        Long toUserId = toLong(payload.get("toUserId"));
        if (toUserId == null) return;

        payload.put("fromUserId", wp.getUserId());
        payload.put("type", "ice");

        messagingTemplate.convertAndSendToUser(
                String.valueOf(toUserId),
                "/queue/signal",
                payload
        );
    }

    /**
     * 挂断通话
     * 客户端发送到 /app/signal.hangup
     * payload: { toUserId }
     */
    @MessageMapping("/signal.hangup")
    public void handleHangup(@Payload Map<String, Object> payload, Principal principal)
    {
        WsPrincipal wp = requireAuth(principal);
        if (wp == null) return;

        Long toUserId = toLong(payload.get("toUserId"));
        if (toUserId == null) return;

        payload.put("fromUserId", wp.getUserId());
        payload.put("type", "hangup");

        messagingTemplate.convertAndSendToUser(
                String.valueOf(toUserId),
                "/queue/signal",
                payload
        );
        log.info("通话信令: {} 挂断与 {} 的通话", wp.getUserId(), toUserId);
    }

    private WsPrincipal requireAuth(Principal principal)
    {
        if (principal instanceof WsPrincipal) return (WsPrincipal) principal;
        log.warn("通话信令: 未认证用户");
        return null;
    }

    private void notifyCaller(Long callerId, String reason, String message)
    {
        Map<String, Object> notice = new HashMap<>();
        notice.put("type", "callFailed");
        notice.put("reason", reason);
        notice.put("message", message);
        messagingTemplate.convertAndSendToUser(
                String.valueOf(callerId),
                "/queue/signal",
                notice
        );
    }

    private Long toLong(Object obj)
    {
        if (obj == null) return null;
        if (obj instanceof Number) return ((Number) obj).longValue();
        try { return Long.parseLong(obj.toString()); }
        catch (NumberFormatException e) { return null; }
    }
}
