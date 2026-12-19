package hoop.ballshow.web.controller.community;

import java.security.Principal;
import java.util.Map;
import hoop.ballshow.community.domain.BballChatMessage;
import hoop.ballshow.community.service.IBballChatMessageService;
import hoop.ballshow.framework.config.WebSocketAuthInterceptor.WsPrincipal;
import hoop.ballshow.web.controller.community.support.ChatPushGateway;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;

@Controller
public class ChatWebSocketController
{
    private static final Logger log = LoggerFactory.getLogger(ChatWebSocketController.class);

    @Autowired
    private IBballChatMessageService chatMessageService;

    @Autowired
    private ChatPushGateway chatPushGateway;

    @MessageMapping("/chat.send")
    public void sendMessage(@Payload BballChatMessage msg, Principal principal)
    {
        if (!(principal instanceof WsPrincipal))
        {
            log.warn("WebSocket 聊天：未认证用户尝试发送消息");
            return;
        }

        WsPrincipal user = (WsPrincipal) principal;
        msg.setSenderId(user.getUserId());
        msg.setSenderName(user.getNickName());
        msg.setSenderAvatar(user.getAvatar());
        BballChatMessage saved = chatMessageService.sendMessage(msg);
        if (saved == null)
        {
            log.error("WebSocket 聊天：消息存库失败, senderId={}", user.getUserId());
            return;
        }

        chatPushGateway.pushChatMessage(saved, user.getUserId());
    }

    @MessageMapping("/chat.read")
    public void markAsRead(@Payload Map<String, Object> payload, Principal principal)
    {
        if (!(principal instanceof WsPrincipal))
        {
            return;
        }

        WsPrincipal user = (WsPrincipal) principal;
        Long senderId = toLong(payload.get("senderId"));
        if (senderId == null)
        {
            return;
        }

        chatMessageService.markAsRead(user.getUserId(), senderId);
        chatPushGateway.pushReadNotice(senderId, user.getUserId());
    }

    private Long toLong(Object value)
    {
        if (value == null)
        {
            return null;
        }
        if (value instanceof Number)
        {
            return ((Number) value).longValue();
        }
        try
        {
            return Long.parseLong(value.toString());
        }
        catch (NumberFormatException ignored)
        {
            return null;
        }
    }
}
