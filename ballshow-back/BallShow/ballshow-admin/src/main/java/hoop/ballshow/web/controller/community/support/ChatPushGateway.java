package hoop.ballshow.web.controller.community.support;

import java.util.HashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import hoop.ballshow.community.domain.BballChatMessage;

@Component
public class ChatPushGateway
{
    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    public void pushChatMessage(BballChatMessage message, Long senderId)
    {
        if (message == null || message.getReceiverId() == null)
        {
            return;
        }

        messagingTemplate.convertAndSendToUser(
                String.valueOf(message.getReceiverId()),
                "/queue/chat",
                message
        );

        if (senderId != null)
        {
            messagingTemplate.convertAndSendToUser(
                    String.valueOf(senderId),
                    "/queue/chat",
                    message
            );
        }
    }

    public void pushReadNotice(Long senderId, Long readByUserId)
    {
        if (senderId == null || readByUserId == null)
        {
            return;
        }

        Map<String, Object> readNotice = new HashMap<>();
        readNotice.put("type", "read");
        readNotice.put("readByUserId", readByUserId);
        messagingTemplate.convertAndSendToUser(
                String.valueOf(senderId),
                "/queue/chat",
                readNotice
        );
    }
}
