package hoop.ballshow.web.controller.community.support;

import hoop.ballshow.community.domain.BballComment;
import hoop.ballshow.community.domain.BballPost;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class CommunityPostPushGatewayTest
{
    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private CommunityPostPushGateway gateway;

    @Test
    void pushPostLikeChanged_shouldBroadcastTopicEvent()
    {
        BballPost post = new BballPost();
        post.setPostId(11L);
        post.setLikeCount(8);
        post.setCommentCount(3);

        gateway.pushPostLikeChanged(post);

        ArgumentCaptor<CommunityPostRealtimeEvent> captor =
                ArgumentCaptor.forClass(CommunityPostRealtimeEvent.class);
        verify(messagingTemplate).convertAndSend(eq("/topic/community/post"), captor.capture());
        assertEquals("post_like_changed", captor.getValue().getType());
        assertEquals(Long.valueOf(11L), captor.getValue().getPostId());
        assertEquals(Integer.valueOf(8), captor.getValue().getLikeCount());
        assertEquals(Integer.valueOf(3), captor.getValue().getCommentCount());
    }

    @Test
    void pushCommentLikeChanged_shouldBroadcastCommentPayload()
    {
        BballComment comment = new BballComment();
        comment.setCommentId(21L);
        comment.setPostId(11L);
        comment.setLikeCount(4);

        gateway.pushCommentLikeChanged(comment);

        ArgumentCaptor<CommunityPostRealtimeEvent> captor =
                ArgumentCaptor.forClass(CommunityPostRealtimeEvent.class);
        verify(messagingTemplate).convertAndSend(eq("/topic/community/post"), captor.capture());
        assertEquals("comment_like_changed", captor.getValue().getType());
        assertEquals(Long.valueOf(11L), captor.getValue().getPostId());
        assertEquals(Long.valueOf(21L), captor.getValue().getCommentId());
        assertEquals(Integer.valueOf(4), captor.getValue().getLikeCount());
    }
}
