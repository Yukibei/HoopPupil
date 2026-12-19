package hoop.ballshow.web.controller.community;

import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.community.domain.BballComment;
import hoop.ballshow.community.domain.BballPost;
import hoop.ballshow.community.service.IBballCommentService;
import hoop.ballshow.community.service.IBballLikeService;
import hoop.ballshow.community.service.IBballPostService;
import hoop.ballshow.web.controller.community.support.CommunityPostPushGateway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BballLikeControllerTest
{
    @Mock
    private IBballLikeService bballLikeService;

    @Mock
    private IBballPostService bballPostService;

    @Mock
    private IBballCommentService bballCommentService;

    @Mock
    private CommunityPostPushGateway communityPostPushGateway;

    @InjectMocks
    private BballLikeController controller;

    @Test
    void toggle_shouldPushPostLikeRealtimeEvent()
    {
        BballPost post = new BballPost();
        post.setPostId(10L);
        post.setLikeCount(6);
        post.setCommentCount(3);
        when(bballLikeService.toggleLike("post", 10L)).thenReturn(true);
        when(bballPostService.selectBballPostByPostId(10L)).thenReturn(post);

        AjaxResult result = controller.toggle("post", 10L);

        assertEquals(200, result.get("code"));
        assertEquals(Boolean.TRUE, result.get("liked"));
        verify(communityPostPushGateway).pushPostLikeChanged(post);
    }

    @Test
    void toggle_shouldPushCommentLikeRealtimeEvent()
    {
        BballComment comment = new BballComment();
        comment.setCommentId(20L);
        comment.setPostId(10L);
        comment.setLikeCount(4);
        when(bballLikeService.toggleLike("comment", 20L)).thenReturn(false);
        when(bballCommentService.selectBballCommentByCommentId(20L)).thenReturn(comment);

        AjaxResult result = controller.toggle("comment", 20L);

        assertEquals(200, result.get("code"));
        assertEquals(Boolean.FALSE, result.get("liked"));
        verify(communityPostPushGateway).pushCommentLikeChanged(comment);
    }

    @Test
    void toggle_shouldSkipCommunityRealtimePushForUnsupportedTarget()
    {
        when(bballLikeService.toggleLike("video", 30L)).thenReturn(true);

        AjaxResult result = controller.toggle("video", 30L);

        assertEquals(200, result.get("code"));
        verify(communityPostPushGateway, never()).pushPostLikeChanged(org.mockito.ArgumentMatchers.any());
        verify(communityPostPushGateway, never()).pushCommentLikeChanged(org.mockito.ArgumentMatchers.any());
    }
}
