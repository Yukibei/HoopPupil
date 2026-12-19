package hoop.ballshow.web.controller.community;

import java.util.HashMap;
import java.util.Map;
import hoop.ballshow.community.domain.BballChatMessage;
import hoop.ballshow.community.service.IBballChatMessageService;
import hoop.ballshow.framework.config.WebSocketAuthInterceptor.WsPrincipal;
import hoop.ballshow.web.controller.community.support.ChatPushGateway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ChatWebSocketControllerTest
{
    @Mock
    private IBballChatMessageService chatMessageService;

    @Mock
    private ChatPushGateway chatPushGateway;

    @InjectMocks
    private ChatWebSocketController controller;

    @Test
    void sendMessage_shouldPopulateSenderProfileFromPrincipalAndPush()
    {
        BballChatMessage request = new BballChatMessage();
        request.setReceiverId(200L);
        request.setContent("hello");
        BballChatMessage saved = new BballChatMessage();
        saved.setReceiverId(200L);
        when(chatMessageService.sendMessage(any(BballChatMessage.class))).thenReturn(saved);

        controller.sendMessage(request, new WsPrincipal(100L, "sender", "发送者", "/avatar.png"));

        ArgumentCaptor<BballChatMessage> captor = ArgumentCaptor.forClass(BballChatMessage.class);
        verify(chatMessageService).sendMessage(captor.capture());
        verify(chatPushGateway).pushChatMessage(saved, 100L);
        assertEquals(100L, captor.getValue().getSenderId());
        assertEquals("发送者", captor.getValue().getSenderName());
        assertEquals("/avatar.png", captor.getValue().getSenderAvatar());
    }

    @Test
    void sendMessage_shouldIgnoreAnonymousPrincipal()
    {
        controller.sendMessage(new BballChatMessage(), () -> "anonymous");

        verify(chatMessageService, never()).sendMessage(any(BballChatMessage.class));
        verify(chatPushGateway, never()).pushChatMessage(any(BballChatMessage.class), anyLong());
    }

    @Test
    void markAsRead_shouldNotifySender()
    {
        Map<String, Object> payload = new HashMap<>();
        payload.put("senderId", 200L);

        controller.markAsRead(payload, new WsPrincipal(100L, "sender", "发送者", null));

        verify(chatMessageService).markAsRead(100L, 200L);
        verify(chatPushGateway).pushReadNotice(200L, 100L);
    }
}
