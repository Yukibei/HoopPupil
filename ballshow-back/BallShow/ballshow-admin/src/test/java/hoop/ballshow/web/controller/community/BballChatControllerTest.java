package hoop.ballshow.web.controller.community;

import java.util.Collections;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.community.domain.BballChatMessage;
import hoop.ballshow.community.service.IBballChatMessageService;
import hoop.ballshow.web.controller.community.support.ChatPushGateway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BballChatControllerTest
{
    @Mock
    private IBballChatMessageService chatMessageService;

    @Mock
    private ChatPushGateway chatPushGateway;

    @InjectMocks
    private BballChatController controller;

    @AfterEach
    void tearDown()
    {
        SecurityContextHolder.clearContext();
    }

    @Test
    void send_shouldPopulateSenderProfileAndPushRealtimeMessage()
    {
        setLoginUser(100L, "sender", "发送者", "/avatar.png");
        BballChatMessage request = new BballChatMessage();
        request.setReceiverId(200L);
        request.setContent("hello");
        BballChatMessage saved = new BballChatMessage();
        saved.setReceiverId(200L);
        when(chatMessageService.sendMessage(any(BballChatMessage.class))).thenReturn(saved);

        AjaxResult result = controller.send(request);

        ArgumentCaptor<BballChatMessage> captor = ArgumentCaptor.forClass(BballChatMessage.class);
        verify(chatMessageService).sendMessage(captor.capture());
        verify(chatPushGateway).pushChatMessage(saved, 100L);
        assertEquals(200, result.get("code"));
        assertEquals(100L, captor.getValue().getSenderId());
        assertEquals("发送者", captor.getValue().getSenderName());
        assertEquals("/avatar.png", captor.getValue().getSenderAvatar());
    }

    @Test
    void send_shouldRejectSelfMessage()
    {
        setLoginUser(100L, "sender", "发送者", null);
        BballChatMessage request = new BballChatMessage();
        request.setReceiverId(100L);

        AjaxResult result = controller.send(request);

        assertEquals(500, result.get("code"));
        verify(chatMessageService, never()).sendMessage(any(BballChatMessage.class));
        verify(chatPushGateway, never()).pushChatMessage(any(BballChatMessage.class), anyLong());
    }

    private void setLoginUser(Long userId, String username, String nickName, String avatar)
    {
        SysUser user = new SysUser();
        user.setUserId(userId);
        user.setUserName(username);
        user.setNickName(nickName);
        user.setAvatar(avatar);
        LoginUser loginUser = new LoginUser(userId, 1L, user, Collections.emptySet());
        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(loginUser, null, loginUser.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }
}
